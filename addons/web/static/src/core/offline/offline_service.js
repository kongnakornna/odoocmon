import { reactive, useState } from "@odoo/owl";
import { browser } from "@web/core/browser/browser";
import { ConnectionLostError, rpc, rpcBus } from "@web/core/network/rpc";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { IndexedDB } from "../utils/indexed_db";
import { session } from "@web/session";

const SELECTORS_TO_DISABLE = [
    "button:not([data-available-offline]):not([disabled])",
    "input[type='checkbox']:not([data-available-offline]):not([disabled])",
];

function offlineUI() {
    document.querySelectorAll(SELECTORS_TO_DISABLE.join(", ")).forEach((el) => {
        el.setAttribute("disabled", "");
        el.classList.add("o_disabled_offline");
    });
}

function onlineUI() {
    document.querySelectorAll(".o_disabled_offline").forEach((el) => {
        el.removeAttribute("disabled");
        el.classList.remove("o_disabled_offline");
    });
}

export const offlineService = {
    async start(env) {
        let timeout;
        let observer;
        const offlineDB = new IndexedDB("offline", session.registry_hash);
        const visitedTable = "visited-ui-items" + (env.debug ? "-debug" : "");
        let locked = true;
        let _visited = {};

        async function checkConnection() {
            try {
                await rpc("/web/webclient/version_info", {});
            } catch {
                //TODO: check Not needed !! normaly it's on the rpc_response
                // status.offline = true;
                return;
            }
            //TODO: check Not needed !! normaly it's on the rpc_response !!
            // status.offline = false;
        }

        const status = reactive(
            {
                offline: false,
            },
            () => {
                if (locked) {
                    throw new Error("Don't update the offline status !!!");
                }
                if (status.offline) {
                    // Disable everything in the UI that isn't marked as available offline
                    offlineUI();
                    // Create an observer instance linked to the callback function to keep disabling
                    // buttons that would appear in the DOM while being offline
                    observer = new MutationObserver((mutationList) => {
                        if (status.offline && mutationList.find((m) => m.addedNodes.length > 0)) {
                            offlineUI();
                        }
                    });
                    observer.observe(document.body, {
                        childList: true, // listen for direct children being added/removed
                        subtree: true, // also observe descendants (not just direct children)
                    });

                    // Repeatedly check if connection is back
                    let delay = 2000;
                    const _checkConnection = async () => {
                        if (status.offline) {
                            await checkConnection();
                            // exponential backoff, with some jitter
                            delay = delay * 1.5 + 500 * Math.random();
                            timeout = browser.setTimeout(_checkConnection, delay);
                        }
                    };
                    timeout = browser.setTimeout(_checkConnection, delay);
                } else {
                    onlineUI();
                    observer?.disconnect();
                    browser.clearTimeout(timeout);
                }
                locked = true;
            }
        );
        status.offline; // activate the reactivity!

        rpcBus.addEventListener("RPC:RESPONSE", async (ev) => {
            const isOffline = ev.detail.error instanceof ConnectionLostError;
            if (isOffline !== status.offline) {
                locked = false;
                _visited = {}; //clear ram
                if (isOffline) {
                    //populate ram !
                    const result = await offlineDB.getAllKeys(visitedTable);
                    for (const r of result) {
                        const value = JSON.parse(r);
                        _visited[value.action] = _visited[value.action] || { views: {} };
                        if (value.viewType === "form") {
                            _visited[value.action].views.form =
                                _visited[value.action].views.form || [];
                            _visited[value.action].views.form.push(value.resId);
                        } else {
                            _visited[value.action].views[value.viewType] = true;
                        }
                    }
                }
                status.offline = isOffline;
            }
        });

        browser.addEventListener("offline", () => {
            if (!status.offline) {
                checkConnection();
            }
        });
        browser.addEventListener("online", () => {
            if (status.offline) {
                checkConnection();
            }
        });

        async function markAsVisited({ actionId, query, resId, facets, length }, viewType) {
            if (actionId && (length > 0 || resId) && !status.offline) {
                const key = JSON.stringify({ action: actionId, viewType, resId });
                let value = await offlineDB.read(visitedTable, key);
                if (!value) {
                    if (viewType === "form") {
                        value = {};
                    } else {
                        value = [];
                    }
                }
                if (viewType === "form") {
                    value.count = (value.count || 0) + 1;
                } else {
                    const id = JSON.stringify(query);
                    const count = value[id]?.count || 0;
                    delete value[id];
                    value[id] = { count: count + 1 };
                    value[id].facets = facets;
                }
                offlineDB.write(visitedTable, key, value);
            }
        }

        env.bus.addEventListener("FORM:RECORD-LOADED", ({ detail }) => {
            markAsVisited(detail, "form");
        });

        env.bus.addEventListener("KANBAN_VIEW:ROOT_LOADED", ({ detail }) =>
            markAsVisited(detail, "kanban")
        );
        env.bus.addEventListener("LIST_VIEW:ROOT_LOADED", ({ detail }) =>
            markAsVisited(detail, "list")
        );

        rpcBus.addEventListener("CLEAR-CACHES", () => {
            offlineDB.invalidate(visitedTable);
            _visited = {};
        });

        return {
            get visited() {
                return _visited;
            },
            status,
            checkConnection,
        };
    },
};

registry.category("services").add("offline", offlineService);

export function useOfflineStatus() {
    return useState(useService("offline").status);
}

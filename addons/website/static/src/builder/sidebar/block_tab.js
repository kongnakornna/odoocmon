/** @odoo-module **/

import { BlockTab } from "@html_builder/sidebar/block_tab";
import { onMounted } from "@odoo/owl";
import { patch } from "@web/core/utils/patch";
import { useService } from "@web/core/utils/hooks";

patch(BlockTab.prototype, {
    setup() {
        super.setup();

        this.websiteService = useService("website");

        onMounted(() => {
            this._handlePostInstall();
        });
    },

    /**
     * Handles the post-installation of a snippet module.
     * Opens the corresponding snippet group dialog if a module was just installed.
     */
    async _handlePostInstall() {
        const ctx = this.websiteService?.context;
        if (!ctx?.newInstalledModule) {
            return;
        }

        const { id, type } = JSON.parse(decodeURIComponent(ctx.newInstalledModule));

        if (id && type === "titleName") {
            ctx.newInstalledModule = null;
            const snippet = this._getSnippetByTitle(id);
            if (snippet) {
                await this.onSnippetGroupClick(snippet);
            }
        }
    },

    _getSnippetByTitle(snippetTitle) {
        return (
            this.snippetModel?.snippetGroups?.find((snippet) => snippet.title === snippetTitle) ||
            null
        );
    },
});

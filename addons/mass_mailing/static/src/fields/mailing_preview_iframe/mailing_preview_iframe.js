import { registry } from "@web/core/registry";
import { useBus } from "@web/core/utils/hooks";
import { useState, useEffect } from "@odoo/owl";

import { IframeWrapperField } from "@web/views/fields/iframe_wrapper/iframe_wrapper_field";

export class MailingPreviewIframe extends IframeWrapperField {
    static template = "mass_mailing.MailingPreviewIframe";

    setup() {
        super.setup();
        this.state = useState({
            isMobileMode: this.env.isSmall,
        });

        useEffect(
            () => {
                const links = this.iframeRef.el.contentDocument.body.querySelectorAll("a");
                for (const link of links) {
                    link.style.pointerEvents = "none";
                }
            },
            () => [this.props.record.data.preview_record_ref]
        );

        useBus(this.env.bus, "PREVIEW:CHANGE_MODE", ({ detail }) => {
            this.state.isMobileMode = detail.isMobileMode;
            this.updateIframeSize(detail.isMobileMode);
        });
    }

    updateIframeSize(isMobileMode) {
        const iframe = this.iframeRef.el;
        if (isMobileMode) {
            iframe.style.width = "367px";
            iframe.style.height = "668px";
            iframe.style.transform = "";
        } else {
            const desktopWidth = 1400;
            const containerWidth = document.querySelector(".modal-body").getBoundingClientRect().width;
            const scale = containerWidth / desktopWidth;
            iframe.style.width = `${desktopWidth}px`;
            iframe.style.transform = `scale(${scale})`;
            iframe.style.transformOrigin = "top left";
            iframe.style.height = "100vh";
        }
    }
}

export const mailingPreviewIframe = {
    component: MailingPreviewIframe,
    supportedTypes: ["html"],
};

registry.category("fields").add("mailing_preview_iframe", mailingPreviewIframe);

import { registry } from "@web/core/registry";
import { standardWidgetProps } from "@web/views/widgets/standard_widget_props";
import { Component, useState, useEffect } from "@odoo/owl";

export class MailingPreviewModeToggle extends Component {
    static template = "mass_mailing.MailingPreviewModeToggle";
    static props = {
        ...standardWidgetProps,
    };

    setup() {
        this.state = useState({
            isMobileMode: this.env.isSmall,
        });

        useEffect(
            () => {
                this.env.bus.trigger("PREVIEW:CHANGE_MODE", {
                    isMobileMode: this.state.isMobileMode,
                });
            },
            () => [this.state.isMobileMode]
        );
    }
}

export const mailingPreviewModeToggle = {
    component: MailingPreviewModeToggle,
};

registry.category("view_widgets").add("mailing_preview_mode_toggle", mailingPreviewModeToggle);

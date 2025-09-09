import { Interaction } from "@web/public/interaction";
import { registry } from "@web/core/registry";
import { AddOtherOption, Form } from "./form";
import { patch } from "@web/core/utils/patch";
import { formatDate, formatDateTime } from "@web/core/l10n/dates";

const { DateTime } = luxon;

export class FormEdit extends Interaction {
    static selector = ".s_website_form form, form.s_website_form"; // !compatibility
    start() {
        // We do not initialize the datetime picker in edit mode but want the dates to be formatted.
        for (const el of this.el.querySelectorAll(".s_website_form_input.datetimepicker-input")) {
            const value = el.getAttribute("value");
            if (value) {
                const format =
                    el.closest(".s_website_form_field").dataset.type === "date"
                        ? formatDate
                        : formatDateTime;
                el.value = format(DateTime.fromSeconds(parseInt(value)));
            }
        }
    }

    // Todo: remove in master
    _getDataForFields() {
        if (!this.dataForValues) {
            return [];
        }
        return Object.keys(this.dataForValues)
            .map((name) => this.el.querySelector(`[name="${CSS.escape(name)}"]`))
            .filter(
                (dataForValuesFieldEl) =>
                    dataForValuesFieldEl && dataForValuesFieldEl.name !== "email_to"
            );
    }
}

const AddOtherOptionEdit = (I) =>
    class extends I {
        dynamicContent = {
            ".o_other_input": {
                "t-att-class": () => ({ "d-none": false }),
            },
        };
        shouldStop() {
            // Always restart the interaction as some option changes only modify
            // the DOM and do not trigger an automatic restart. Forcing it here
            // ensures interaction-managed elements (e.g., the "Other" input)
            // are correctly re-initialized
            return true;
        }
        start() {
            super.start();
            this.services.website_edit.callShared("builderOverlay", "refreshOverlays", [this.el]);
        }
    };

registry.category("public.interactions.edit").add("website.form", {
    Interaction: FormEdit,
});
registry.category("public.interactions.edit").add("website.form.add_other_option", {
    Interaction: AddOtherOption,
    mixin: AddOtherOptionEdit,
});

// Translation mode.
patch(Form.prototype, {
    setup() {
        super.setup();
        this.editTranslations = this.services.website_edit.isEditingTranslations();
    },
    prefillValues() {
        if (this.editTranslations) {
            return;
        }
        super.prefillValues();
    },
});

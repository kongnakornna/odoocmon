import { textInputBasePassthroughProps } from "@html_builder/core/building_blocks/builder_text_input_base";
import {
    basicContainerBuilderComponentProps,
    useActionInfo,
    useBuilderComponent,
    useInputBuilderComponent,
} from "@html_builder/core/utils";
import { Plugin } from "@html_editor/plugin";
import { Component } from "@odoo/owl";
import { AutoComplete } from "@web/core/autocomplete/autocomplete";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import wUtils from "@website/js/utils";

export class WebsiteUrlAutoComplete extends AutoComplete {
    static props = {
        ...AutoComplete.props,
        inputClass: { type: String, optional: true },
        info: { type: Object, optional: true },
        updateValue: { type: Function, optional: true },
    };
    static template = "website.WebsiteUrlAutoComplete";

    get inputClass() {
        return this.props.inputClass;
    }

    /**
     * @override
     */
    get autoCompleteRootClass() {
        return `${super.autoCompleteRootClass} d-flex`;
    }

    /**
     * @override
     */
    onInput() {
        super.onInput();
        this.props.updateValue(this.targetDropdown.value);
    }

    openPreviewUrl() {
        if (this.inputRef.el.value) {
            window.open(this.inputRef.el.value, "_blank");
        }
    }
}

export class WebsiteUrlPicker extends Component {
    static template = "website.WebsiteUrlPicker";
    static components = {
        WebsiteUrlAutoComplete,
    };
    static props = {
        ...basicContainerBuilderComponentProps,
        ...textInputBasePassthroughProps,
        default: { type: String, optional: true },
    };

    setup() {
        super.setup();
        useBuilderComponent();
        this.info = useActionInfo();

        const { state, commit } = useInputBuilderComponent({
            id: this.props.id,
            defaultValue: this.props.default,
        });
        this.state = state;
        this.commit = commit;
    }

    get sources() {
        const body = this.env.getEditingElement().ownerDocument.body;
        return [
            {
                placeholder: _t("Loading..."),
                options: (term) => wUtils.loadOptionsSource(term, body, this.onSelect.bind(this)),
                optionSlot: "urlOption",
            },
        ];
    }

    onChange({ inputValue }) {
        this.commit(inputValue);
    }

    onSelect(val) {
        this.state.value = val;
        this.commit(val);
    }

    updateValue(val) {
        this.state.value = val;
    }
}

class WebsiteUrlPickerPlugin extends Plugin {
    static id = "WebsiteUrlPickerPlugin";

    resources = {
        builder_components: {
            WebsiteUrlPicker,
        },
    };
}

registry.category("website-plugins").add(WebsiteUrlPickerPlugin.id, WebsiteUrlPickerPlugin);

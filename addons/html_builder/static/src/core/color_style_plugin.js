import { Plugin } from "@html_editor/plugin";
import { registry } from "@web/core/registry";
import { applyNeededCss } from "@html_builder/utils/utils_css";
import { withSequence } from "@html_editor/utils/resource";

class ColorStylePlugin extends Plugin {
    static id = "colorStyle";
    static dependencies = ["color"];
    /** @type {import("plugins").BuilderResources} */
    resources = {
        apply_color_style_overrides: withSequence(
            5,
            (element, cssProp, color, forceParams = {}) => {
                applyNeededCss(
                    element,
                    cssProp,
                    color,
                    element.ownerDocument.defaultView.getComputedStyle(element),
                    forceParams
                );
                return true;
            }
        ),
        apply_custom_css_style: withSequence(20, this.applyColorStyle.bind(this)),
    };
    /**
     * @param {Object} context
     * @param {Element} context.editingElement element being edited
     * @param {string} context.styleName CSS style name
     * @param {{force: Boolean, allowImportant: Boolean}} context.forceParams additional parameters to force in color application
     * @param {string} context.value CSS style value
     * @returns {boolean} whether the color style was applied
     */
    applyColorStyle({ editingElement, styleName, forceParams, value }) {
        if (styleName === "background-color") {
            const match = value.match(/var\(--([a-zA-Z0-9-_]+)\)/);
            if (match) {
                value = `bg-${match[1]}`;
            }
            this.dependencies.color.colorElement(
                editingElement,
                value,
                "backgroundColor",
                forceParams
            );
            return true;
        } else if (styleName === "color") {
            const match = value.match(/var\(--([a-zA-Z0-9-_]+)\)/);
            if (match) {
                value = `text-${match[1]}`;
            }
            this.dependencies.color.colorElement(editingElement, value, "color", forceParams);
            return true;
        }
        return false;
    }
}

registry.category("builder-plugins").add(ColorStylePlugin.id, ColorStylePlugin);

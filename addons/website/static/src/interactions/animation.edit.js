import { Animation } from "./animation";
import { registry } from "@web/core/registry";

const AnimationEdit = I => class extends I {
    start() {
        if (this.el.closest(".dropdown")) {
            return;
        }
        // By default, elements are hidden by the css of o_animate.
        // Render elements and trigger the animation then pause it in state 0.
        if (!this.isAnimateOnScroll) {
            this.updateContent();
        }
        this.scrollWebsiteAnimate();
        this.updateContent();
    }
    destroy() {
        // We remove the "o_animate_preview" class here because it is added when
        // an animation is selected in the options, and the "Animation"
        // interaction considers it as part of the initial state. We remove it
        // here because otherwise it is added back when exiting edit mode.
        this.el.classList.remove("o_animate_preview");
    }
};

registry
    .category("public.interactions.edit")
    .add("website.animation", {
        Interaction: Animation,
        mixin: AnimationEdit,
    });

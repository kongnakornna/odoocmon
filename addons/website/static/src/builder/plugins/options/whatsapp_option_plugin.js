import { Plugin } from "@html_editor/plugin";
import { registry } from "@web/core/registry";
import { BuilderAction } from "@html_builder/core/builder_action";
import { BaseOptionComponent, useDomState } from "@html_builder/core/utils";
import { BEGIN } from "@html_builder/utils/option_sequence";
import { withSequence } from "@html_editor/utils/resource";

export class WhatsappOption extends BaseOptionComponent {
    static template = "website.WhatsappOption";
    static selector = ".s_whatsapp";
    setup() {
        super.setup();
        this.state = useDomState((editingElement) => ({
            whatsappNumber: editingElement.dataset.whatsappNumber,
        }));
    }
}

class WhatsappOptionPlugin extends Plugin {
    static id = "whatsappOption";
    resources = {
        builder_options: [withSequence(BEGIN, WhatsappOption)],
        builder_actions: {
            ToggleChatBoxAction,
            AgentNameAction,
            AgentDescriptionAction,
            DefaultMessageAction,
            WhatsappNumberAction,
            ReplaceAvatarAction,
        },
        remove_overlay_options: (el) => el.matches(".s_whatsapp"),
        clean_for_save_handlers: this.cleanForSave.bind(this),
    };
    cleanForSave({ root }) {
        root.querySelector(".s_whatsapp .chatbox")?.classList.add("d-none");
    }
}

export class ToggleChatBoxAction extends BuilderAction {
    static id = "toggleChatBox";
    apply({ editingElement }) {
        // Ensure the chatbox is visible when changing the chatbox elements.
        editingElement.querySelector(".s_whatsapp .chatbox")?.classList.remove("d-none");
    }
}

export class AgentNameAction extends BuilderAction {
    static id = "agentName";
    static dependencies = ["builderActions"];
    apply({ editingElement, value }) {
        editingElement.querySelector(".agent-name").textContent = value;
        this.dependencies.builderActions.getAction("toggleChatBox").apply({
            editingElement: editingElement,
        });
    }
}

export class AgentDescriptionAction extends BuilderAction {
    static id = "agentDescription";
    static dependencies = ["builderActions"];
    apply({ editingElement, value }) {
        editingElement.querySelector(".agent-description").textContent = value;
        this.dependencies.builderActions.getAction("toggleChatBox").apply({
            editingElement: editingElement,
        });
    }
}

export class DefaultMessageAction extends BuilderAction {
    static id = "defaultMessage";
    static dependencies = ["builderActions"];
    apply({ editingElement, value }) {
        editingElement.querySelector(".agent-msg").textContent = value;
        this.dependencies.builderActions.getAction("toggleChatBox").apply({
            editingElement: editingElement,
        });
    }
}

export class WhatsappNumberAction extends BuilderAction {
    static id = "whatsappNumber";
    getValue({ editingElement }) {
        return editingElement.dataset.whatsappNumber;
    }
    apply({ editingElement, value }) {
        if (!value) {
            return;
        }
        editingElement.dataset.whatsappNumber = value;
    }
}

export class ReplaceAvatarAction extends BuilderAction {
    static id = "replaceAvatar";
    static dependencies = ["media", "builderActions"];
    async apply({ editingElement }) {
        const agentImg = editingElement.querySelector(".agent-img");
        // Only show images tabs.
        await this.dependencies.media.openMediaDialog({
            visibleTabs: ["IMAGES"],
            node: agentImg,
        });
        this.dependencies.builderActions.getAction("toggleChatBox").apply({
            editingElement: editingElement,
        });
    }
}

registry.category("website-plugins").add(WhatsappOptionPlugin.id, WhatsappOptionPlugin);

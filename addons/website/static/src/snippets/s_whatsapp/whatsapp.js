import { Interaction } from "@web/public/interaction";
import { registry } from "@web/core/registry";
import { rpc } from "@web/core/network/rpc";

export class Whatsapp extends Interaction {
    static selector = ".s_whatsapp";
    dynamicSelectors = {
        ...this.dynamicSelectors,
        fab: () => this.el.querySelector("#wa-fab"),
        sendBtn: () => this.el.querySelector(".wa-send"),
        ctaBtn: () => this.el.querySelector(".cta-btn"),
        closeBtn: () => this.el.querySelector(".close-btn"),
    };
    dynamicContent = {
        fab: { "t-on-click": this.toggleChat },
        sendBtn: { "t-on-click": this.sendMessage },
        ctaBtn: { "t-on-click": this.sendMessage },
        closeBtn: { "t-on-click": this.toggleChat },
        "#wa-user-message": {
            "t-on-keydown": this.onKeydownMessage,
        },
    };

    setup() {
        this.chatbox = this.el.querySelector(".chatbox");
        this.input = this.el.querySelector("#wa-user-message");
    }

    async willStart() {
        if (this.el.dataset.whatsappNumber) {
            return;
        }
        this.defaultNumber = await rpc("/website/company_phone");
    }

    start() {
        // If no WhatsApp number is configured, we set the company phone number
        // as default WhatsApp number.
        const rawCompanyNumber = this.el.dataset.whatsappNumber || this.defaultNumber;
        this.companyNumber = rawCompanyNumber ? rawCompanyNumber.replace(/\D/g, "") : "";
        const hasNumber = !!this.companyNumber;
        const warningEl = this.chatbox.querySelector(".wa-warning");
        const userInputEl = this.chatbox.querySelector(".user-input");
        // Show warning if no WhatsApp number is configured
        warningEl?.classList.toggle("d-none", hasNumber);
        userInputEl?.classList.toggle("d-none", !hasNumber);
        this.el.dataset.whatsappNumber = this.companyNumber;
    }

    toggleChat() {
        this.chatbox.classList.toggle("d-none");
    }

    sendMessage() {
        const messageText = this.input.value.trim() || "";
        const whatsappUrl = `https://wa.me/${this.companyNumber}?text=${encodeURIComponent(
            messageText
        )}`;
        window.open(whatsappUrl, "_blank");
    }

    onKeydownMessage(ev) {
        if (ev.key === "Enter" && ev.shiftKey) {
            return;
        }

        if (ev.key === "Enter") {
            ev.preventDefault();
            this.sendMessage();
        }
    }
}

registry.category("public.interactions").add("website.whatsapp", Whatsapp);
registry.category("public.interactions.edit").add("website.whatsapp", {
    Interaction: Whatsapp,
});

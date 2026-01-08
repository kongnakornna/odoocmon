import { PaymentScreen } from "@point_of_sale/app/screens/payment_screen/payment_screen";
import { ConfirmationDialog } from "@web/core/confirmation_dialog/confirmation_dialog";
import { _t } from "@web/core/l10n/translation";
import { patch } from "@web/core/utils/patch";
import { markup } from "@odoo/owl";

patch(PaymentScreen.prototype, {
    //@Override
    async _finalizeValidation() {
        await super._finalizeValidation(...arguments);
        const order = this.currentOrder;
        // note: isSACompany guarantees order.is_to_invoice()
<<<<<<< cf3b6826642f4be217c6d2a44612acb8e6278e30
        if (order.isSACompany() && order.finalized && order.l10n_sa_invoice_edi_state !== "sent") {
||||||| 3056facc07024d02829bf2e27c9ee2f56695c99e
        if (order.isSACompany && order.finalized && order.l10n_sa_invoice_edi_state !== "sent") {
=======
        // note: Skips entirely if journal is not onboarded or electronic invoicing is not selected
        if (order.isSACompany && order.finalized && !order.l10n_sa_invoice_qr_code_str) {
>>>>>>> 68d20a92975e1191f665f92720cbf295bee8edf3
            const orderError = _t("%s by going to Backend > Orders > Invoice", order.pos_reference);
            const href = `/odoo/customer-invoices/${this.currentOrder?.raw?.account_move}`;
            const link = markup`<a target="_blank" href=${href} class="text-info fw-bolder">${_t(
                "Invoice"
            )}</a>`;
            const errorInfo = this.currentOrder.raw.account_move ? link : orderError;
            const message = _t(
                `The Receipt and Invoice generated here are not valid documents as there is ` +
                    `an error in their processing. You need to resolve the errors first in %s` +
                    `. Upon Successful submission, you can reprint the Invoice and the Receipt.`,
                errorInfo
            );

            this.dialog.add(ConfirmationDialog, {
                title: _t("ZATCA Validation Error"),
                body: message,
            });
        }
    },
});

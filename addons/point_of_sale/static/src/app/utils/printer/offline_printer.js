import { BasePrinter } from "@point_of_sale/app/utils/printer/base_printer";
import { _t } from "@web/core/l10n/translation";

export class OfflinePrinter extends BasePrinter {
    async setup() {
        super.setup(...arguments);
        this.vendor_id = null;
        this.product_id = null;

        // Start printer detection asynchronously
        this._initializePrinter();
    }

    async _initializePrinter() {
        if (!window?.printer?.getDefaultPrinter) {
            return;
        }

        const printerInfo = await window.printer.getDefaultPrinter();

        if (printerInfo.status && printerInfo.printer) {
            const printer = printerInfo.printer;

            this.vendor_id = printer.vendor_id;
            this.product_id = printer.product_id;
        }
    }

    /**
     * Open cash drawer (send flag to Electron)
     */
    openCashbox() {
        this.sendPrintingJob({ cash_drawer: true });
    }

    /**
     * Main print entry point.
     * Sends data to Electron instead of network printer.
     */
    async sendPrintingJob(print_data) {
        try {
            await window?.printer?.printReceipt({
                receipt: print_data,
                cash_drawer: print_data?.cash_drawer ?? false,
                vendor_id: this.vendor_id,
                product_id: this.product_id,
            });
            return { result: true };
        } catch {
            return {
                result: false,
                message: _t("Could not reach the offline printer service."),
            };
        }
    }

    /**
     * Error wrapper
     */
    getResultsError(errorMessage) {
        return {
            successful: false,
            canRetry: true,
            message: {
                title: _t("Printing Failed"),
                body: errorMessage.message || _t("Printer Error"),
            },
        };
    }
}

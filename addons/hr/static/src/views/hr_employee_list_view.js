import { onWillStart } from "@odoo/owl";

import { registry } from "@web/core/registry";
import { listView } from "@web/views/list/list_view";
import { ListRenderer } from "@web/views/list/list_renderer";
import { useService } from "@web/core/utils/hooks";
import { ListController } from "@web/views/list/list_controller";

import { HrEmployeeNoContentHelperView } from "@hr/views/hr_employee_nocontent_helper/hr_employee_nocontent_helper_view";
import { getHrEmployeeNoContentHelper } from "@hr/core/common/hr_employee_nocontent_helper/hr_employee_nocontent_helper";
import { useArchiveEmployee } from "./archive_employee_hook";

export class EmployeeListController extends ListController {
    setup() {
        super.setup();
        this.archiveEmployee = useArchiveEmployee();
    }

    getStaticActionMenuItems() {
        const menuItems = super.getStaticActionMenuItems();
        const selectedRecords = this.model.root.selection;

        menuItems.archive.callback = this.archiveEmployee.bind(
            this,
            selectedRecords.map(({ resId }) => resId)
        );
        return menuItems;
    }

    async createRecord() {
        await this.props.createRecord();
    }
}

export class EmployeeListRenderer extends ListRenderer {
    static template = "hr.EmployeeListRenderer";
    static components = {
        ...ListRenderer.components,
        HrEmployeeNoContentHelperView,
    };

    setup() {
        super.setup();
        this.state.helper = null;
        this.orm = useService("orm");
        onWillStart(async () => {
            this.state.helper = await getHrEmployeeNoContentHelper(this.orm);
        });
    }

    get _employeesNbr() {
        if (this.props.list.model.useSampleModel) {
            return 0;
        }
        return this.env.model.root.records.length;
    }

    get _isSearching() {
        return this.env.searchModel.query.length > 0;
    }

    get getHelperState() {
        return this.state.helper.getState(this._employeesNbr, this._isSearching);
    }

    get hideHelper() {
        return this.getHelperState.hideHelper;
    }

    /**
     * Overriding this function to avoid displaying the default ActionHelper
     * @override
     */
    get showNoContentHelper() {
        return false;
    }
}

registry.category("views").add("hr_employee_list", {
    ...listView,
    Renderer: EmployeeListRenderer,
    Controller: EmployeeListController,
});

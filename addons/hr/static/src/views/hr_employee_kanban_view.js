import { onWillStart } from "@odoo/owl";

import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { kanbanView } from "@web/views/kanban/kanban_view";
import { KanbanRenderer } from "@web/views/kanban/kanban_renderer";
import { KanbanController } from "@web/views/kanban/kanban_controller";

import { getHrEmployeeNoContentHelper } from "@hr/core/common/hr_employee_nocontent_helper/hr_employee_nocontent_helper";
import { HrEmployeeNoContentHelperView } from "@hr/views/hr_employee_nocontent_helper/hr_employee_nocontent_helper_view";
import { useArchiveEmployee } from "./archive_employee_hook";

export class EmployeeKanbanController extends KanbanController {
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
}

export class EmployeeKanbanRenderer extends KanbanRenderer {
    static template = "hr.EmployeeKanbanRenderer";
    static components = {
        ...KanbanRenderer.components,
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

registry.category("views").add("hr_employee_kanban", {
    ...kanbanView,
    Renderer: EmployeeKanbanRenderer,
    Controller: EmployeeKanbanController,
});

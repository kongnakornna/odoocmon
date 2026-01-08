import { Avatar } from "@mail/views/web/fields/avatar/avatar";
import { useService } from "@web/core/utils/hooks";
import { onWillStart, useState } from "@odoo/owl";

import { getHrEmployeeNoContentHelper } from "@hr/core/common/hr_employee_nocontent_helper/hr_employee_nocontent_helper";
import { HierarchyRenderer } from "@web_hierarchy/hierarchy_renderer";
import { HrEmployeeHierarchyCard } from "./hr_employee_hierarchy_card";
import { HrEmployeeNoContentHelperView } from "../hr_employee_nocontent_helper/hr_employee_nocontent_helper_view";

export class HrEmployeeHierarchyRenderer extends HierarchyRenderer {
    static template = "hr.HrEmployeeHierarchyRenderer";
    static components = {
        ...HierarchyRenderer.components,
        HierarchyCard: HrEmployeeHierarchyCard,
        Avatar,
        HrEmployeeNoContentHelperView,
    };

    setup() {
        super.setup();
        this.state = useState({ helper: null });
        this.orm = useService("orm");
        onWillStart(async () => {
            this.state.helper = await getHrEmployeeNoContentHelper(this.orm);
        });
        this.action = useService("action");
    }

    get employeesInCycleIds() {
        return this.props.model.nodesInCycle;
    }

    _displayEmployeesInCycle() {
        const { model } = this.props;
        const resModel = model.resModel;

        this.action.doAction({
            type: "ir.actions.act_window",
            res_model: resModel,
            domain: [["id", "in", this.employeesInCycleIds]],
            views: [
                [false, "list"],
                [false, "form"],
            ],
            target: "current",
        });
    }

    get _employeesNbr() {
        if (this.props.model.useSampleModel) {
            return 0;
        }
        return this.props.model.resIds.length;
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

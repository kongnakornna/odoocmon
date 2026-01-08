import { Component } from "@odoo/owl";
import { HrEmployeeNoContentHelperState } from "@hr/core/common/hr_employee_nocontent_helper/hr_employee_nocontent_helper_state";
import { HrEmployeeOnboardingHelper } from "./hr_employee_onboarding_helper_view";
import { HrEmployeeAdminOnboardingHelper } from "./hr_employee_admin_onboarding_helper_view";
import { HrEmployeeRegularHelper } from "./hr_employee_regular_helper_view";
import { HrEmployeeSearchHelper } from "./hr_employee_search_helper_view";

/**
 * Either:
 * - Hide
 * - Display the onboarding helper
 * - Display the regular helper
 */
export class HrEmployeeNoContentHelperView extends Component {
    static template = "hr.EmployeeHelper";
    static props = {
        helperState: { type: HrEmployeeNoContentHelperState },
    };
    static components = {
        HrEmployeeRegularHelper,
        HrEmployeeOnboardingHelper,
        HrEmployeeAdminOnboardingHelper,
        HrEmployeeSearchHelper,
    };

    get showHelper() {
        return !this.props.helperState.hideHelper;
    }

    get showSearchNoResults() {
        return this.props.helperState.showSearchNoResults;
    }

    get showRegularHelper() {
        return this.props.helperState.isRegular;
    }

    get regularHelperShowCreate() {
        return this.props.helperState.showEmptyCreate;
    }

    get showOnboardingHelper() {
        return this.props.helperState.isOnboarding;
    }

    get showOnboardingLoadSample() {
        return this.props.helperState.showOnboardingLoadSample;
    }
}

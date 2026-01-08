import { user } from "@web/core/user";
import {
    HrEmployeeNoContentHelperState,
    onboardingHelperType,
    regularHelperType,
} from "@hr/core/common/hr_employee_nocontent_helper/hr_employee_nocontent_helper_state";

/**
 * Factory that instantiates an `HrEmployeeNoContentHelper` using the ORM.
 * @returns {HrEmployeeNoContentHelper}
 */
export async function getHrEmployeeNoContentHelper(orm) {
    const hasEmployeeRights = await orm.call("hr.employee", "has_employee_create_access", []);
    const isOnboarding = await orm.call("hr.employee", "is_onboarding", [
        user.context.allowed_company_ids,
    ]);
    const helperType = isOnboarding ? onboardingHelperType : regularHelperType;
    return new HrEmployeeNoContentHelper(helperType, hasEmployeeRights);
}

/**
 * Factory that instantiates a `HrEmployeeNoContentHelper` with type `regular` using the ORM.
 * @returns {HrEmployeeNoContentHelper}
 */
export async function getHrEmployeeRegularHelper(orm) {
    const hasEmployeeRights = await orm.call("hr.employee", "has_employee_create_access", []);
    return new HrEmployeeNoContentHelper(regularHelperType, hasEmployeeRights);
}

export class HrEmployeeNoContentHelper {
    /**
     * @param {String} helperType : type of the helper, see `HrEmployeeNoContentHelperState` class
     * @param {Boolean} hasEmployeeRights Wether the user has the rights to create employees and load employees sample data
     */
    constructor(helperType, hasEmployeeRights) {
        this._helperType = helperType;
        this._hasEmployeeRights = hasEmployeeRights;
    }

    /**
     * @param {Array<String>} employeeNbr Number of displayed employees (after applying search filters)
     * @param {Boolean} isSearching Wether there are active search filters or not
     * @returns {HrEmployeeNoContentHelperState}
     */
    getState(employeeNbr, isSearching) {
        if (employeeNbr > 0) {
            return new HrEmployeeNoContentHelperState(this._helperType, "hide");
        }

        if (isSearching) {
            return new HrEmployeeNoContentHelperState(this._helperType, "showSearchNoResults");
        }

        if (this._helperType == onboardingHelperType) {
            if (this._hasEmployeeRights) {
                return new HrEmployeeNoContentHelperState(
                    this._helperType,
                    "showOnboardingLoadSample"
                );
            }
            return new HrEmployeeNoContentHelperState(this._helperType, "showOnboardingMessage");
        }

        // Regular helper states
        if (this._hasEmployeeRights) {
            return new HrEmployeeNoContentHelperState(this._helperType, "showEmptyCreate");
        }
        return new HrEmployeeNoContentHelperState(this._helperType, "showEmpty");
    }
}

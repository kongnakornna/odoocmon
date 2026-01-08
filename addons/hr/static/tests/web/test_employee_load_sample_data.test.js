import { test, expect } from "@odoo/hoot";
import { HrEmployeeNoContentHelper } from "@hr/core/common/hr_employee_nocontent_helper/hr_employee_nocontent_helper";
import {
    onboardingHelperType,
    regularHelperType,
} from "@hr/core/common/hr_employee_nocontent_helper/hr_employee_nocontent_helper_state";

test("HrEmployeeNoContentHelper hideHelper", () => {
    const expected = "hide";
    const isOnboarding = true;
    let hasEmployeeRights = true;
    const employees = 2;
    let isSearching = true;
    _testHelperState(isOnboarding, hasEmployeeRights, employees, isSearching, expected);

    // Whatever the changed value, as there are employees in the view, it should still hide the helper
    isSearching = false;
    _testHelperState(isOnboarding, hasEmployeeRights, employees, isSearching, expected);

    hasEmployeeRights = true;
    _testHelperState(isOnboarding, hasEmployeeRights, employees, isSearching, expected);
});

test("HrEmployeeNoContentHelper onboarding", () => {
    const isOnboarding = true;
    let hasEmployeeRights = true;
    const employees = 0;
    let isSearching = false;
    _testHelperState(
        isOnboarding,
        hasEmployeeRights,
        employees,
        isSearching,
        "showOnboardingLoadSample"
    );

    hasEmployeeRights = false;
    _testHelperState(
        isOnboarding,
        hasEmployeeRights,
        employees,
        isSearching,
        "showOnboardingMessage"
    );

    hasEmployeeRights = true;
    isSearching = true;
    _testHelperState(
        isOnboarding,
        hasEmployeeRights,
        employees,
        isSearching,
        "showSearchNoResults"
    );
});

test("HrEmployeeNoContentHelper regular helper test", () => {
    const isOnboarding = false;
    let hasEmployeeRights = true;
    const employees = 0;
    let isSearching = false;
    _testHelperState(isOnboarding, hasEmployeeRights, employees, isSearching, "showEmptyCreate");

    hasEmployeeRights = false;
    _testHelperState(isOnboarding, hasEmployeeRights, employees, isSearching, "showEmpty");

    isSearching = true;
    _testHelperState(
        isOnboarding,
        hasEmployeeRights,
        employees,
        isSearching,
        "showSearchNoResults"
    );
});

function _testHelperState(isOnboarding, hasEmployeeRights, employeesNbr, isSearching, expected) {
    const helperType = isOnboarding ? onboardingHelperType : regularHelperType;
    const stateGetter = new HrEmployeeNoContentHelper(helperType, hasEmployeeRights);
    const helperState = stateGetter.getState(employeesNbr, isSearching);
    expect(helperState._state).toBe(expected, {
        message:
            `For isOnboarding: ${isOnboarding} - hasEmployeeRights: ${hasEmployeeRights} - employeesNbr: ${employeesNbr} - ` +
            `isSearching: ${isSearching}  =====  Expected '${expected}', got '${helperState._state}'.`,
    });
}

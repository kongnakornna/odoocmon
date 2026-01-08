/**
 * Wraps the state of the `HrEmployeeNoContentHelper`.
 * Only one of those methods will return `True` at a given time :
 * - `isRegular`: Show regular helper
 * - `isOnboarding`: Show onboarding helper
 */
export class HrEmployeeNoContentHelperState {
    constructor(type, state) {
        this._state = state;
        this._type = type;
    }

    get isRegular() {
        return this._type == regularHelperType;
    }

    get isOnboarding() {
        return this._type == onboardingHelperType;
    }

    // ============= Common states ===============
    get hideHelper() {
        return this._state == "hide";
    }

    get showSearchNoResults() {
        return this._state == "showSearchNoResults";
    }

    // ============= Regular states ==============
    get showEmpty() {
        return this._state == "showEmpty";
    }

    get showEmptyCreate() {
        return this._state == "showEmptyCreate";
    }

    // ============ Onboarding states ============
    // For employee.private only
    get showOnboardingLoadSample() {
        return this._state == "showOnboardingLoadSample";
    }

    // For employee.public only: do not display "Load Sample Data" and "Create Employee" buttons
    get showOnboardingMessage() {
        return this._state == "showOnboardingMessage";
    }
}

export const regularHelperType = "regular";
export const onboardingHelperType = "onboarding";

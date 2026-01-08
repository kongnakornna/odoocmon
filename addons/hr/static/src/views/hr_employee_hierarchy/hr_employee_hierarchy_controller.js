import { HierarchyController } from "@web_hierarchy/hierarchy_controller";

export class HrEmployeeHierarchyController extends HierarchyController {
    /**
     * Ovewrite to avoid displaying the default hierarchy helper
     * @override
     */
    get displayNoContent() {
        return false;
    }
}

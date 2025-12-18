# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo.tests import HttpCase, tagged, new_test_user


@tagged('is_tour')
class TestVersionTimelineAutoSaveTour(HttpCase):
    def test_version_timeline_auto_save_tour(self):
        user = new_test_user(self.env, login='alice', groups="hr.group_hr_manager")
        bob_user = new_test_user(self.env, login="Bob", name="Bob M.")

        self.env['hr.employee'].create([{
            'name': 'Alice',
            'user_id': user.id,
        }])

        bob_employee = self.env['hr.employee'].create([{
            'name': 'Bob M.',
            "user_id": bob_user.id,
        }])

        self.start_tour("/odoo", 'version_timeline_auto_save_tour', login="alice")
        self.assertFalse(bob_employee.version_ids[-1].contract_date_start)

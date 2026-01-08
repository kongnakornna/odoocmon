from odoo import api, fields, models
from odoo.exceptions import ValidationError


class HrWorkLocation(models.Model):
    _inherit = "hr.work.location"

    workplace_latitude = fields.Float(string="Workplace latitude", digits=(10, 7), readonly=True)
    workplace_longitude = fields.Float(string="Workplace Longitude", digits=(10, 7), readonly=True)
    workplace_radius = fields.Float(string="Workplace Radius", default=0.0, required=True, help="Radius in meters.")

    @api.constrains('workplace_radius')
    def _check_workplace_radius(self):
        for rec in self:
            if rec.workplace_radius < 0:
                raise ValidationError(self.env._("Workplace radius must be zero or positive."))

    def open_workplace_location_map(self):
        # Opens the map popup to select location
        return {
            "type": "ir.actions.client",
            "tag": "open_workplace_location_map",
            "target": "new",
            "name": "Select the Workplace Location",
            "context": {
                "location_res_id": self.id,
                "location_latitude": self.workplace_latitude,
                "location_longitude": self.workplace_longitude,
                "footer": False,
            },
        }

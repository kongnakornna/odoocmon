# Part of Odoo. See LICENSE file for full copyright and licensing details.

from odoo.tests import TransactionCase, tagged


@tagged('-at_install', 'post_install')
class TestWebsiteSchemaData(TransactionCase):
    def test_organization_schema(self):
        website = self.env['website']
        company = self.env['res.company'].search([], limit=1)
        try:
            schema = website.organization_structured_data(company)
            schema.render_json()
        except (ValueError, TypeError):
            self.fail("organization_structured_data() raised ValueError unexpectedly!")

    def test_contact_schema(self):
        website = self.env['website']
        company = self.env['res.company'].search([], limit=1)
        company.write({'phone': '+123456789', 'email': 'test@example.com'})
        try:
            schema = website.contact_structured_data(company)
            schema.render_json()
        except (ValueError, TypeError):
            self.fail("contact_structured_data() raised ValueError unexpectedly!")

    def test_postal_address_schema(self):
        website = self.env['website']
        company = self.env['res.company'].search([], limit=1)
        company.write({
            'street': '123 Main St',
            'city': 'Anytown',
            'zip': '12345',
            'country_id': self.env['res.country'].search([], limit=1).id,
        })
        try:
            schema = website.postal_address_structured_data(company)
            schema.render_json()
        except (ValueError, TypeError):
            self.fail("postal_address_structured_data() raised ValueError unexpectedly!")

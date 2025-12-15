from odoo import fields, models


class ResCompany(models.Model):
    _inherit = 'res.company'

    l10n_es_simplified_invoice_limit = fields.Float(
        string="Simplified Invoice limit amount",
        help="Over this amount is not legally possible to create a simplified invoice",
        default=400,
    )
    l10n_es_certificate_ids = fields.One2many(
        string='Spain EDI signing certificate',
        comodel_name='certificate.certificate',
        inverse_name='company_id',
        domain=[('scope', '=', 'spain_edi')]
    )

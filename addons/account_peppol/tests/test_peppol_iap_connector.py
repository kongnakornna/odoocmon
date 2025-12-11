from odoo.tests import TransactionCase, tagged

from odoo.addons.account_peppol.tests.connector_common import ConnectorCommon
from odoo.addons.account_peppol.tools.peppol_iap_connector import PeppolIAPConnector


@tagged('-at_install', 'post_install')
class TestPeppolIAPConnector(TransactionCase, ConnectorCommon):

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.connector = PeppolIAPConnector('test')

    def test_init_fails_in_demo(self):
        with self.assertRaises(AssertionError):
            PeppolIAPConnector('demo')
        self.assertTrue(self.connector.base_url)

    def test_can_connect(self):
        with self._mock_can_connect_route() as mocked_can_connect:
            connect_vals = self.connector.can_connect(peppol_identifier='test:test', db_uuid='test', connect_token='test')
        mocked_can_connect.assert_called_once()
        self.assertTrue(connect_vals.get('auth_required'))

    def test_create_connection(self):
        with self._mock_connect_route() as mocked_connect:
            res = self.connector.create_connection(
                peppol_identifier='test:test',
                db_uuid='test',
                company=self.env.company,
                public_key='test',
                auth_token='test',
                company_details={'test': 'test'},
            )
        mocked_connect.assert_called_once()
        self.assertEqual(res, {
            'id_client': 'test_id_client',
            'refresh_token': 'test_refresh_token',
            'peppol_state': 'smp_registration',
        })

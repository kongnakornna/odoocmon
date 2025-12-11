from unittest.mock import Mock, patch
from urllib.parse import quote_plus


class ConnectorCommon:

    def _mock_connect_route(self, success=True):
        mock_post = Mock()
        mock_post.status_code = 200
        if success:
            mock_post.return_value.json.return_value = {
                'result': {
                    'id_client': 'test_id_client',
                    'refresh_token': 'test_refresh_token',
                    'peppol_state': 'smp_registration',
                }
            }
        else:
            mock_post.return_value.json.return_value = {
                'error': {},
            }
        return patch('requests.post', mock_post)

    def _mock_can_connect_route(self, success=True, with_auth=True):
        mock_get = Mock()
        if success:
            mock_get.status_code = 200
            auth_vals = {
                'available_auths': {
                    'itsme': {'authorization_url': 'test_authorization_url'},
                },
            } if with_auth else {}
            mock_get.return_value.json.return_value = {
                'auth_required': with_auth,
                **auth_vals,
            }
        else:
            mock_get.status_code = 400

        return patch('requests.get', return_value=mock_get)

    def _mock_call_peppol_proxy(self, return_value):
        return patch('odoo.addons.account_peppol.models.account_edi_proxy_client.Account_Edi_Proxy_ClientUser._call_peppol_proxy', return_value=return_value)

    def _mock_can_connect(self, with_auth=False):
        return patch('odoo.addons.account_peppol.wizard.peppol_registration.PeppolIAPConnector.can_connect', return_value={'auth_required': with_auth})

    def _mock_connect(self, success=True, peppol_state='smp_registration'):
        return patch(
            'odoo.addons.account_peppol.wizard.peppol_registration.PeppolIAPConnector.create_connection',
            return_value={'id_client': 'test_id_client', 'refresh_token': 'test_refresh_token', 'peppol_state': peppol_state},
        )

    def _mock_unregister(self):
        
        return self._mock_call_peppol_proxy(return_value=)

    def _mock_lookup(self, peppol_identifier, success=True):
        mock_get = Mock()
        if success:
            mock_get.status_code = 200
            mock_get.return_value.json.return_value = {
                'result': {
                    'identifier': peppol_identifier,
                    'smp_base_url': 'http://example.com/smp',
                    'ttl': 60,
                    'service_group_url': "http://example.com/smp/iso6523-actorid-upis%3A%3A" + quote_plus(peppol_identifier),
                    'services': [],
                }
            }
        else:
            mock_get.status_code = 404
            mock_get.return_value.json.return_value = {
                'error': {
                    'code': 'NOT_FOUND',
                    'message': 'no naptr record',
                    'retryable': False,
                },
            }
        return patch('requests.get', mock_get)

import logging
import requests
import uuid

from typing import Literal
from urllib import parse

from odoo import _
from odoo.exceptions import UserError
from odoo.tools.urls import urljoin as url_join

_logger = logging.getLogger(__name__)

TIMEOUT = 10
PEPPOL_PROXY_URLS = {
    'prod': 'https://peppol.api.odoo.com',
    'test': 'https://peppol.test.odoo.com',
}


class PeppolIAPConnector:

    def __init__(self, proxy_mode: Literal['prod', 'test']):
        assert proxy_mode in ('prod', 'test')
        self.proxy_mode = proxy_mode
        self.base_url = PEPPOL_PROXY_URLS[proxy_mode]

    def call_public_jsonrpc(self, endpoint, params):
        url = url_join(self.base_url, endpoint)
        payload = {
            'jsonrpc': '2.0',
            'method': 'call',
            'params': params or {},
            'id': uuid.uuid4().hex,
        }
        response = requests.post(
            url,
            json=payload,
            timeout=TIMEOUT,
            headers={'content-type': 'application/json'},
        )
        response.raise_for_status()
        return response.json()

    def call_public_http(self, endpoint):
        url = url_join(self.base_url, endpoint)
        try:
            response = requests.get(url, timeout=TIMEOUT)
            response.raise_for_status()
        except requests.exceptions.RequestException as e:
            _logger.debug("Failed to connect Odoo Peppol Proxy %s. %s", endpoint, e)
            raise UserError(_("Failed to connect to Odoo Peppol Proxy."))
        return response

    def call_public_http_to_dict(self, endpoint):
        response = self.call_public_http(endpoint)
        try:
            decoded_response = response.json()
        except ValueError:
            _logger.error('Invalid JSON response %s from Odoo Peppol Proxy %s', response.status_code, endpoint)
            raise UserError(_("Invalid JSON response from Odoo Peppol Proxy."))
        return decoded_response

    def can_connect(self, peppol_identifier, db_uuid, connect_token):
        query = parse.urlencode({'dbuuid': db_uuid, 'peppol_identifier': peppol_identifier.lower(), 'connect_token': connect_token})
        return self.call_public_http_to_dict(f'/api/peppol/2/can_connect?{query}')

    def create_connection(self, peppol_identifier, db_uuid, company, public_key, auth_token=None, **company_details):
        params = {
            'peppol_identifier': peppol_identifier,
            'dbuuid': db_uuid,
            'company_id': company.id,
            'public_key': public_key,
            'auth_token': auth_token,
            **company_details
        }
        response = self.call_public_jsonrpc('/api/peppol/2/connect', params)
        if 'error' in response:
            raise UserError(response['error']['data']['message'])
        return response['result']

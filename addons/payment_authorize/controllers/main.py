# Part of Odoo. See LICENSE file for full copyright and licensing details.

import hashlib
import hmac
import pprint

from werkzeug.exceptions import Forbidden

from odoo import _, http
from odoo.exceptions import ValidationError
from odoo.http import request

from odoo.addons.payment import utils as payment_utils
from odoo.addons.payment.logging import get_payment_logger
from odoo.addons.payment_authorize import const

_logger = get_payment_logger(__name__)


class AuthorizeController(http.Controller):
    _return_url = '/payment/authorize/return'
    _webhook_url = '/payment/authorize/webhook'

    @http.route('/payment/authorize/payment', type='jsonrpc', auth='public')
    def authorize_payment(self, reference, partner_id, access_token, opaque_data):
        """ Make a payment request and handle the response.

        :param str reference: The reference of the transaction
        :param int partner_id: The partner making the transaction, as a `res.partner` id
        :param str access_token: The access token used to verify the provided values
        :param dict opaque_data: The payment details obfuscated by Authorize.Net
        :return: None
        """
        # Check that the transaction details have not been altered
        if not payment_utils.check_access_token(access_token, reference, partner_id):
            raise ValidationError(_("Received tampered payment request data."))

        # Send the payment request to Authorize.Net.
        tx_sudo = request.env['payment.transaction'].sudo().search([('reference', '=', reference)])
        response_content = tx_sudo._authorize_create_transaction_request(opaque_data)

        # Handle the payment request response
        _logger.info(
            "Payment request response for transaction %s:\n%s",
            reference, pprint.pformat(response_content)
        )
        tx_sudo._process('authorize', {'response': response_content})

    @http.route(_return_url, type='http', auth='public', methods=['GET', 'POST'], csrf=False)
    def authorize_return_from_checkout(self, **data):
        """Process the payment data sent by Authorize.Net after redirection from checkout

        :param dict data: The payment data
        :return: Redirect to payment status page
        """
        _logger.info("Handling redirection from Authorize.Net with data:\n%s", pprint.pformat(data))

        tx_sudo = request.env['payment.transaction'].sudo()._search_by_reference(
            'authorize', data
        )

        # Fetch the status of the transaction
        response_content = tx_sudo._authorize_get_transaction_status()

        # Process the transaction
        _logger.info(
            "Retrieved status of transaction with reference %s:\n%s",
            tx_sudo.reference, pprint.pformat(response_content)
        )
        tx_sudo._process('authorize', {'response': response_content})

        return request.redirect('/payment/status')

    @http.route(_webhook_url, type='http', auth='public', methods=['POST'], csrf=False)
    def authorize_webhook(self):
        """Process the payment data sent by Authorize.Net to the webhook.

        See https://developer.authorize.net/api/reference/features/webhooks.html

        :return: An empty string to acknowledge the notification.
        :rtype: str
        """
        data = request.get_json_data()
        if not data or not isinstance(data, dict):
            _logger.warning("Received webhook with invalid data format")
            return request.make_json_response('')

        _logger.info("Notification received from Authorize.Net with data:\n%s", pprint.pformat(data))

        try:
            event_type = data.get('eventType')
            if event_type not in const.WEBHOOK_HANDLED_EVENTS:
                _logger.info("Received webhook with unhandled event type: %s", event_type)
                return request.make_json_response('')

            tx_sudo = request.env['payment.transaction'].sudo()._search_by_reference(
                'authorize', data
            )
            if not tx_sudo:
                _logger.warning(
                    "No transaction found for webhook notification with event type %s", event_type
                )
                return request.make_json_response('')

            self._verify_signature(data, tx_sudo)
            tx_sudo._process('authorize', data)
        except Forbidden:
            _logger.warning("Received notification with invalid signature")
        except ValidationError:
            _logger.exception("Unable to handle the notification data; skipping to acknowledge")

        _logger.info("Webhook notification acknowledged")
        return request.make_json_response('')

    @staticmethod
    def _verify_signature(notification_data, tx_sudo):
        """Check that the received signature matches the expected one.

        :param dict notification_data: The notification data.
        :param payment.transaction tx_sudo: The sudoed transaction referenced by the payment data.
        :return: None
        :raise Forbidden: If the signatures don't match.
        """
        signature_header = request.httprequest.headers.get('X-ANET-Signature')
        if not signature_header or not signature_header.startswith('sha512='):
            _logger.warning("Received notification with missing or invalid signature")
            raise Forbidden()

        received_signature = signature_header.split('=', 1)[1].upper()
        signature_key = tx_sudo.provider_id.authorize_signature_key
        if not signature_key:
            _logger.warning("Received notification but signature key is not configured")
            raise Forbidden()

        raw_body = request.httprequest.get_data()
        expected_signature = hmac.new(
            signature_key.encode('utf-8'),
            raw_body,
            hashlib.sha512
        ).hexdigest().upper()

        if not hmac.compare_digest(expected_signature, received_signature):
            _logger.warning("Received notification with invalid signature")
            raise Forbidden()

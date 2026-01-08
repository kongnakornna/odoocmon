# Part of Odoo. See LICENSE file for full copyright and licensing details.

from unittest.mock import patch

from odoo.tests import tagged
from odoo.tools import mute_logger

from odoo.addons.payment.tests.http_common import PaymentHttpCommon
from odoo.addons.payment_authorize.controllers.main import AuthorizeController
from odoo.addons.payment_authorize.tests.common import AuthorizeCommon


@tagged('post_install', '-at_install')
class TestProcessingFlows(AuthorizeCommon, PaymentHttpCommon):

    @mute_logger('odoo.addons.payment_authorize.controllers.main')
    def test_return_notification_triggers_processing(self):
        """Test that receiving a valid return notification triggers the processing of the
        payment data."""
        tx = self._create_transaction('redirect', provider_reference=self.trans_id)
        url = self._build_url(AuthorizeController._return_url)
        return_data = {'referenceId': tx.reference}

        transaction_details = {
            'transaction': {
                'transactionId': self.trans_id,
                'transactionType': 'authCaptureTransaction',
                'responseCode': 1,
                'authAmount': self.amount,
            }
        }

        with patch(
            'odoo.addons.payment_authorize.models.authorize_request.AuthorizeAPI'
            '.get_transaction_details',
            return_value=transaction_details
        ), patch(
            'odoo.addons.payment.models.payment_transaction.PaymentTransaction._process'
        ) as process_mock:
            self._make_http_get_request(url, params=return_data)
        self.assertEqual(process_mock.call_count, 1)

    @mute_logger('odoo.addons.payment_authorize.controllers.main')
    def test_webhook_notification_triggers_processing(self):
        """Test that receiving a valid webhook notification triggers the processing of the
        payment data."""
        self._create_transaction('direct', provider_reference=self.trans_id)
        url = self._build_url(AuthorizeController._webhook_url)

        with patch(
            'odoo.addons.payment_authorize.controllers.main.AuthorizeController._verify_signature'
        ), patch(
            'odoo.addons.payment.models.payment_transaction.PaymentTransaction._process'
        ) as process_mock:
            self._make_json_request(url, data=self.webhook_authcapture_data)
        self.assertEqual(process_mock.call_count, 1)

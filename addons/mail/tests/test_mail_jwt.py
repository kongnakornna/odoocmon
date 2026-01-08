# Part of Odoo. See LICENSE file for full copyright and licensing details.

import base64
import binascii
import json

from freezegun import freeze_time

from odoo.tests.common import BaseCase, tagged

from odoo.addons.mail.tools import jwt


@tagged("mail_jwt")
class TestMailJwt(BaseCase):
    def test_vapid_keys_generation(self):
        private_key, public_key = jwt.generate_vapid_keys()
        self.assertIsInstance(private_key, str)
        self.assertIsInstance(public_key, str)

        try:
            jwt.base64_decode_with_padding(private_key)
            jwt.base64_decode_with_padding(public_key)
        except binascii.Error:
            self.fail("Keys are not valid base64 strings")

    def test_hs256_sign_verify(self):
        secret = base64.urlsafe_b64encode(b"my_secret_key").decode("ascii")
        claims = {"sub": "1234567890", "name": "John Doe", "iat": 1516239022}

        token = jwt.sign(claims, secret, ttl=60, algorithm=jwt.Algorithm.HS256)

        self.assertIsInstance(token, str)
        parts = token.split(".")
        self.assertEqual(len(parts), 3)

        decoded = jwt.verify(token, secret, algorithm=jwt.Algorithm.HS256)
        self.assertEqual(decoded["sub"], "1234567890")
        self.assertEqual(decoded["name"], "John Doe")

    def test_es256_sign_verify(self):
        private_key, public_key = jwt.generate_vapid_keys()
        claims = {"sub": "secure_user", "admin": True}

        token = jwt.sign(claims, private_key, ttl=300, algorithm=jwt.Algorithm.ES256)
        decoded = jwt.verify(token, public_key, algorithm=jwt.Algorithm.ES256)
        self.assertEqual(decoded["sub"], "secure_user")
        self.assertTrue(decoded["admin"])

    def test_token_expiration(self):
        secret = base64.urlsafe_b64encode(b"secret").decode("ascii")
        claims = {"foo": "bar"}

        with freeze_time("2023-01-01 12:00:00"):
            token = jwt.sign(claims, secret, ttl=60, algorithm=jwt.Algorithm.HS256)

        # 30 seconds later
        with freeze_time("2023-01-01 12:00:30"):
            jwt.verify(token, secret, algorithm=jwt.Algorithm.HS256)

        # 61 seconds later
        with freeze_time("2023-01-01 12:01:01"):
            with self.assertRaisesRegex(ValueError, "Token expired"):
                jwt.verify(token, secret, algorithm=jwt.Algorithm.HS256)

    def test_invalid_signature(self):
        secret = base64.urlsafe_b64encode(b"secret").decode("ascii")
        claims = {"foo": "bar"}
        token = jwt.sign(claims, secret, ttl=60, algorithm=jwt.Algorithm.HS256)

        header, _, sig = token.split(".")
        fake_payload = (
            base64.urlsafe_b64encode(json.dumps({"foo": "baz"}).encode())
            .decode()
            .strip("=")
        )
        bad_token = f"{header}.{fake_payload}.{sig}"

        with self.assertRaisesRegex(ValueError, "Invalid signature"):
            jwt.verify(bad_token, secret, algorithm=jwt.Algorithm.HS256)

    def test_wrong_key(self):
        secret1 = base64.urlsafe_b64encode(b"secret1").decode("ascii")
        secret2 = base64.urlsafe_b64encode(b"secret2").decode("ascii")
        token = jwt.sign({}, secret1, ttl=60, algorithm=jwt.Algorithm.HS256)

        with self.assertRaisesRegex(ValueError, "Invalid signature"):
            jwt.verify(token, secret2, algorithm=jwt.Algorithm.HS256)

    def test_malformed_token(self):
        secret = base64.urlsafe_b64encode(b"secret").decode("ascii")
        with self.assertRaisesRegex(ValueError, "Invalid token format"):
            jwt.verify("he.he", secret, algorithm=jwt.Algorithm.HS256)

    def test_invalid_algorithm_header(self):
        header = (
            base64.urlsafe_b64encode(json.dumps({"typ": "JWT", "alg": "none"}).encode())
            .decode()
            .strip("=")
        )
        payload = base64.urlsafe_b64encode(json.dumps({}).encode()).decode().strip("=")
        token = f"{header}.{payload}."

        secret = base64.urlsafe_b64encode(b"s").decode("ascii")

        with self.assertRaisesRegex(ValueError, "Invalid algorithm"):
            jwt.verify(token, secret, algorithm=jwt.Algorithm.HS256)

    def test_mismatched_algorithm_usage(self):
        secret = base64.urlsafe_b64encode(b"s").decode("ascii")
        token = jwt.sign({}, secret, ttl=60, algorithm=jwt.Algorithm.HS256)
        _, public_key = jwt.generate_vapid_keys()

        with self.assertRaisesRegex(ValueError, "Invalid algorithm"):
            jwt.verify(token, public_key, algorithm=jwt.Algorithm.ES256)

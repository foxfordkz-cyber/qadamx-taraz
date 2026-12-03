"""Persistent loopback development issuer. Never imported by production app.

Local identities are separate from Supabase. JWT signatures, expiry, audience,
issuer and the application's existing per-request membership checks stay enabled.
Passwords use salted PBKDF2; refresh tokens are hashed, rotating and revocable.
"""

import hashlib
import hmac
import json
import secrets
import sqlite3
import time
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

import jwt
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec

from app.auth import TokenVerifier
from app.config import Settings
from app.errors import APIError


class LocalSettings(Settings):
    def jwks_url(self):
        if self.supabase_url != "http://127.0.0.1:4318":
            raise ValueError("Local Auth is restricted to the dedicated loopback origin")
        if self.jwt_issuer != self.supabase_url + "/auth/v1":
            raise ValueError("Local issuer mismatch")
        return self.jwt_issuer + "/.well-known/jwks.json"


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def password_hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 600_000).hex()


class IdentityStore:
    def __init__(self, home: Path):
        self.path = home / "identities.sqlite3"
        with self.db() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL,
                    salt TEXT NOT NULL, password TEXT NOT NULL, created TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    id TEXT PRIMARY KEY, user_id TEXT NOT NULL,
                    refresh_hash TEXT UNIQUE NOT NULL, expires INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS attempts (
                    email TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL
                );
            """)
        keyfile = home / "issuer-key.pem"
        if not keyfile.exists():
            key = ec.generate_private_key(ec.SECP256R1())
            with keyfile.open("xb") as file:
                file.write(
                    key.private_bytes(
                        serialization.Encoding.PEM,
                        serialization.PrivateFormat.PKCS8,
                        serialization.NoEncryption(),
                    )
                )
        self.key = serialization.load_pem_private_key(keyfile.read_bytes(), password=None)
        self.jwk = json.loads(jwt.algorithms.ECAlgorithm.to_jwk(self.key.public_key()))
        self.jwk.update(kid="qadam-persistent-local-v1", alg="ES256", use="sig")

    @contextmanager
    def db(self):
        db = sqlite3.connect(self.path, timeout=10)
        db.row_factory = sqlite3.Row
        try:
            with db:
                yield db
        finally:
            db.close()

    @staticmethod
    def validate(email, password):
        if not isinstance(email, str) or not isinstance(password, str):
            raise ValueError("Email and password required")
        email = email.strip().lower()
        if not 3 <= len(email) <= 254 or email.count("@") != 1 or " " in email:
            raise ValueError("Valid local email identifier required")
        if not 12 <= len(password) <= 256:
            raise ValueError("Use a password of 12–256 characters")
        return email

    def register(self, email, password):
        email = self.validate(email, password)
        salt = secrets.token_hex(32)
        identity = str(uuid4())
        with self.db() as db:
            db.execute(
                "INSERT INTO users VALUES (?,?,?,?,?)",
                (
                    identity,
                    email,
                    salt,
                    password_hash(password, salt),
                    datetime.now(UTC).isoformat(),
                ),
            )
        return identity

    def authenticate(self, email, password):
        if not isinstance(email, str) or not isinstance(password, str) or len(password) > 256:
            return None
        email = email.strip().lower()[:254]
        now = int(time.time())
        with self.db() as db:
            db.execute("BEGIN IMMEDIATE")
            attempt = db.execute("SELECT * FROM attempts WHERE email=?", (email,)).fetchone()
            if attempt and attempt["until"] > now and attempt["count"] >= 10:
                raise APIError(429, "RATE_LIMITED", "Wait 5 minutes before trying again")
            row = db.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
            calculated = password_hash(password, row["salt"] if row else "invalid-local-user")
            if not row or not hmac.compare_digest(calculated, row["password"]):
                count = attempt["count"] + 1 if attempt and attempt["until"] > now else 1
                db.execute(
                    "INSERT OR REPLACE INTO attempts VALUES (?,?,?)",
                    (
                        email,
                        count,
                        now + 300,
                    ),
                )
                return None
            db.execute("DELETE FROM attempts WHERE email=?", (email,))
            return row["id"]

    def user(self, identity):
        with self.db() as db:
            row = db.execute("SELECT * FROM users WHERE id=?", (identity,)).fetchone()
        if not row:
            raise APIError(401, "AUTH_REQUIRED", "Local account unavailable")
        return dict(
            id=row["id"],
            email=row["email"],
            aud="authenticated",
            role="authenticated",
            created_at=row["created"],
            email_confirmed_at=row["created"],
            app_metadata={"provider": "email"},
            user_metadata={},
            identities=[],
        )

    def session(self, identity, issuer, refresh=None):
        now = int(time.time())
        new_refresh, sid = secrets.token_urlsafe(48), str(uuid4())
        with self.db() as db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM sessions WHERE expires < ?", (now,))
            if refresh is not None:
                row = db.execute(
                    "SELECT * FROM sessions WHERE refresh_hash=?", (digest(refresh),)
                ).fetchone()
                if not row:
                    raise APIError(401, "AUTH_REQUIRED", "Refresh session expired")
                identity, sid = row["user_id"], row["id"]
                db.execute("DELETE FROM sessions WHERE id=?", (sid,))
            db.execute(
                "INSERT INTO sessions VALUES (?,?,?,?)",
                (
                    sid,
                    identity,
                    digest(new_refresh),
                    now + 30 * 86400,
                ),
            )
        token = jwt.encode(
            dict(
                sub=identity,
                session_id=sid,
                iss=issuer,
                aud="authenticated",
                role="authenticated",
                iat=now,
                exp=now + 3600,
            ),
            self.key,
            algorithm="ES256",
            headers={"kid": self.jwk["kid"]},
        )
        return dict(
            access_token=token,
            refresh_token=new_refresh,
            token_type="bearer",
            expires_in=3600,
            expires_at=now + 3600,
            user=self.user(identity),
        )

    def revoke(self, identity):
        with self.db() as db:
            db.execute("DELETE FROM sessions WHERE user_id=?", (str(identity),))

    def reset_password(self, email, password):
        email = self.validate(email, password)
        salt = secrets.token_hex(32)
        with self.db() as db:
            row = db.execute("SELECT id FROM users WHERE email=?", (email,)).fetchone()
            if not row:
                raise ValueError("Local account not found; no account was changed")
            db.execute(
                "UPDATE users SET salt=?, password=? WHERE email=?",
                (
                    salt,
                    password_hash(password, salt),
                    email,
                ),
            )
            db.execute("DELETE FROM sessions WHERE user_id=?", (row["id"],))
            db.execute("DELETE FROM attempts WHERE email=?", (email,))


class PersistentVerifier(TokenVerifier):
    def __init__(self, settings, store):
        super().__init__(settings)
        self.store = store

        # Pin the owned local issuer's public key, avoiding a self-HTTP dependency.
        # TokenVerifier still performs all signature/claim/algorithm validation.
        class PinnedKey:
            def get_signing_key_from_jwt(self, token):
                if jwt.get_unverified_header(token).get("kid") != store.jwk["kid"]:
                    raise jwt.InvalidTokenError()
                return jwt.PyJWK(store.jwk)

        self.jwks = PinnedKey()

    def verify(self, token):
        identity = super().verify(token)
        claims = jwt.decode(token, options={"verify_signature": False})
        with self.store.db() as db:
            row = db.execute(
                "SELECT 1 FROM sessions WHERE id=? AND user_id=? AND expires>?",
                (claims.get("session_id"), str(identity), int(time.time())),
            ).fetchone()
        if not row:
            raise APIError(401, "AUTH_REQUIRED", "Local session revoked or expired")
        return identity

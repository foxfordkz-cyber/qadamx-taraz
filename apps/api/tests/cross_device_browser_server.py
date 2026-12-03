"""Isolated cross-device QA: real API/JWT/SQL, synthetic local Auth issuer.

Never deploy this module. The inherited fixture refuses shared/nonempty DBs and
removes provider credentials. Signup below creates only an ephemeral identity,
NOT a business or membership. Production /businesses creates those through UI.
Immediate test confirmation is NOT evidence of Supabase/email delivery.
"""

import json
import os
import sys
import time
from uuid import UUID, uuid4

import core_audit_browser_server as previous
import jwt
import research_browser_server as fixture
import uvicorn
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import Request
from fastapi.responses import JSONResponse
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session
from starlette.middleware.cors import CORSMiddleware

from app.models import Business, Customer, Membership, Operation

PASSWORD = "synthetic-local-only"


def snapshot(business_id):
    """Independent SQL check of a dynamic business, no credentials/contacts."""
    business_id = UUID(str(business_id))
    engine = create_engine(fixture.database())
    try:
        with Session(engine) as db:
            business = db.get(Business, business_id)
            operations = db.scalars(
                select(Operation)
                .where(Operation.business_id == business_id)
                .order_by(Operation.created_at, Operation.id)
            ).all()
            sales = sum(row.sales_delta_minor for row in operations)
            receipts = sum(row.receipts_delta_minor for row in operations)
            result = dict(
                source="synthetic isolated PostgreSQL, independently queried",
                business_exists=business is not None,
                members=[
                    dict(user_id=str(row.user_id), role=row.role)
                    for row in db.scalars(
                        select(Membership).where(Membership.business_id == business_id)
                    )
                ],
                customers=db.scalar(
                    select(func.count())
                    .select_from(Customer)
                    .where(Customer.business_id == business_id)
                ),
                operations=[dict(id=str(row.id), kind=row.kind) for row in operations],
                sales=sales,
                receipts=receipts,
                debt=sales - receipts,
            )
            print(json.dumps(result))
    finally:
        engine.dispose()


def allow_local_sdk_headers(app):
    # This loopback-only issuer serves Supabase SDK requests as well as the API.
    # Browser preflight must allow the SDK headers; request routing in E2E can
    # otherwise conceal a failure that normal browser sessions encounter.
    for middleware in app.user_middleware:
        if middleware.cls is CORSMiddleware:
            middleware.kwargs["allow_headers"] = [
                *middleware.kwargs.get("allow_headers", []),
                "apikey",
                "x-client-info",
                "x-supabase-api-version",
            ]


def candidate(api, web):
    app = previous.candidate(api, web)
    allow_local_sdk_headers(app)
    key = ec.generate_private_key(ec.SECP256R1())
    jwk = json.loads(jwt.algorithms.ECAlgorithm.to_jwk(key.public_key()))
    jwk.update(kid="cross-device-local-only", alg="ES256", use="sig")
    users = {}
    refreshes = {}

    def user(identity, email):
        return dict(
            id=str(identity),
            aud="authenticated",
            role="authenticated",
            email=email,
            app_metadata={},
            user_metadata={},
            created_at="2026-01-01T00:00:00Z",
            email_confirmed_at="2026-01-01T00:00:00Z",
            identities=[dict(id=str(identity), provider="email", identity_data={"email": email})],
        )

    for account, identity in fixture.OWNERS.items():
        users[f"{account}@research.example.test"] = user(
            identity, f"{account}@research.example.test"
        )

    def session(account):
        now = int(time.time())
        token = jwt.encode(
            dict(
                sub=account["id"],
                iss=fixture.ISSUER,
                aud="authenticated",
                role="authenticated",
                iat=now,
                exp=now + 3600,
            ),
            key,
            algorithm="ES256",
            headers={"kid": jwk["kid"]},
        )
        refresh = str(uuid4())
        refreshes[refresh] = account["email"]
        return dict(
            access_token=token,
            token_type="bearer",
            expires_in=3600,
            expires_at=now + 3600,
            refresh_token=refresh,
            user=account,
        )

    # Replace ONLY the inherited test issuer's routes. All production API routes
    # and the production signature/issuer/audience/membership checks are intact.
    replaced = {"/__qa/jwks", "/auth/v1/token", "/auth/v1/user", "/auth/v1/logout"}
    app.router.routes = [r for r in app.router.routes if getattr(r, "path", None) not in replaced]
    app.state.verifier.jwks = jwt.PyJWKClient(f"http://127.0.0.1:{api}/__qa/jwks", timeout=5)

    @app.get("/__qa/jwks")
    def jwks():
        return {"keys": [jwk]}

    @app.post("/auth/v1/signup")
    async def signup(request: Request):
        body = await request.json()
        email = body.get("email", "")
        if not email.endswith("@research.example.test") or body.get("password") != PASSWORD:
            return JSONResponse(
                {"msg": "Synthetic QA identities only", "code": "validation_failed"}, 400
            )
        if email in users:
            return JSONResponse({"msg": "Already registered", "code": "user_already_exists"}, 422)
        users[email] = user(uuid4(), email)
        return session(users[email])

    @app.post("/auth/v1/token")
    async def login(request: Request):
        body = await request.json()
        if request.query_params.get("grant_type") == "refresh_token":
            email = refreshes.pop(body.get("refresh_token", ""), None)
        else:
            email = body.get("email") if body.get("password") == PASSWORD else None
        if email not in users:
            return JSONResponse(
                {"error": "invalid_grant", "error_description": "Local QA accounts only"}, 400
            )
        return session(users[email])

    @app.get("/auth/v1/user")
    def current(request: Request):
        subject = app.state.verifier.verify(
            request.headers.get("authorization", "").removeprefix("Bearer ")
        )
        return next(account for account in users.values() if account["id"] == str(subject))

    @app.post("/auth/v1/logout", status_code=204)
    def logout():
        return None

    return app


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--verify":
        snapshot(sys.argv[2])
    else:
        api = int(os.environ.get("QA_STAGING_API_PORT", "8334"))
        web = int(os.environ.get("QA_STAGING_WEB_PORT", "4314"))
        uvicorn.run(candidate(api, web), host="127.0.0.1", port=api, access_log=False)

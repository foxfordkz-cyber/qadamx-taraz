from cross_device_browser_server import allow_local_sdk_headers
from fastapi import FastAPI
from fastapi.testclient import TestClient
from starlette.middleware.cors import CORSMiddleware


def test_browser_sdk_preflight_keeps_exact_origin_and_header_boundaries():
    app = FastAPI()
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://127.0.0.1:4316"],
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )
    allow_local_sdk_headers(app)
    client = TestClient(app)
    headers = {
        "Origin": "http://127.0.0.1:4316",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": (
            "apikey,authorization,content-type,x-client-info,x-supabase-api-version"
        ),
    }
    response = client.options("/auth/v1/token?grant_type=password", headers=headers)
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == headers["Origin"]
    assert (
        client.options(
            "/auth/v1/token", headers={**headers, "Origin": "https://untrusted.example"}
        ).status_code
        == 400
    )
    assert (
        client.options(
            "/auth/v1/token", headers={**headers, "Access-Control-Request-Headers": "x-unapproved"}
        ).status_code
        == 400
    )

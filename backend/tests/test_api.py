from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.services.rate_limit import reset_rate_limits

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def setup_db():
    reset_rate_limits()
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    reset_rate_limits()


@pytest.fixture
def client():
    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def _register(client: TestClient, email: str, password: str = "password123") -> str:
    res = client.post("/api/auth/register", json={"email": email, "password": password})
    assert res.status_code == 201
    return res.json()["access_token"]


def _create_client(client: TestClient, token: str, name: str = "C") -> int:
    res = client.post(
        "/api/clients",
        headers={"Authorization": f"Bearer {token}"},
        json={"name": name},
    )
    assert res.status_code == 201
    return res.json()["id"]


def test_auth_and_tenant_isolation(client: TestClient):
    token_a = _register(client, "a@test.com")
    token_b = _register(client, "b@test.com")

    client_id = _create_client(client, token_a, "Client A")

    blocked = client.post(
        "/api/invoices",
        headers={"Authorization": f"Bearer {token_b}"},
        json={
            "client_id": client_id,
            "line_items": [{"description": "Hack", "quantity": 1, "unit_price": 1}],
        },
    )
    assert blocked.status_code == 404


def test_unlimited_quotes(client: TestClient):
    token = _register(client, "limit@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    client_id = _create_client(client, token)

    for i in range(6):
        res = client.post(
            "/api/invoices",
            headers=headers,
            json={
                "client_id": client_id,
                "document_type": "quote",
                "line_items": [{"description": f"Q{i}", "quantity": 1, "unit_price": 1}],
            },
        )
        assert res.status_code == 201


def test_create_with_null_due_date(client: TestClient):
    token = _register(client, "null-due@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    client_id = _create_client(client, token)

    res = client.post(
        "/api/invoices",
        headers=headers,
        json={
            "client_id": client_id,
            "issue_date": "2026-04-01",
            "due_date": None,
            "line_items": [{"description": "Work", "quantity": 1, "unit_price": 25}],
        },
    )
    assert res.status_code == 201
    assert res.json()["due_date"] is None


def test_cookie_auth(client: TestClient):
    client.post(
        "/api/auth/register",
        json={"email": "cookie@test.com", "password": "password123"},
    )
    me = client.get("/api/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "cookie@test.com"


def test_logout_clears_cookie(client: TestClient):
    client.post(
        "/api/auth/register",
        json={"email": "logout@test.com", "password": "password123"},
    )
    assert client.get("/api/auth/me").status_code == 200
    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401


def test_logout_revokes_bearer_token(client: TestClient):
    res = client.post(
        "/api/auth/register",
        json={"email": "revoke@test.com", "password": "password123"},
    )
    token = res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/auth/me", headers=headers).status_code == 200
    client.post("/api/auth/logout")
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_default_due_date(client: TestClient):
    token = _register(client, "due@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    client_id = _create_client(client, token)

    res = client.post(
        "/api/invoices",
        headers=headers,
        json={
            "client_id": client_id,
            "issue_date": "2026-01-15",
            "line_items": [{"description": "Work", "quantity": 1, "unit_price": 50}],
        },
    )
    assert res.status_code == 201
    assert res.json()["due_date"] == "2026-02-14"


def test_delete_invoice(client: TestClient):
    token = _register(client, "delete@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    client_id = _create_client(client, token)

    invoice_id = client.post(
        "/api/invoices",
        headers=headers,
        json={
            "client_id": client_id,
            "line_items": [{"description": "Work", "quantity": 1, "unit_price": 100}],
        },
    ).json()["id"]

    deleted = client.delete(f"/api/invoices/{invoice_id}", headers=headers)
    assert deleted.status_code == 204

    missing = client.get(f"/api/invoices/{invoice_id}", headers=headers)
    assert missing.status_code == 404


def test_clear_due_date_on_update(client: TestClient):
    token = _register(client, "clear-due@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    client_id = _create_client(client, token)

    invoice_id = client.post(
        "/api/invoices",
        headers=headers,
        json={
            "client_id": client_id,
            "issue_date": "2026-03-01",
            "due_date": "2026-03-15",
            "line_items": [{"description": "Work", "quantity": 1, "unit_price": 50}],
        },
    ).json()["id"]

    updated = client.put(
        f"/api/invoices/{invoice_id}",
        headers=headers,
        json={"due_date": None},
    )
    assert updated.status_code == 200
    assert updated.json()["due_date"] is None


def test_tax_rate_defaults_to_profile(client: TestClient):
    token = _register(client, "tax@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    client_id = _create_client(client, token)

    client.put(
        "/api/profile",
        headers=headers,
        json={"tax_rate": 10},
    )

    invoice_id = client.post(
        "/api/invoices",
        headers=headers,
        json={
            "client_id": client_id,
            "tax_rate": None,
            "line_items": [{"description": "Work", "quantity": 1, "unit_price": 100}],
        },
    ).json()["id"]

    fetched = client.get(f"/api/invoices/{invoice_id}", headers=headers).json()
    assert fetched["tax_rate"] is None
    assert fetched["tax_amount"] == 10.0


def test_negative_quantity_rejected(client: TestClient):
    token = _register(client, "neg@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    client_id = _create_client(client, token)

    res = client.post(
        "/api/invoices",
        headers=headers,
        json={
            "client_id": client_id,
            "line_items": [{"description": "Work", "quantity": -1, "unit_price": 100}],
        },
    )
    assert res.status_code == 422


def test_production_rejects_weak_jwt(monkeypatch):
    from app import config

    monkeypatch.setattr(config.settings, "production", True)
    monkeypatch.setattr(config.settings, "jwt_secret", "change-me-in-production")
    with pytest.raises(RuntimeError):
        config.validate_production_settings()


def test_due_date_before_issue_rejected(client: TestClient):
    token = _register(client, "bad-due@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    client_id = _create_client(client, token)

    res = client.post(
        "/api/invoices",
        headers=headers,
        json={
            "client_id": client_id,
            "issue_date": "2026-06-01",
            "due_date": "2026-05-01",
            "line_items": [{"description": "Work", "quantity": 1, "unit_price": 50}],
        },
    )
    assert res.status_code == 400
    assert "due date" in res.json()["detail"].lower()


def test_duplicate_invoice(client: TestClient):
    token = _register(client, "dup@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    client_id = _create_client(client, token)

    source_id = client.post(
        "/api/invoices",
        headers=headers,
        json={
            "client_id": client_id,
            "notes": "Original",
            "line_items": [{"description": "Design", "quantity": 2, "unit_price": 75}],
        },
    ).json()["id"]

    dup = client.post(f"/api/invoices/{source_id}/duplicate", headers=headers)
    assert dup.status_code == 201
    body = dup.json()
    assert body["id"] != source_id
    assert body["notes"] == "Original"
    assert body["number"] != client.get(f"/api/invoices/{source_id}", headers=headers).json()["number"]
    assert len(body["line_items"]) == 1
    assert body["line_items"][0]["description"] == "Design"


@patch("app.services.password_reset.send_email")
def test_forgot_password_smtp_failure_rolls_back_token(mock_send, client: TestClient):
    _register(client, "rollback@test.com")
    mock_send.side_effect = RuntimeError("SMTP down")

    res = client.post("/api/auth/forgot-password", json={"email": "rollback@test.com"})
    assert res.status_code == 503

    with patch("app.services.password_reset.send_email") as mock_retry:
        mock_retry.return_value = None
        retry = client.post("/api/auth/forgot-password", json={"email": "rollback@test.com"})
        assert retry.status_code == 200
        body = mock_retry.call_args.kwargs.get("body") or mock_retry.call_args[0][2]
        token = body.split("token=")[1].split("\n")[0]
        ok = client.post(
            "/api/auth/reset-password",
            json={"token": token, "password": "newpassword1"},
        )
        assert ok.status_code == 200


@patch("app.services.password_reset.send_email")
def test_forgot_and_reset_password(mock_send, client: TestClient):
    _register(client, "reset@test.com", "oldpassword1")

    forgot = client.post("/api/auth/forgot-password", json={"email": "reset@test.com"})
    assert forgot.status_code == 200
    mock_send.assert_called_once()
    body = mock_send.call_args.kwargs.get("body") or mock_send.call_args[0][2]
    token = body.split("token=")[1].split("\n")[0]

    bad = client.post(
        "/api/auth/reset-password",
        json={"token": "invalid", "password": "newpassword1"},
    )
    assert bad.status_code == 400

    ok = client.post(
        "/api/auth/reset-password",
        json={"token": token, "password": "newpassword1"},
    )
    assert ok.status_code == 200

    old_login = client.post(
        "/api/auth/login",
        json={"email": "reset@test.com", "password": "oldpassword1"},
    )
    assert old_login.status_code == 401

    new_login = client.post(
        "/api/auth/login",
        json={"email": "reset@test.com", "password": "newpassword1"},
    )
    assert new_login.status_code == 200


def test_forgot_password_without_smtp_returns_503(client: TestClient):
    _register(client, "nosmtp@test.com")
    res = client.post("/api/auth/forgot-password", json={"email": "nosmtp@test.com"})
    assert res.status_code == 503


@patch("app.routers.invoices.send_email")
def test_send_invoice_marks_draft_sent(mock_send, client: TestClient):
    token = _register(client, "send@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    client_id = _create_client(client, token)
    client.put(
        f"/api/clients/{client_id}",
        headers=headers,
        json={"name": "Client", "email": "client@example.com"},
    )

    invoice_id = client.post(
        "/api/invoices",
        headers=headers,
        json={
            "client_id": client_id,
            "line_items": [{"description": "Work", "quantity": 1, "unit_price": 100}],
        },
    ).json()["id"]

    sent = client.post(f"/api/invoices/{invoice_id}/send", headers=headers, json={})
    assert sent.status_code == 200
    mock_send.assert_called_once()

    fetched = client.get(f"/api/invoices/{invoice_id}", headers=headers).json()
    assert fetched["status"] == "sent"


def test_pdf_endpoint(client: TestClient):
    token = _register(client, "pdf@test.com")
    headers = {"Authorization": f"Bearer {token}"}
    client_id = _create_client(client, token)
    invoice_id = client.post(
        "/api/invoices",
        headers=headers,
        json={
            "client_id": client_id,
            "line_items": [{"description": "Work", "quantity": 1, "unit_price": 100}],
        },
    ).json()["id"]

    pdf = client.get(f"/api/invoices/{invoice_id}/pdf", headers=headers)
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content[:4] == b"%PDF"
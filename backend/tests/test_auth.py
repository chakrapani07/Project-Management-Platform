# backend\tests\test_auth.py
from tests.conftest import PASSWORD


def test_register_login_and_me(client, make_user):
    headers, user_id = make_user("alice@example.com", "Alice")
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 200
    assert response.json()["data"]["id"] == user_id
    assert response.json()["data"]["email"] == "alice@example.com"


def test_duplicate_email_is_rejected(client, make_user):
    make_user("alice@example.com")
    response = client.post(
        "/api/auth/register",
        json={"name": "Alice Again", "email": "ALICE@example.com", "password": PASSWORD},
    )
    assert response.status_code == 409
    assert response.json()["code"] == "EMAIL_ALREADY_REGISTERED"


def test_weak_password_is_rejected(client):
    response = client.post(
        "/api/auth/register",
        json={"name": "Alice", "email": "alice@example.com", "password": "onlyletters"},
    )
    assert response.status_code == 422
    assert response.json()["code"] == "VALIDATION_ERROR"


def test_wrong_password_is_rejected(client, make_user):
    make_user("alice@example.com")
    response = client.post(
        "/api/auth/login", json={"email": "alice@example.com", "password": "Wrong12345"}
    )
    assert response.status_code == 401
    assert response.json()["code"] == "INVALID_CREDENTIALS"


def test_protected_route_requires_token(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_logout_revokes_token(client, make_user):
    headers, _ = make_user("alice@example.com")
    assert client.post("/api/auth/logout", headers=headers).status_code == 200
    response = client.get("/api/auth/me", headers=headers)
    assert response.status_code == 401
    assert response.json()["code"] == "TOKEN_REVOKED"
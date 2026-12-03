# backend\tests\conftest.py
import os

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-0123456789"
os.environ["ENVIRONMENT"] = "testing"
os.environ["BCRYPT_ROUNDS"] = "4"

import pytest
from fastapi.testclient import TestClient

from app.database.base import Base
from app.database.connection import engine
from app.main import app as fastapi_app

PASSWORD = "Passw0rd123"


@pytest.fixture(autouse=True)
def reset_database():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield


@pytest.fixture
def client():
    with TestClient(fastapi_app) as test_client:
        yield test_client


@pytest.fixture
def make_user(client):
    def _make(email: str, name: str = "Test User", password: str = PASSWORD):
        created = client.post(
            "/api/auth/register", json={"name": name, "email": email, "password": password}
        )
        assert created.status_code == 201, created.text
        login = client.post("/api/auth/login", json={"email": email, "password": password})
        assert login.status_code == 200, login.text
        token = login.json()["data"]["access_token"]
        return {"Authorization": f"Bearer {token}"}, created.json()["data"]["id"]

    return _make
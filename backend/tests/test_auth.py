import pytest
from rest_framework.test import APIClient

from .conftest import PASSWORD

LOGIN = "/api/auth/login/"


@pytest.fixture
def browser():
    """A client that behaves like a browser: real cookies and CSRF checks."""
    return APIClient(enforce_csrf_checks=True, raise_request_exception=False)


def csrf(client):
    return {"HTTP_X_CSRFTOKEN": client.get("/api/auth/csrf/").data["csrfToken"]}


def login(client, email="sara@example.com", password=PASSWORD):
    return client.post(LOGIN, {"email": email, "password": password}, format="json", **csrf(client))


def test_login_sets_http_only_cookies(browser, user):
    response = login(browser)
    assert response.status_code == 200
    assert response.cookies["access_token"]["httponly"]
    assert response.cookies["refresh_token"]["httponly"]
    assert browser.get("/api/auth/me/").data["email"] == user.email


def test_login_requires_csrf_token(browser, user):
    response = browser.post(LOGIN, {"email": user.email, "password": PASSWORD}, format="json")
    assert response.status_code == 403


def test_writes_require_csrf_token(browser, user):
    login(browser)
    assert browser.post("/api/workouts/", {"name": "Legs"}, format="json").status_code == 403
    response = browser.post("/api/workouts/", {"name": "Legs"}, format="json", **csrf(browser))
    assert response.status_code == 201


def test_bad_access_cookie_does_not_block_login(browser, user):
    browser.cookies["access_token"] = "not-a-token"
    assert login(browser).status_code == 200


def test_email_is_case_insensitive(browser, user):
    assert login(browser, email="Sara@Example.com").status_code == 200
    response = browser.post(
        "/api/auth/register/",
        {"email": "SARA@example.com", "username": "x", "password": PASSWORD, "password_confirm": PASSWORD},
        format="json",
        **csrf(browser),
    )
    assert response.status_code == 400
    assert "email" in response.data


def test_refresh_rotates_the_token(browser, user):
    login(browser)
    old = browser.cookies["refresh_token"].value
    assert browser.post("/api/auth/refresh/", **csrf(browser)).status_code == 200
    browser.cookies["refresh_token"] = old
    assert browser.post("/api/auth/refresh/", **csrf(browser)).status_code == 401


@pytest.mark.parametrize("change", ["delete", "deactivate"])
def test_refresh_rejects_removed_users(browser, user, change):
    login(browser)
    if change == "delete":
        user.delete()
    else:
        user.is_active = False
        user.save()
    assert browser.post("/api/auth/refresh/", **csrf(browser)).status_code == 401


def test_logout_works_after_access_token_expires(browser, user):
    login(browser)
    del browser.cookies["access_token"]
    response = browser.post("/api/auth/logout/", **csrf(browser))
    assert response.status_code == 200
    assert response.cookies["refresh_token"].value == ""


def test_login_is_rate_limited(browser, user):
    statuses = [login(browser, password="wrong").status_code for _ in range(11)]
    assert statuses[:10] == [401] * 10
    assert statuses[10] == 429

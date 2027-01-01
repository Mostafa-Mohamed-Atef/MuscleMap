"""Test settings: SQLite by default, PostgreSQL when DB_HOST is set (as in CI)."""

import os

from .base import *  # noqa: F401, F403

SECRET_KEY = "test-only-secret-key-that-is-long-enough-for-hs256"
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

if not os.environ.get("DB_HOST"):
    DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}}

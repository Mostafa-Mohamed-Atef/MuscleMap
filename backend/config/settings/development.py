"""
Development settings — extends base.
"""

from .base import *  # noqa: F401, F403

DEBUG = True

# ─── Django Debug Toolbar ────────────────────────────────────
INSTALLED_APPS += ["debug_toolbar"]  # noqa: F405
MIDDLEWARE.insert(0, "debug_toolbar.middleware.DebugToolbarMiddleware")  # noqa: F405
INTERNAL_IPS = ["127.0.0.1"]

# ─── Cookies — insecure for local dev ────────────────────────
SIMPLE_JWT["AUTH_COOKIE_SECURE"] = False  # noqa: F405

# ─── Email — console backend for dev ─────────────────────────
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"

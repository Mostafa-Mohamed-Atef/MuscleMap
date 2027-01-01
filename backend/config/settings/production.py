"""
Production settings — extends base.
"""

from decouple import config

from .base import *  # noqa: F401, F403

DEBUG = False

# No default on purpose: the server must not start with a known key.
SECRET_KEY = config("SECRET_KEY")

# Turn off only to run over plain HTTP on your own computer.
HTTPS_ONLY = config("HTTPS_ONLY", default=True, cast=bool)

SIMPLE_JWT["AUTH_COOKIE_SECURE"] = HTTPS_ONLY  # noqa: F405
SESSION_COOKIE_SECURE = HTTPS_ONLY
CSRF_COOKIE_SECURE = HTTPS_ONLY
SECURE_SSL_REDIRECT = HTTPS_ONLY
if HTTPS_ONLY:
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    # Set by the reverse proxy, which must not pass on a client's own value
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

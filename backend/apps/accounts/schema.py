from django.conf import settings
from drf_spectacular.extensions import OpenApiAuthenticationExtension


class JWTCookieScheme(OpenApiAuthenticationExtension):
    """Describes the cookie login in the API documentation."""

    target_class = "apps.accounts.authentication.JWTCookieAuthentication"
    name = "cookieAuth"

    def get_security_definition(self, auto_schema):
        return {"type": "apiKey", "in": "cookie", "name": settings.SIMPLE_JWT["AUTH_COOKIE"]}

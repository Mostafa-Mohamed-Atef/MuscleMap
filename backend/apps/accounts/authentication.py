from django.conf import settings
from rest_framework.authentication import SessionAuthentication
from rest_framework_simplejwt.authentication import JWTAuthentication


def enforce_csrf(request):
    """Raise PermissionDenied unless the request carries a valid CSRF token."""
    SessionAuthentication().enforce_csrf(request)


class JWTCookieAuthentication(JWTAuthentication):
    """
    Read the access token from an HttpOnly cookie instead of a header.

    Browsers attach cookies to requests from any site, so cookie logins need
    a CSRF check. Safe methods such as GET are exempt.
    """

    def authenticate(self, request):
        raw_token = request.COOKIES.get(settings.SIMPLE_JWT["AUTH_COOKIE"])
        if raw_token is None:
            return None

        validated_token = self.get_validated_token(raw_token)
        user = self.get_user(validated_token)
        enforce_csrf(request)
        return user, validated_token

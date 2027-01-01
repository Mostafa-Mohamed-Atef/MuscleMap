from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.middleware.csrf import get_token
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import generics, serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from .authentication import enforce_csrf
from .serializers import LoginSerializer, RegisterSerializer, UserSerializer

User = get_user_model()

# Response shapes for the API docs
MESSAGE = inline_serializer("Message", {"message": serializers.CharField()})
SIGNED_IN = inline_serializer(
    "SignedIn", {"message": serializers.CharField(), "user": UserSerializer()}
)
CSRF_TOKEN = inline_serializer("CSRFToken", {"csrfToken": serializers.CharField()})


def _set_auth_cookies(response, access_token, refresh_token):
    """Helper to set JWT tokens as HttpOnly cookies on the response."""
    jwt_settings = settings.SIMPLE_JWT
    response.set_cookie(
        key=jwt_settings["AUTH_COOKIE"],
        value=str(access_token),
        httponly=jwt_settings["AUTH_COOKIE_HTTP_ONLY"],
        secure=jwt_settings["AUTH_COOKIE_SECURE"],
        samesite=jwt_settings["AUTH_COOKIE_SAMESITE"],
        path=jwt_settings["AUTH_COOKIE_PATH"],
        max_age=int(jwt_settings["ACCESS_TOKEN_LIFETIME"].total_seconds()),
    )
    response.set_cookie(
        key=jwt_settings["REFRESH_COOKIE"],
        value=str(refresh_token),
        httponly=jwt_settings["AUTH_COOKIE_HTTP_ONLY"],
        secure=jwt_settings["AUTH_COOKIE_SECURE"],
        samesite="Strict",
        path="/api/auth/",
        max_age=int(jwt_settings["REFRESH_TOKEN_LIFETIME"].total_seconds()),
    )
    return response


def _clear_auth_cookies(response):
    """Helper to delete JWT cookies from the response."""
    jwt_settings = settings.SIMPLE_JWT
    response.delete_cookie(
        jwt_settings["AUTH_COOKIE"],
        path=jwt_settings["AUTH_COOKIE_PATH"],
    )
    response.delete_cookie(
        jwt_settings["REFRESH_COOKIE"],
        path="/api/auth/",
    )
    return response


class PublicAuthMixin:
    """
    For endpoints used while signed out. They ignore the access cookie, so an
    outdated one cannot block signing in, but they still check the CSRF token.
    """

    authentication_classes = []
    permission_classes = [AllowAny]

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        enforce_csrf(request)


class RegisterView(PublicAuthMixin, generics.CreateAPIView):
    """POST /api/auth/register/ — Create a new user account."""

    serializer_class = RegisterSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"

    @extend_schema(responses={201: SIGNED_IN})
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        refresh = RefreshToken.for_user(user)
        response = Response(
            {
                "message": "Registration successful.",
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )
        return _set_auth_cookies(response, refresh.access_token, refresh)


class LoginView(PublicAuthMixin, APIView):
    """POST /api/auth/login/ — Authenticate and set token cookies."""

    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    @extend_schema(request=LoginSerializer, responses=SIGNED_IN)
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"]
        match = User.objects.filter(email__iexact=email).first()
        user = authenticate(
            request,
            email=match.email if match else email,
            password=serializer.validated_data["password"],
        )

        if user is None:
            return Response(
                {"detail": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        refresh = RefreshToken.for_user(user)
        response = Response(
            {
                "message": "Login successful.",
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
        return _set_auth_cookies(response, refresh.access_token, refresh)


class LogoutView(PublicAuthMixin, APIView):
    """POST /api/auth/logout/ — Clear cookies and blacklist refresh token."""

    @extend_schema(request=None, responses=MESSAGE)
    def post(self, request):
        refresh_cookie = request.COOKIES.get(
            settings.SIMPLE_JWT["REFRESH_COOKIE"]
        )

        if refresh_cookie:
            try:
                token = RefreshToken(refresh_cookie)
                token.blacklist()
            except TokenError:
                pass  # Token already expired or blacklisted

        response = Response(
            {"message": "Logout successful."},
            status=status.HTTP_200_OK,
        )
        return _clear_auth_cookies(response)


class RefreshView(PublicAuthMixin, APIView):
    """POST /api/auth/refresh/ — Rotate refresh token and issue new access token."""

    @extend_schema(request=None, responses=MESSAGE)
    def post(self, request):
        refresh_cookie = request.COOKIES.get(
            settings.SIMPLE_JWT["REFRESH_COOKIE"]
        )

        if not refresh_cookie:
            return Response(
                {"detail": "No refresh token found."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            old_refresh = RefreshToken(refresh_cookie)
            # Blacklist old token (rotation is enabled)
            old_refresh.blacklist()
            # Issue new tokens for the same user
            user = User.objects.get(id=old_refresh["user_id"], is_active=True)
            new_refresh = RefreshToken.for_user(user)
            response = Response(
                {"message": "Token refreshed."},
                status=status.HTTP_200_OK,
            )
            return _set_auth_cookies(response, new_refresh.access_token, new_refresh)
        except (TokenError, User.DoesNotExist):
            response = Response(
                {"detail": "Invalid or expired refresh token."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
            return _clear_auth_cookies(response)


class CSRFView(APIView):
    """GET /api/auth/csrf/ — Return a CSRF token for the frontend."""

    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(responses=CSRF_TOKEN)
    def get(self, request):
        csrf_token = get_token(request)
        return Response({"csrfToken": csrf_token})


class ProfileView(generics.RetrieveUpdateAPIView):
    """
    GET  /api/auth/me/ — Retrieve current user profile.
    PATCH /api/auth/me/ — Update current user profile.
    """

    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

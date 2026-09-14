from rest_framework import generics, filters, status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend
from django.utils.decorators import method_decorator
from django.views.decorators.cache import cache_page

from common.permissions import IsOwner
from .models import MuscleGroup, Muscle, Exercise
from .serializers import (
    MuscleGroupSerializer,
    MuscleSerializer,
    MuscleMapSerializer,
    ExerciseSerializer,
    ExerciseCreateSerializer,
)


class MuscleGroupListView(generics.ListAPIView):
    """GET /api/muscles/groups/ — List all muscle groups."""

    queryset = MuscleGroup.objects.prefetch_related("muscles").all()
    serializer_class = MuscleGroupSerializer
    permission_classes = [AllowAny]
    pagination_class = None  # Small dataset, no pagination needed


class MuscleGroupDetailView(generics.RetrieveAPIView):
    """GET /api/muscles/groups/{slug}/ — Muscle group detail with its muscles."""

    queryset = MuscleGroup.objects.prefetch_related("muscles").all()
    serializer_class = MuscleGroupSerializer
    permission_classes = [AllowAny]
    lookup_field = "slug"


class MuscleListView(generics.ListAPIView):
    """GET /api/muscles/ — List all muscles, optionally filtered by body_side."""

    queryset = Muscle.objects.select_related("muscle_group").all()
    serializer_class = MuscleSerializer
    permission_classes = [AllowAny]
    pagination_class = None
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ["body_side", "muscle_group__slug"]


class MuscleDetailView(generics.RetrieveAPIView):
    """GET /api/muscles/{slug}/ — Single muscle detail."""

    queryset = Muscle.objects.select_related("muscle_group").all()
    serializer_class = MuscleSerializer
    permission_classes = [AllowAny]
    lookup_field = "slug"


class MuscleMapView(APIView):
    """
    GET /api/muscles/map/ — Optimized endpoint for the body map component.
    Returns all muscles with svg_id mappings in a single request.
    Cached for 24 hours since muscle data rarely changes.
    """

    permission_classes = [AllowAny]

    @method_decorator(cache_page(60 * 60 * 24))  # 24h cache
    def get(self, request):
        muscles = Muscle.objects.select_related("muscle_group").all()
        serializer = MuscleMapSerializer(muscles, many=True)
        return Response(serializer.data)


class ExerciseListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/exercises/ — List user's exercises (searchable).
    POST /api/exercises/ — Create a new exercise.
    """

    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter, DjangoFilterBackend]
    search_fields = ["name", "description"]
    ordering_fields = ["name", "created_at"]
    ordering = ["name"]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ExerciseCreateSerializer
        return ExerciseSerializer

    def get_queryset(self):
        return (
            Exercise.objects
            .filter(user=self.request.user)
            .prefetch_related("muscle_targets__muscle")
        )


class ExerciseDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/exercises/{slug}/ — Exercise detail with muscle targets.
    PATCH  /api/exercises/{slug}/ — Update own exercise.
    DELETE /api/exercises/{slug}/ — Delete own exercise.
    """

    permission_classes = [IsAuthenticated, IsOwner]
    lookup_field = "slug"

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return ExerciseCreateSerializer
        return ExerciseSerializer

    def get_queryset(self):
        return (
            Exercise.objects
            .filter(user=self.request.user)
            .prefetch_related("muscle_targets__muscle")
        )


class MuscleExercisesView(generics.ListAPIView):
    """
    GET /api/muscles/{slug}/exercises/ — List exercises targeting a specific muscle.
    """

    serializer_class = ExerciseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        muscle_slug = self.kwargs["slug"]
        return (
            Exercise.objects
            .filter(
                user=self.request.user,
                muscle_targets__muscle__slug=muscle_slug,
            )
            .prefetch_related("muscle_targets__muscle")
            .distinct()
        )

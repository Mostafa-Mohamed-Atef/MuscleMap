from django.db import transaction
from django.db.models import Q
from django_filters.rest_framework import BooleanFilter, CharFilter, DjangoFilterBackend, FilterSet
from rest_framework import generics
from rest_framework.permissions import SAFE_METHODS, AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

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
    """

    permission_classes = [AllowAny]

    def get(self, request):
        muscles = Muscle.objects.select_related("muscle_group").all()
        serializer = MuscleMapSerializer(muscles, many=True)
        return Response(serializer.data)


class ExerciseFilter(FilterSet):
    muscle = CharFilter(field_name="muscle_targets__muscle__slug")
    mine = BooleanFilter(field_name="user", lookup_expr="isnull", exclude=True)

    class Meta:
        model = Exercise
        fields = ["muscle", "mine"]


class ExerciseListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/exercises/ — Library and own exercises.
                           Filters: ?search=, ?muscle=<slug>, ?mine=true
    POST /api/exercises/ — Create a new exercise.
    """

    permission_classes = [IsAuthenticated]
    filterset_class = ExerciseFilter
    search_fields = ["name", "description"]
    ordering_fields = ["name", "created_at"]
    ordering = ["name"]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ExerciseCreateSerializer
        return ExerciseSerializer

    def get_queryset(self):
        return Exercise.objects.visible_to(self.request.user).prefetch_related(
            "muscle_targets__muscle"
        )


class ExerciseDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/exercises/{id}/ — Exercise detail with muscle targets.
    PATCH  /api/exercises/{id}/ — Update own exercise.
    DELETE /api/exercises/{id}/ — Delete own exercise, or archive it if it
                                  was used in a session.
    """

    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method in ("PATCH", "PUT"):
            return ExerciseCreateSerializer
        return ExerciseSerializer

    def get_queryset(self):
        user = self.request.user
        if self.request.method in SAFE_METHODS:
            # Archived exercises stay readable, because past sessions link to them
            exercises = Exercise.objects.filter(Q(user=None) | Q(user=user))
        else:
            exercises = Exercise.objects.filter(user=user, is_archived=False)
        return exercises.prefetch_related("muscle_targets__muscle")

    @transaction.atomic
    def perform_destroy(self, instance):
        instance.workoutexercise_set.all().delete()
        if instance.sessionexercise_set.exists():
            instance.is_archived = True
            instance.save(update_fields=["is_archived"])
        else:
            instance.delete()

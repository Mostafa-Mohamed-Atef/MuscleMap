from django.db import transaction
from django.db.models import Count, F, Max
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from common.permissions import IsOwner

from .models import (
    ExerciseSet,
    SessionExercise,
    Workout,
    WorkoutExercise,
    WorkoutSession,
)
from .serializers import (
    ExerciseSetSerializer,
    ReorderSerializer,
    StartSessionSerializer,
    WorkoutExerciseSerializer,
    WorkoutListSerializer,
    WorkoutSerializer,
    WorkoutSessionListSerializer,
    WorkoutSessionSerializer,
)

DEFAULT_SETS = 3

# For the API docs: exercise id -> heaviest set of the last session
PREVIOUS_SETS_SCHEMA = {
    "type": "object",
    "additionalProperties": {
        "type": "object",
        "properties": {
            "reps": {"type": "integer"},
            "weight_kg": {"type": "number", "nullable": True},
            "performed_at": {"type": "string", "format": "date"},
        },
    },
}


# ─── Workout Template Views ─────────────────────────────────

class WorkoutListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/workouts/ — List user's workout templates.
    POST /api/workouts/ — Create a new workout template.
    """

    permission_classes = [IsAuthenticated]
    queryset = Workout.objects.none()  # for the API docs; see get_queryset

    def get_serializer_class(self):
        if self.request.method == "POST":
            return WorkoutSerializer
        return WorkoutListSerializer

    def get_queryset(self):
        return (
            Workout.objects
            .filter(user=self.request.user)
            .annotate(
                exercise_count=Count("exercises", distinct=True),
                session_count=Count("sessions", distinct=True),
            )
            .order_by("-updated_at")
        )


class WorkoutDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/workouts/{id}/ — Workout detail with exercises.
    PATCH  /api/workouts/{id}/ — Update workout.
    DELETE /api/workouts/{id}/ — Delete workout.
    """

    serializer_class = WorkoutSerializer
    permission_classes = [IsAuthenticated, IsOwner]

    def get_queryset(self):
        return (
            Workout.objects
            .filter(user=self.request.user)
            .annotate(session_count=Count("sessions"))
            .prefetch_related("exercises__exercise__muscle_targets__muscle")
        )


class WorkoutExerciseCreateView(generics.CreateAPIView):
    """POST /api/workouts/{workout_id}/exercises/ — Add exercise to workout."""

    serializer_class = WorkoutExerciseSerializer
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def perform_create(self, serializer):
        # Lock the workout so two requests cannot pick the same position
        workout = get_object_or_404(
            Workout.objects.select_for_update(),
            pk=self.kwargs["workout_id"],
            user=self.request.user,
        )
        last = workout.exercises.aggregate(last=Max("order"))["last"] or 0
        serializer.save(workout=workout, order=last + 1)


class WorkoutReorderView(APIView):
    """POST /api/workouts/{workout_id}/reorder/ — Set the order of all exercises."""

    permission_classes = [IsAuthenticated]

    @extend_schema(request=ReorderSerializer, responses=ReorderSerializer)
    @transaction.atomic
    def post(self, request, workout_id):
        workout = get_object_or_404(
            Workout.objects.select_for_update(), pk=workout_id, user=request.user
        )
        serializer = ReorderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        wanted = serializer.validated_data["order"]
        slots = {slot.pk: slot for slot in workout.exercises.all()}
        if len(wanted) != len(slots) or set(wanted) != set(slots):
            return Response(
                {"order": ["List every exercise in this workout exactly once."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Positions are unique, so first move every slot out of the way
        start = max((slot.order for slot in slots.values()), default=0) + len(slots) + 1
        for offset in (start, 1):
            for position, pk in enumerate(wanted):
                WorkoutExercise.objects.filter(pk=pk).update(order=offset + position)
        return Response({"order": wanted})


class WorkoutExerciseDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    PATCH  /api/workouts/{workout_id}/exercises/{pk}/ — Update (exercise, notes).
    DELETE /api/workouts/{workout_id}/exercises/{pk}/ — Remove exercise.
    """

    serializer_class = WorkoutExerciseSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return WorkoutExercise.objects.filter(
            workout_id=self.kwargs["workout_id"],
            workout__user=self.request.user,
        )


# ─── Session Views ───────────────────────────────────────────

class StartSessionView(APIView):
    """
    POST /api/workouts/{workout_id}/start-session/
    Create a new workout session from a template, copying all exercises.
    """

    permission_classes = [IsAuthenticated]

    @extend_schema(request=StartSessionSerializer, responses={201: WorkoutSessionSerializer})
    @transaction.atomic
    def post(self, request, workout_id):
        serializer = StartSessionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        workout = get_object_or_404(Workout, pk=workout_id, user=request.user)
        session = WorkoutSession.objects.create(
            user=request.user, workout=workout, **serializer.validated_data
        )

        # Copy exercises from the template, each with a few empty sets
        copies = SessionExercise.objects.bulk_create(
            SessionExercise(
                session=session,
                exercise=slot.exercise,
                workout_exercise=slot,
                order=slot.order,
                notes=slot.notes,
                video_url=slot.video_url or slot.exercise.video_url,
            )
            for slot in workout.exercises.select_related("exercise")
        )
        ExerciseSet.objects.bulk_create(
            ExerciseSet(session_exercise=copy, set_number=number)
            for copy in copies
            for number in range(1, DEFAULT_SETS + 1)
        )

        return Response(
            WorkoutSessionSerializer(session, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class SessionListView(generics.ListAPIView):
    """GET /api/sessions/ — List user's workout sessions."""

    serializer_class = WorkoutSessionListSerializer
    permission_classes = [IsAuthenticated]
    queryset = WorkoutSession.objects.none()  # for the API docs; see get_queryset

    def get_queryset(self):
        return (
            WorkoutSession.objects
            .filter(user=self.request.user)
            .select_related("workout")
            .annotate(exercise_count=Count("exercises"))
            .order_by("-performed_at", "-created_at")
        )


class SessionDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/sessions/{id}/ — Session detail with exercises and sets.
    PATCH  /api/sessions/{id}/ — Update session (notes, completion).
    DELETE /api/sessions/{id}/ — Delete session.
    """

    serializer_class = WorkoutSessionSerializer
    permission_classes = [IsAuthenticated, IsOwner]

    def get_queryset(self):
        return (
            WorkoutSession.objects
            .filter(user=self.request.user)
            .select_related("workout")
            .prefetch_related(
                "exercises__exercise__muscle_targets__muscle",
                "exercises__sets",
            )
        )


class SessionPreviousView(APIView):
    """
    GET /api/sessions/{id}/previous/ — What the user lifted last time.
    Maps each exercise id to the heaviest working set of its latest earlier session.
    """

    permission_classes = [IsAuthenticated]

    @extend_schema(responses={(200, "application/json"): PREVIOUS_SETS_SCHEMA})
    def get(self, request, pk):
        session = get_object_or_404(WorkoutSession, pk=pk, user=request.user)
        sets = (
            ExerciseSet.objects.filter(
                session_exercise__session__user=request.user,
                session_exercise__session__performed_at__lte=session.performed_at,
                session_exercise__session__created_at__lt=session.created_at,
                session_exercise__exercise__in=session.exercises.values("exercise"),
                completed=True,
                is_warmup=False,
                reps__isnull=False,
            )
            .order_by(
                "-session_exercise__session__performed_at",
                "-session_exercise__session__created_at",
                F("weight_kg").desc(nulls_last=True),
                "-reps",
            )
            .values(
                "reps",
                "weight_kg",
                exercise=F("session_exercise__exercise"),
                performed_at=F("session_exercise__session__performed_at"),
            )
        )
        previous = {}
        for row in sets:
            previous.setdefault(str(row.pop("exercise")), row)
        return Response(previous)


class SessionExerciseSetCreateView(generics.CreateAPIView):
    """POST /api/sessions/{session_id}/exercises/{exercise_id}/sets/ — Add a set."""

    serializer_class = ExerciseSetSerializer
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def perform_create(self, serializer):
        session_exercise = get_object_or_404(
            SessionExercise.objects.select_for_update(),
            pk=self.kwargs["exercise_id"],
            session_id=self.kwargs["session_id"],
            session__user=self.request.user,
        )
        # Auto-assign set_number
        max_set = session_exercise.sets.aggregate(
            max_num=Max("set_number")
        )["max_num"] or 0
        serializer.save(session_exercise=session_exercise, set_number=max_set + 1)


class SessionExerciseSetDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    PATCH  /api/sessions/{session_id}/exercises/{exercise_id}/sets/{pk}/ — Update set.
    DELETE /api/sessions/{session_id}/exercises/{exercise_id}/sets/{pk}/ — Delete set.
    """

    serializer_class = ExerciseSetSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ExerciseSet.objects.filter(
            session_exercise_id=self.kwargs["exercise_id"],
            session_exercise__session_id=self.kwargs["session_id"],
            session_exercise__session__user=self.request.user,
        )

from django.db import models
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from common.permissions import IsOwner
from .models import (
    Workout, WorkoutExercise, WorkoutSession,
    SessionExercise, ExerciseSet,
)
from .serializers import (
    WorkoutSerializer, WorkoutListSerializer,
    WorkoutExerciseSerializer,
    WorkoutSessionSerializer, WorkoutSessionListSerializer,
    SessionExerciseSerializer, ExerciseSetSerializer,
    StartSessionSerializer,
)


# ─── Workout Template Views ─────────────────────────────────

class WorkoutListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/workouts/ — List user's workout templates.
    POST /api/workouts/ — Create a new workout template.
    """

    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return WorkoutSerializer
        return WorkoutListSerializer

    def get_queryset(self):
        return (
            Workout.objects
            .filter(user=self.request.user)
            .prefetch_related("exercises", "sessions")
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
            .prefetch_related("exercises__exercise__muscle_targets__muscle", "sessions")
        )


class WorkoutExerciseCreateView(generics.CreateAPIView):
    """POST /api/workouts/{workout_id}/exercises/ — Add exercise to workout."""

    serializer_class = WorkoutExerciseSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        workout = Workout.objects.get(
            pk=self.kwargs["workout_id"], user=self.request.user
        )
        # Auto-assign order to next position
        max_order = workout.exercises.aggregate(
            max_order=models.Max("order")
        )["max_order"] or 0
        serializer.save(workout=workout, order=max_order + 1)


class WorkoutExerciseDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    PATCH  /api/workouts/{workout_id}/exercises/{pk}/ — Update (reorder, notes).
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

    def post(self, request, workout_id):
        serializer = StartSessionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        workout = Workout.objects.prefetch_related("exercises").get(
            pk=workout_id, user=request.user
        )

        # Create the session
        session = WorkoutSession.objects.create(
            user=request.user,
            workout=workout,
            performed_at=serializer.validated_data["performed_at"],
            notes=serializer.validated_data.get("notes", ""),
        )

        # Copy exercises from template into session
        for we in workout.exercises.all():
            session_exercise = SessionExercise.objects.create(
                session=session,
                exercise=we.exercise,
                workout_exercise=we,
                order=we.order,
                notes=we.notes,
                video_url=we.video_url or we.exercise.video_url,
            )
            # Pre-create 3 empty sets for each exercise
            for set_num in range(1, 4):
                ExerciseSet.objects.create(
                    session_exercise=session_exercise,
                    set_number=set_num,
                )

        return Response(
            WorkoutSessionSerializer(session).data,
            status=status.HTTP_201_CREATED,
        )


class SessionListView(generics.ListAPIView):
    """GET /api/sessions/ — List user's workout sessions."""

    serializer_class = WorkoutSessionListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            WorkoutSession.objects
            .filter(user=self.request.user)
            .select_related("workout")
            .prefetch_related("exercises")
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


class SessionExerciseSetCreateView(generics.CreateAPIView):
    """POST /api/sessions/{session_id}/exercises/{exercise_id}/sets/ — Add a set."""

    serializer_class = ExerciseSetSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        session_exercise = SessionExercise.objects.get(
            pk=self.kwargs["exercise_id"],
            session_id=self.kwargs["session_id"],
            session__user=self.request.user,
        )
        # Auto-assign set_number
        max_set = session_exercise.sets.aggregate(
            max_num=models.Max("set_number")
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

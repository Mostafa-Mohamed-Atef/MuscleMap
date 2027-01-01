from rest_framework import serializers

from apps.muscles.models import Exercise
from apps.muscles.serializers import ExerciseSerializer

from .models import (
    ExerciseSet,
    SessionExercise,
    Workout,
    WorkoutExercise,
    WorkoutSession,
)


class VisibleExerciseField(serializers.PrimaryKeyRelatedField):
    """Accept only exercises that the current user is allowed to use."""

    def get_queryset(self):
        return Exercise.objects.visible_to(self.context["request"].user)


# ─── Workout Template Serializers ────────────────────────────

class WorkoutExerciseSerializer(serializers.ModelSerializer):
    """Serializer for exercise slots within a workout template."""
    exercise = VisibleExerciseField()
    exercise_detail = ExerciseSerializer(source="exercise", read_only=True)

    class Meta:
        model = WorkoutExercise
        fields = [
            "id", "exercise", "exercise_detail", "order",
            "notes", "video_url",
        ]
        read_only_fields = ["id", "order"]


class WorkoutSerializer(serializers.ModelSerializer):
    """Full workout template serializer with nested exercises."""
    exercises = WorkoutExerciseSerializer(many=True, read_only=True)
    session_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Workout
        fields = [
            "id", "name", "description", "status", "notes",
            "exercises", "session_count", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class WorkoutListSerializer(serializers.ModelSerializer):
    """Lightweight workout serializer for list views."""
    exercise_count = serializers.IntegerField(read_only=True, default=0)
    session_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Workout
        fields = [
            "id", "name", "description", "status",
            "exercise_count", "session_count",
            "created_at", "updated_at",
        ]


# ─── Session Logging Serializers ─────────────────────────────

class ExerciseSetSerializer(serializers.ModelSerializer):
    """Serializer for individual sets."""

    class Meta:
        model = ExerciseSet
        fields = [
            "id", "set_number", "reps", "weight_kg",
            "is_warmup", "is_dropset", "rpe", "notes", "completed",
        ]
        read_only_fields = ["id", "set_number"]
        extra_kwargs = {
            "weight_kg": {"min_value": 0},
            "rpe": {"min_value": 1, "max_value": 10},
        }


class SessionExerciseSerializer(serializers.ModelSerializer):
    """Serializer for exercises within a session, with nested sets."""
    sets = ExerciseSetSerializer(many=True, read_only=True)
    exercise_detail = ExerciseSerializer(source="exercise", read_only=True)

    class Meta:
        model = SessionExercise
        fields = [
            "id", "exercise", "exercise_detail", "workout_exercise",
            "order", "notes", "video_url", "sets",
        ]
        read_only_fields = ["id"]


class WorkoutSessionSerializer(serializers.ModelSerializer):
    """Full session serializer with nested exercises and sets."""
    exercises = SessionExerciseSerializer(many=True, read_only=True)
    workout_name = serializers.CharField(source="workout.name", read_only=True, default=None)

    class Meta:
        model = WorkoutSession
        fields = [
            "id", "workout", "workout_name", "performed_at",
            "duration_min", "notes", "completed", "exercises",
            "created_at",
        ]
        read_only_fields = ["id", "workout", "created_at"]


class WorkoutSessionListSerializer(serializers.ModelSerializer):
    """Lightweight session serializer for list views."""
    workout_name = serializers.CharField(source="workout.name", read_only=True, default=None)
    exercise_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = WorkoutSession
        fields = [
            "id", "workout", "workout_name", "performed_at",
            "duration_min", "completed", "exercise_count", "created_at",
        ]


class StartSessionSerializer(serializers.Serializer):
    """Serializer for starting a new session from a workout template."""
    performed_at = serializers.DateField()
    notes = serializers.CharField(required=False, allow_blank=True, default="")


class ReorderSerializer(serializers.Serializer):
    """The ids of every exercise slot in a workout, in the wanted order."""
    order = serializers.ListField(child=serializers.UUIDField())

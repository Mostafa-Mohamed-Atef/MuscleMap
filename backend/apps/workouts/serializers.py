from rest_framework import serializers

from apps.muscles.serializers import ExerciseSerializer
from .models import (
    Workout, WorkoutExercise, WorkoutSession,
    SessionExercise, ExerciseSet,
)


# ─── Workout Template Serializers ────────────────────────────

class WorkoutExerciseSerializer(serializers.ModelSerializer):
    """Serializer for exercise slots within a workout template."""
    exercise_detail = ExerciseSerializer(source="exercise", read_only=True)

    class Meta:
        model = WorkoutExercise
        fields = [
            "id", "exercise", "exercise_detail", "order",
            "notes", "video_url",
        ]


class WorkoutSerializer(serializers.ModelSerializer):
    """Full workout template serializer with nested exercises."""
    exercises = WorkoutExerciseSerializer(many=True, read_only=True)
    session_count = serializers.SerializerMethodField()

    class Meta:
        model = Workout
        fields = [
            "id", "name", "description", "status", "notes",
            "exercises", "session_count", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_session_count(self, obj):
        return obj.sessions.count()

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class WorkoutListSerializer(serializers.ModelSerializer):
    """Lightweight workout serializer for list views."""
    exercise_count = serializers.SerializerMethodField()
    session_count = serializers.SerializerMethodField()

    class Meta:
        model = Workout
        fields = [
            "id", "name", "description", "status",
            "exercise_count", "session_count",
            "created_at", "updated_at",
        ]

    def get_exercise_count(self, obj):
        return obj.exercises.count()

    def get_session_count(self, obj):
        return obj.sessions.count()


# ─── Session Logging Serializers ─────────────────────────────

class ExerciseSetSerializer(serializers.ModelSerializer):
    """Serializer for individual sets."""

    class Meta:
        model = ExerciseSet
        fields = [
            "id", "set_number", "reps", "weight_kg",
            "is_warmup", "is_dropset", "rpe", "notes", "completed",
        ]
        read_only_fields = ["id"]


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
        read_only_fields = ["id", "created_at"]


class WorkoutSessionListSerializer(serializers.ModelSerializer):
    """Lightweight session serializer for list views."""
    workout_name = serializers.CharField(source="workout.name", read_only=True, default=None)
    exercise_count = serializers.SerializerMethodField()

    class Meta:
        model = WorkoutSession
        fields = [
            "id", "workout", "workout_name", "performed_at",
            "duration_min", "completed", "exercise_count", "created_at",
        ]

    def get_exercise_count(self, obj):
        return obj.exercises.count()


class StartSessionSerializer(serializers.Serializer):
    """Serializer for starting a new session from a workout template."""
    performed_at = serializers.DateField()
    notes = serializers.CharField(required=False, allow_blank=True, default="")

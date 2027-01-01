import uuid

from django.conf import settings
from django.db import models

from apps.muscles.models import Exercise


class Workout(models.Model):
    """
    A reusable workout template.
    Example: "Push Day", "Full Body Friday"
    """

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        ACTIVE = "active", "Active"
        ARCHIVED = "archived", "Archived"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, related_name="workouts", on_delete=models.CASCADE
    )
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.DRAFT
    )
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]
        verbose_name = "workout"
        verbose_name_plural = "workouts"

    def __str__(self):
        return self.name


class WorkoutExercise(models.Model):
    """
    An exercise slot inside a workout template, with prescribed order.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    workout = models.ForeignKey(
        Workout, related_name="exercises", on_delete=models.CASCADE
    )
    exercise = models.ForeignKey(Exercise, on_delete=models.CASCADE)
    order = models.PositiveIntegerField(default=0)
    notes = models.TextField(blank=True)
    video_url = models.URLField(
        blank=True, help_text="Override the exercise-level YouTube URL"
    )

    class Meta:
        ordering = ["order"]
        verbose_name = "workout exercise"
        verbose_name_plural = "workout exercises"
        constraints = [
            models.UniqueConstraint(
                fields=["workout", "order"],
                name="unique_exercise_order_in_workout",
            )
        ]

    def __str__(self):
        return f"{self.workout.name} → {self.exercise.name} (#{self.order})"


class WorkoutSession(models.Model):
    """
    A single logged instance of performing a workout.
    Links back to the template but stores the actual date and completion status.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, related_name="sessions", on_delete=models.CASCADE
    )
    workout = models.ForeignKey(
        Workout, related_name="sessions", on_delete=models.SET_NULL, null=True
    )
    performed_at = models.DateField(help_text="The date the workout was performed")
    duration_min = models.PositiveIntegerField(
        null=True, blank=True, help_text="Duration in minutes"
    )
    notes = models.TextField(blank=True)
    completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-performed_at"]
        verbose_name = "workout session"
        verbose_name_plural = "workout sessions"

    def __str__(self):
        workout_name = self.workout.name if self.workout else "Ad-hoc"
        return f"{workout_name} — {self.performed_at}"


class SessionExercise(models.Model):
    """An exercise as it was actually performed in a session."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(
        WorkoutSession, related_name="exercises", on_delete=models.CASCADE
    )
    # RESTRICT keeps training history when an exercise is deleted on its own,
    # but still lets a whole account be deleted.
    exercise = models.ForeignKey(Exercise, on_delete=models.RESTRICT)
    workout_exercise = models.ForeignKey(
        WorkoutExercise, null=True, blank=True, on_delete=models.SET_NULL,
        help_text="Link back to the template slot this was copied from",
    )
    order = models.PositiveIntegerField(default=0)
    notes = models.TextField(blank=True)
    video_url = models.URLField(blank=True)

    class Meta:
        ordering = ["order"]
        verbose_name = "session exercise"
        verbose_name_plural = "session exercises"

    def __str__(self):
        return f"{self.session} → {self.exercise.name}"


class ExerciseSet(models.Model):
    """
    A single set within a session exercise.
    This is the atomic unit of logging: reps, weight, set number.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session_exercise = models.ForeignKey(
        SessionExercise, related_name="sets", on_delete=models.CASCADE
    )
    set_number = models.PositiveIntegerField()
    reps = models.PositiveIntegerField(null=True, blank=True)
    weight_kg = models.DecimalField(
        max_digits=7, decimal_places=2, null=True, blank=True,
        help_text="Weight in kilograms",
    )
    is_warmup = models.BooleanField(default=False)
    is_dropset = models.BooleanField(default=False)
    rpe = models.DecimalField(
        max_digits=3, decimal_places=1, null=True, blank=True,
        help_text="Rate of Perceived Exertion (1-10)",
    )
    notes = models.TextField(blank=True)
    completed = models.BooleanField(default=False)

    class Meta:
        ordering = ["set_number"]
        verbose_name = "exercise set"
        verbose_name_plural = "exercise sets"
        constraints = [
            models.UniqueConstraint(
                fields=["session_exercise", "set_number"],
                name="unique_set_number_per_exercise",
            )
        ]

    def __str__(self):
        return f"Set {self.set_number}: {self.reps}×{self.weight_kg}kg"

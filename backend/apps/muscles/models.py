import uuid

from django.conf import settings
from django.core.validators import MaxValueValidator
from django.db import models


class MuscleGroup(models.Model):
    """
    Top-level anatomical grouping.
    Examples: Chest, Back, Legs, Arms, Shoulders, Core, Glutes
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(unique=True)
    description = models.TextField(blank=True)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["display_order"]
        verbose_name = "muscle group"
        verbose_name_plural = "muscle groups"

    def __str__(self):
        return self.name


class Muscle(models.Model):
    """
    Individual muscle that maps to an SVG region on the body map.
    Each muscle has an svg_id that matches the DOM element ID in the
    frontend SVG library (react-body-highlighter).
    """

    class BodySide(models.TextChoices):
        FRONT = "front", "Front"
        BACK = "back", "Back"
        BOTH = "both", "Both"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    muscle_group = models.ForeignKey(
        MuscleGroup, related_name="muscles", on_delete=models.CASCADE
    )
    name = models.CharField(max_length=150, unique=True)
    slug = models.SlugField(unique=True)
    svg_id = models.CharField(
        max_length=100,
        help_text="Exact element ID used in the frontend SVG body map",
    )
    description = models.TextField(blank=True)
    body_side = models.CharField(
        max_length=10,
        choices=BodySide.choices,
        default=BodySide.FRONT,
        help_text="Which body map view this muscle appears on",
    )

    class Meta:
        ordering = ["muscle_group__display_order", "name"]
        verbose_name = "muscle"
        verbose_name_plural = "muscles"

    def __str__(self):
        return self.name


class ExerciseQuerySet(models.QuerySet):
    def visible_to(self, user):
        """Library exercises plus the user's own, without archived ones."""
        return self.filter(
            models.Q(user=None) | models.Q(user=user), is_archived=False
        )


class Exercise(models.Model):
    """
    An exercise that can appear in workouts.
    Without a user it belongs to the built-in library, which is read-only.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="exercises",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        help_text="Empty for built-in library exercises",
    )
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    video_url = models.URLField(blank=True, help_text="YouTube link for the exercise")
    is_archived = models.BooleanField(
        default=False, help_text="Hidden from lists, but kept for past sessions"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    objects = ExerciseQuerySet.as_manager()

    class Meta:
        ordering = ["name"]
        verbose_name = "exercise"
        verbose_name_plural = "exercises"
        constraints = [
            models.UniqueConstraint(
                fields=["name", "user"],
                condition=models.Q(is_archived=False),
                name="unique_active_exercise_name_per_user",
            ),
            models.UniqueConstraint(
                fields=["name"],
                condition=models.Q(user=None),
                name="unique_library_exercise_name",
            ),
        ]

    def __str__(self):
        return self.name


class ExerciseMuscle(models.Model):
    """
    Junction table: which muscles an exercise targets, and the role/intensity.
    Example: Bench Press → Pectoralis Major (primary, 90%)
                         → Anterior Deltoid (secondary, 50%)
                         → Triceps (secondary, 40%)
    """

    class Role(models.TextChoices):
        PRIMARY = "primary", "Primary Mover"
        SECONDARY = "secondary", "Secondary / Synergist"
        STABILIZER = "stabilizer", "Stabilizer"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    exercise = models.ForeignKey(
        Exercise, related_name="muscle_targets", on_delete=models.CASCADE
    )
    muscle = models.ForeignKey(
        Muscle, related_name="exercises", on_delete=models.CASCADE
    )
    role = models.CharField(
        max_length=20, choices=Role.choices, default=Role.PRIMARY
    )
    activation_percent = models.PositiveSmallIntegerField(
        default=100,
        validators=[MaxValueValidator(100)],
        help_text="Estimated activation 0–100%. Primary=80-100, Secondary=40-70, Stabilizer=10-30",
    )

    class Meta:
        verbose_name = "exercise–muscle link"
        verbose_name_plural = "exercise–muscle links"
        constraints = [
            models.UniqueConstraint(
                fields=["exercise", "muscle"],
                name="unique_exercise_muscle",
            )
        ]

    def __str__(self):
        return f"{self.exercise.name} → {self.muscle.name} ({self.role})"

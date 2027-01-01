import random
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.muscles.models import Exercise
from apps.workouts.models import (
    ExerciseSet,
    SessionExercise,
    Workout,
    WorkoutExercise,
    WorkoutSession,
)

# Public sample account. Never enable this command on a real deployment.
DEMO_EMAIL = "demo@example.com"
DEMO_PASSWORD = "demo-musclemap"
WEEKS = 8

# Workout -> (days before today, [(exercise, start weight, weekly gain, reps, sets)])
PLAN = {
    "Push Day": (1, [
        ("Barbell Bench Press", 60, 1.25, 8, 4),
        ("Overhead Press", 35, 0.75, 8, 3),
        ("Cable Fly", 15, 0.5, 12, 3),
        ("Triceps Pushdown", 25, 0.75, 12, 3),
    ]),
    "Pull Day": (3, [
        ("Barbell Row", 50, 1.25, 8, 4),
        ("Lat Pulldown", 45, 1, 10, 3),
        ("Face Pull", 15, 0.5, 15, 3),
        ("Barbell Curl", 25, 0.5, 10, 3),
    ]),
    "Leg Day": (5, [
        ("Back Squat", 70, 2.5, 6, 4),
        ("Romanian Deadlift", 60, 2, 8, 3),
        ("Leg Curl", 30, 0.75, 12, 3),
        ("Plank", 0, 0, 1, 3),
    ]),
}


class Command(BaseCommand):
    help = "Create a demo account with eight weeks of sample training."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Delete and recreate the demo account")

    @transaction.atomic
    def handle(self, *args, **options):
        User = get_user_model()
        existing = User.objects.filter(email=DEMO_EMAIL)
        if existing.exists() and not options["reset"]:
            self.stdout.write("Demo account already exists.")
            return
        existing.delete()

        call_command("seed_library", stdout=self.stdout)
        user = User.objects.create_user(
            email=DEMO_EMAIL, username="demo", password=DEMO_PASSWORD, first_name="Demo"
        )
        rng = random.Random(42)  # the same sample data every time
        today = timezone.localdate()

        for name, (days_ago, exercises) in PLAN.items():
            workout = Workout.objects.create(user=user, name=name, status=Workout.Status.ACTIVE)
            slots = [
                (WorkoutExercise.objects.create(
                    workout=workout,
                    exercise=Exercise.objects.get(user=None, name=exercise),
                    order=order,
                ), *numbers)
                for order, (exercise, *numbers) in enumerate(exercises, start=1)
            ]
            for week in range(WEEKS):
                day = today - timedelta(days=days_ago + 7 * (WEEKS - 1 - week))
                self.add_session(user, workout, slots, week, day, rng)

        self.stdout.write(self.style.SUCCESS(f"Demo account ready: {DEMO_EMAIL}"))

    def add_session(self, user, workout, slots, week, day, rng):
        session = WorkoutSession.objects.create(
            user=user, workout=workout, performed_at=day,
            duration_min=rng.randint(48, 70), completed=True,
        )
        for slot, start, gain, reps, sets in slots:
            row = SessionExercise.objects.create(
                session=session, exercise=slot.exercise, workout_exercise=slot, order=slot.order
            )
            # Progress is never perfectly smooth; round to 0.5 kg
            weight = start + gain * (week + rng.choice([-1, 0, 0, 1])) if start else 0
            weight = Decimal(round(weight * 2)) / 2
            warmup = [(weight / 2, 10, True)] if slot.order == 1 else []
            work = [(weight, max(1, reps - rng.choice([0, 0, 1]) * (n > 1)), False) for n in range(sets)]
            ExerciseSet.objects.bulk_create(
                ExerciseSet(
                    session_exercise=row, set_number=number, weight_kg=kg or None,
                    reps=done, is_warmup=is_warmup, completed=True,
                )
                for number, (kg, done, is_warmup) in enumerate(warmup + work, start=1)
            )

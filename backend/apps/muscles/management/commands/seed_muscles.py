"""
Management command to seed the database with anatomical muscle data.
Maps each muscle to the SVG region IDs used by react-muscle-highlighter.

Usage:
    python manage.py seed_muscles
    python manage.py seed_muscles --clear   # Delete all muscles first
"""

from django.core.management.base import BaseCommand

from apps.muscles.models import MuscleGroup, Muscle


# ─── Seed Data ───────────────────────────────────────────────
# svg_id values correspond to react-muscle-highlighter region slugs.
# body_side indicates which view (front/back) the muscle appears on.

MUSCLE_DATA = [
    {
        "name": "Chest",
        "slug": "chest",
        "description": "Pectoral muscles covering the front of the upper torso.",
        "display_order": 1,
        "muscles": [
            {"name": "Pectoralis Major", "slug": "pectoralis-major", "svg_id": "chest", "body_side": "front",
             "description": "Large fan-shaped muscle of the chest, responsible for pushing movements."},
        ],
    },
    {
        "name": "Back",
        "slug": "back",
        "description": "Muscles of the posterior torso.",
        "display_order": 2,
        "muscles": [
            {"name": "Trapezius", "slug": "trapezius", "svg_id": "trapezius", "body_side": "back",
             "description": "Large triangular muscle extending from the skull to the mid-back."},
            {"name": "Latissimus Dorsi", "slug": "latissimus-dorsi", "svg_id": "upper-back", "body_side": "back",
             "description": "Broad muscle of the back, responsible for pulling movements."},
            {"name": "Lower Back", "slug": "lower-back", "svg_id": "lower-back", "body_side": "back",
             "description": "Erector spinae group in the lumbar region."},
        ],
    },
    {
        "name": "Shoulders",
        "slug": "shoulders",
        "description": "Deltoid muscles and rotator cuff.",
        "display_order": 3,
        "muscles": [
            {"name": "Front Deltoids", "slug": "front-deltoids", "svg_id": "front-deltoids", "body_side": "front",
             "description": "Anterior head of the deltoid, involved in forward arm movements."},
            {"name": "Back Deltoids", "slug": "back-deltoids", "svg_id": "back-deltoids", "body_side": "back",
             "description": "Posterior head of the deltoid, involved in rearward arm movements."},
        ],
    },
    {
        "name": "Arms",
        "slug": "arms",
        "description": "Upper arm and forearm muscles.",
        "display_order": 4,
        "muscles": [
            {"name": "Biceps", "slug": "biceps", "svg_id": "biceps", "body_side": "front",
             "description": "Two-headed muscle on the front of the upper arm."},
            {"name": "Triceps", "slug": "triceps", "svg_id": "triceps", "body_side": "back",
             "description": "Three-headed muscle on the back of the upper arm."},
            {"name": "Forearms", "slug": "forearms", "svg_id": "forearm", "body_side": "front",
             "description": "Muscles of the forearm controlling wrist and grip."},
        ],
    },
    {
        "name": "Core",
        "slug": "core",
        "description": "Abdominal and oblique muscles.",
        "display_order": 5,
        "muscles": [
            {"name": "Abdominals", "slug": "abdominals", "svg_id": "abs", "body_side": "front",
             "description": "Rectus abdominis — the 'six-pack' muscle."},
            {"name": "Obliques", "slug": "obliques", "svg_id": "obliques", "body_side": "front",
             "description": "Side abdominal muscles for rotation and lateral flexion."},
        ],
    },
    {
        "name": "Legs",
        "slug": "legs",
        "description": "Upper and lower leg muscles.",
        "display_order": 6,
        "muscles": [
            {"name": "Quadriceps", "slug": "quadriceps", "svg_id": "quadriceps", "body_side": "front",
             "description": "Four-headed muscle on the front of the thigh."},
            {"name": "Hamstrings", "slug": "hamstrings", "svg_id": "hamstring", "body_side": "back",
             "description": "Muscles on the back of the thigh."},
            {"name": "Calves", "slug": "calves", "svg_id": "calves", "body_side": "back",
             "description": "Gastrocnemius and soleus muscles of the lower leg."},
            {"name": "Adductors", "slug": "adductors", "svg_id": "adductor", "body_side": "front",
             "description": "Inner thigh muscles responsible for leg adduction."},
            {"name": "Abductors", "slug": "abductors", "svg_id": "abductors", "body_side": "back",
             "description": "Outer hip/thigh muscles responsible for leg abduction."},
        ],
    },
    {
        "name": "Glutes",
        "slug": "glutes",
        "description": "Gluteal muscles of the hip.",
        "display_order": 7,
        "muscles": [
            {"name": "Gluteus Maximus", "slug": "gluteus-maximus", "svg_id": "gluteal", "body_side": "back",
             "description": "Largest muscle in the body, primary hip extensor."},
        ],
    },
]


class Command(BaseCommand):
    help = "Seed the database with anatomical muscle groups and muscles."

    def add_arguments(self, parser):
        parser.add_argument(
            "--clear",
            action="store_true",
            help="Delete all existing muscle data before seeding.",
        )

    def handle(self, *args, **options):
        if options["clear"]:
            self.stdout.write("Clearing existing muscle data...")
            Muscle.objects.all().delete()
            MuscleGroup.objects.all().delete()
            self.stdout.write(self.style.WARNING("All muscle data deleted."))

        groups_created = 0
        muscles_created = 0

        for group_data in MUSCLE_DATA:
            muscles_list = group_data.pop("muscles")
            group, created = MuscleGroup.objects.update_or_create(
                slug=group_data["slug"],
                defaults=group_data,
            )
            if created:
                groups_created += 1

            for muscle_data in muscles_list:
                _, created = Muscle.objects.update_or_create(
                    slug=muscle_data["slug"],
                    defaults={**muscle_data, "muscle_group": group},
                )
                if created:
                    muscles_created += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeding complete: {groups_created} groups, {muscles_created} muscles created."
            )
        )

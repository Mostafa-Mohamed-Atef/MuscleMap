from django.core.management.base import BaseCommand
from django.db import transaction

from apps.muscles.library import EXERCISE_DATA, MUSCLE_DATA
from apps.muscles.models import Exercise, ExerciseMuscle, Muscle, MuscleGroup


def role_for(activation):
    if activation >= 80:
        return ExerciseMuscle.Role.PRIMARY
    if activation >= 40:
        return ExerciseMuscle.Role.SECONDARY
    return ExerciseMuscle.Role.STABILIZER


class Command(BaseCommand):
    help = "Create or update the built-in muscles and exercises. Safe to run again."

    @transaction.atomic
    def handle(self, *args, **options):
        for group_data in MUSCLE_DATA:
            fields = {k: v for k, v in group_data.items() if k != "muscles"}
            group, _ = MuscleGroup.objects.update_or_create(slug=fields["slug"], defaults=fields)
            for muscle in group_data["muscles"]:
                Muscle.objects.update_or_create(
                    slug=muscle["slug"], defaults={**muscle, "muscle_group": group}
                )

        muscles = {muscle.slug: muscle for muscle in Muscle.objects.all()}
        for name, activations in EXERCISE_DATA.items():
            exercise, _ = Exercise.objects.get_or_create(user=None, name=name)
            exercise.muscle_targets.all().delete()
            ExerciseMuscle.objects.bulk_create(
                ExerciseMuscle(
                    exercise=exercise,
                    muscle=muscles[slug],
                    role=role_for(activation),
                    activation_percent=activation,
                )
                for slug, activation in activations.items()
            )

        self.stdout.write(
            self.style.SUCCESS(f"Library ready: {len(muscles)} muscles, {len(EXERCISE_DATA)} exercises.")
        )

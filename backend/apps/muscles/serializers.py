from django.db import transaction
from rest_framework import serializers

from .models import MuscleGroup, Muscle, Exercise, ExerciseMuscle


class MuscleSerializer(serializers.ModelSerializer):
    """Serializer for individual muscles."""
    muscle_group_name = serializers.CharField(source="muscle_group.name", read_only=True)
    muscle_group_slug = serializers.CharField(source="muscle_group.slug", read_only=True)

    class Meta:
        model = Muscle
        fields = [
            "id", "name", "slug", "svg_id", "body_side",
            "description", "muscle_group", "muscle_group_name", "muscle_group_slug",
        ]


class MuscleGroupSerializer(serializers.ModelSerializer):
    """Serializer for muscle groups with nested muscles."""
    muscles = MuscleSerializer(many=True, read_only=True)

    class Meta:
        model = MuscleGroup
        fields = ["id", "name", "slug", "description", "display_order", "muscles"]


class MuscleMapSerializer(serializers.ModelSerializer):
    """
    Lightweight serializer optimized for the body map component.
    Returns only the data needed to map SVG regions to backend records.
    """
    muscle_group = serializers.SerializerMethodField()

    class Meta:
        model = Muscle
        fields = ["id", "name", "slug", "svg_id", "body_side", "muscle_group"]

    def get_muscle_group(self, obj):
        return {"slug": obj.muscle_group.slug, "name": obj.muscle_group.name}


class ExerciseMuscleSerializer(serializers.ModelSerializer):
    """Serializer for the exercise–muscle junction."""
    muscle_name = serializers.CharField(source="muscle.name", read_only=True)
    muscle_slug = serializers.CharField(source="muscle.slug", read_only=True)

    class Meta:
        model = ExerciseMuscle
        fields = [
            "id", "muscle", "muscle_name", "muscle_slug",
            "role", "activation_percent",
        ]


class ExerciseSerializer(serializers.ModelSerializer):
    """Full exercise serializer with muscle targets."""
    muscle_targets = ExerciseMuscleSerializer(many=True, read_only=True)
    is_library = serializers.SerializerMethodField()

    class Meta:
        model = Exercise
        fields = [
            "id", "name", "description", "video_url",
            "is_library", "is_archived", "muscle_targets", "created_at",
        ]

    def get_is_library(self, obj) -> bool:
        return obj.user_id is None


class ExerciseCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating exercises."""
    muscle_targets = ExerciseMuscleSerializer(many=True, required=False)

    class Meta:
        model = Exercise
        fields = ["name", "description", "video_url", "muscle_targets"]

    def validate_name(self, value):
        same_name = Exercise.objects.visible_to(self.context["request"].user).filter(
            name__iexact=value
        )
        if self.instance:
            same_name = same_name.exclude(pk=self.instance.pk)
        if same_name.exists():
            raise serializers.ValidationError("An exercise with this name already exists.")
        return value

    def validate_muscle_targets(self, targets):
        muscles = [target["muscle"] for target in targets]
        if len(muscles) != len(set(muscles)):
            raise serializers.ValidationError("Each muscle can be added only once.")
        return targets

    @transaction.atomic
    def create(self, validated_data):
        targets = validated_data.pop("muscle_targets", [])
        exercise = Exercise.objects.create(
            user=self.context["request"].user,
            **validated_data,
        )
        self._save_targets(exercise, targets)
        return exercise

    @transaction.atomic
    def update(self, instance, validated_data):
        targets = validated_data.pop("muscle_targets", None)
        instance = super().update(instance, validated_data)
        if targets is not None:
            instance.muscle_targets.all().delete()
            self._save_targets(instance, targets)
        return instance

    def _save_targets(self, exercise, targets):
        ExerciseMuscle.objects.bulk_create(
            ExerciseMuscle(exercise=exercise, **target) for target in targets
        )

    def to_representation(self, instance):
        # Return the saved exercise with its id, like the read endpoints do.
        fresh = Exercise.objects.prefetch_related("muscle_targets__muscle").get(pk=instance.pk)
        return ExerciseSerializer(fresh, context=self.context).data

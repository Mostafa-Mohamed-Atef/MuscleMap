from django.utils.text import slugify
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

    class Meta:
        model = Exercise
        fields = [
            "id", "name", "slug", "description", "video_url",
            "muscle_targets", "created_at",
        ]
        read_only_fields = ["id", "slug", "created_at"]


class ExerciseCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating exercises."""
    muscle_targets = ExerciseMuscleSerializer(many=True, required=False)

    class Meta:
        model = Exercise
        fields = ["name", "description", "video_url", "muscle_targets"]

    def create(self, validated_data):
        muscle_targets_data = validated_data.pop("muscle_targets", [])
        # Auto-generate slug from name
        validated_data["slug"] = slugify(validated_data["name"])
        validated_data["user"] = self.context["request"].user
        exercise = Exercise.objects.create(**validated_data)

        for target_data in muscle_targets_data:
            ExerciseMuscle.objects.create(exercise=exercise, **target_data)

        return exercise

    def update(self, instance, validated_data):
        muscle_targets_data = validated_data.pop("muscle_targets", None)

        if "name" in validated_data:
            validated_data["slug"] = slugify(validated_data["name"])

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Replace muscle targets if provided
        if muscle_targets_data is not None:
            instance.muscle_targets.all().delete()
            for target_data in muscle_targets_data:
                ExerciseMuscle.objects.create(exercise=instance, **target_data)

        return instance

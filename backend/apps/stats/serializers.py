from rest_framework import serializers


class TodaySerializer(serializers.Serializer):
    """The user's local date, because the server runs in UTC."""

    today = serializers.DateField(required=False)


class MuscleStatsQuerySerializer(TodaySerializer):
    days = serializers.ChoiceField(choices=[7, 28], default=7)


class MuscleStatSerializer(serializers.Serializer):
    slug = serializers.CharField()
    name = serializers.CharField()
    svg_id = serializers.CharField()
    body_side = serializers.CharField()
    muscle_group = serializers.CharField()
    weekly_sets = serializers.FloatField()
    level = serializers.IntegerField(min_value=0, max_value=4)
    last_trained = serializers.DateField(allow_null=True)


class BestSetSerializer(serializers.Serializer):
    weight_kg = serializers.FloatField()
    reps = serializers.IntegerField()


class ProgressSerializer(serializers.Serializer):
    session = serializers.UUIDField()
    performed_at = serializers.DateField()
    best_set = BestSetSerializer()
    estimated_1rm = serializers.FloatField(allow_null=True)
    volume_kg = serializers.FloatField()


class RecordSerializer(serializers.Serializer):
    exercise = serializers.UUIDField()
    exercise_name = serializers.CharField()
    performed_at = serializers.DateField()
    estimated_1rm = serializers.FloatField()
    improvement_kg = serializers.FloatField()


class SummarySerializer(serializers.Serializer):
    sessions_this_week = serializers.IntegerField()
    week_streak = serializers.IntegerField()
    records = RecordSerializer(many=True)

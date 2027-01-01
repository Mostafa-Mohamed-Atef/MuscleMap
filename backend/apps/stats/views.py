from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.muscles.models import Exercise

from . import services
from .serializers import (
    MuscleStatSerializer,
    MuscleStatsQuerySerializer,
    ProgressSerializer,
    SummarySerializer,
    TodaySerializer,
)


def read_query(request, serializer_class):
    query = serializer_class(data=request.query_params)
    query.is_valid(raise_exception=True)
    return {"today": timezone.localdate(), **query.validated_data}


class MuscleStatsView(APIView):
    """GET /api/stats/muscles/?days=7|28 — Training level of every muscle."""

    @extend_schema(
        parameters=[MuscleStatsQuerySerializer], responses=MuscleStatSerializer(many=True)
    )
    def get(self, request):
        query = read_query(request, MuscleStatsQuerySerializer)
        stats = services.muscle_stats(request.user, **query)
        return Response(MuscleStatSerializer(stats, many=True).data)


class ExerciseStatsView(APIView):
    """GET /api/stats/exercises/{id}/ — Progress of one exercise per session."""

    @extend_schema(parameters=[TodaySerializer], responses=ProgressSerializer(many=True))
    def get(self, request, pk):
        exercise = get_object_or_404(
            Exercise, Q(user=None) | Q(user=request.user), pk=pk
        )
        query = read_query(request, TodaySerializer)
        progress = services.exercise_progress(request.user, exercise, **query)
        return Response(ProgressSerializer(progress, many=True).data)


class SummaryView(APIView):
    """GET /api/stats/summary/ — This week, the week streak and new records."""

    @extend_schema(parameters=[TodaySerializer], responses=SummarySerializer)
    def get(self, request):
        query = read_query(request, TodaySerializer)
        return Response(SummarySerializer(services.summary(request.user, **query)).data)

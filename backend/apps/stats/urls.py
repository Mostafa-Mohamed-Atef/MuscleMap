from django.urls import path

from . import views

urlpatterns = [
    path("stats/muscles/", views.MuscleStatsView.as_view(), name="stats-muscles"),
    path("stats/exercises/<uuid:pk>/", views.ExerciseStatsView.as_view(), name="stats-exercise"),
    path("stats/summary/", views.SummaryView.as_view(), name="stats-summary"),
]

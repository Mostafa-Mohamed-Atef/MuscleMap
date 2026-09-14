from django.urls import path

from . import views

app_name = "muscles"

urlpatterns = [
    # Muscle map (optimized for frontend)
    path("muscles/map/", views.MuscleMapView.as_view(), name="muscle-map"),
    # Muscle groups
    path("muscles/groups/", views.MuscleGroupListView.as_view(), name="muscle-group-list"),
    path("muscles/groups/<slug:slug>/", views.MuscleGroupDetailView.as_view(), name="muscle-group-detail"),
    # Individual muscles
    path("muscles/", views.MuscleListView.as_view(), name="muscle-list"),
    path("muscles/<slug:slug>/", views.MuscleDetailView.as_view(), name="muscle-detail"),
    path("muscles/<slug:slug>/exercises/", views.MuscleExercisesView.as_view(), name="muscle-exercises"),
    # Exercises
    path("exercises/", views.ExerciseListCreateView.as_view(), name="exercise-list-create"),
    path("exercises/<slug:slug>/", views.ExerciseDetailView.as_view(), name="exercise-detail"),
]

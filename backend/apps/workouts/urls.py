from django.urls import path

from . import views

app_name = "workouts"

urlpatterns = [
    # Workout templates
    path("workouts/", views.WorkoutListCreateView.as_view(), name="workout-list-create"),
    path("workouts/<uuid:pk>/", views.WorkoutDetailView.as_view(), name="workout-detail"),
    # Exercises within a workout template
    path(
        "workouts/<uuid:workout_id>/exercises/",
        views.WorkoutExerciseCreateView.as_view(),
        name="workout-exercise-create",
    ),
    path(
        "workouts/<uuid:workout_id>/exercises/<uuid:pk>/",
        views.WorkoutExerciseDetailView.as_view(),
        name="workout-exercise-detail",
    ),
    path(
        "workouts/<uuid:workout_id>/reorder/",
        views.WorkoutReorderView.as_view(),
        name="workout-reorder",
    ),
    # Start a session from a template
    path(
        "workouts/<uuid:workout_id>/start-session/",
        views.StartSessionView.as_view(),
        name="start-session",
    ),
    # Sessions
    path("sessions/", views.SessionListView.as_view(), name="session-list"),
    path("sessions/<uuid:pk>/", views.SessionDetailView.as_view(), name="session-detail"),
    path("sessions/<uuid:pk>/previous/", views.SessionPreviousView.as_view(), name="session-previous"),
    # Sets within a session exercise
    path(
        "sessions/<uuid:session_id>/exercises/<uuid:exercise_id>/sets/",
        views.SessionExerciseSetCreateView.as_view(),
        name="session-set-create",
    ),
    path(
        "sessions/<uuid:session_id>/exercises/<uuid:exercise_id>/sets/<uuid:pk>/",
        views.SessionExerciseSetDetailView.as_view(),
        name="session-set-detail",
    ),
]

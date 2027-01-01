from django.contrib import admin

from .models import (
    ExerciseSet,
    SessionExercise,
    Workout,
    WorkoutExercise,
    WorkoutSession,
)


class WorkoutExerciseInline(admin.TabularInline):
    model = WorkoutExercise
    extra = 0
    fields = ("exercise", "order", "notes")


@admin.register(Workout)
class WorkoutAdmin(admin.ModelAdmin):
    list_display = ("name", "user", "status", "updated_at")
    list_filter = ("status",)
    search_fields = ("name",)
    inlines = [WorkoutExerciseInline]


class ExerciseSetInline(admin.TabularInline):
    model = ExerciseSet
    extra = 0
    fields = ("set_number", "reps", "weight_kg", "completed")


class SessionExerciseInline(admin.TabularInline):
    model = SessionExercise
    extra = 0
    fields = ("exercise", "order")
    show_change_link = True


@admin.register(WorkoutSession)
class WorkoutSessionAdmin(admin.ModelAdmin):
    list_display = ("workout", "user", "performed_at", "completed")
    list_filter = ("completed", "performed_at")
    inlines = [SessionExerciseInline]


@admin.register(SessionExercise)
class SessionExerciseAdmin(admin.ModelAdmin):
    list_display = ("session", "exercise", "order")
    inlines = [ExerciseSetInline]

from django.contrib import admin

from .models import MuscleGroup, Muscle, Exercise, ExerciseMuscle


class MuscleInline(admin.TabularInline):
    model = Muscle
    extra = 0
    fields = ("name", "slug", "svg_id", "body_side")


@admin.register(MuscleGroup)
class MuscleGroupAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "display_order")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [MuscleInline]


@admin.register(Muscle)
class MuscleAdmin(admin.ModelAdmin):
    list_display = ("name", "muscle_group", "slug", "svg_id", "body_side")
    list_filter = ("muscle_group", "body_side")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


class ExerciseMuscleInline(admin.TabularInline):
    model = ExerciseMuscle
    extra = 1
    fields = ("muscle", "role", "activation_percent")


@admin.register(Exercise)
class ExerciseAdmin(admin.ModelAdmin):
    list_display = ("name", "user", "created_at")
    list_filter = ("created_at",)
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ExerciseMuscleInline]

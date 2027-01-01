import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APIClient

from apps.muscles.models import Muscle, MuscleGroup
from apps.workouts.models import Workout

PASSWORD = "correct-horse-42"


@pytest.fixture(autouse=True)
def _setup(db):
    cache.clear()  # login throttling keeps its counters in the cache


@pytest.fixture
def make_user():
    def make(name):
        return get_user_model().objects.create_user(
            username=name, email=f"{name}@example.com", password=PASSWORD
        )

    return make


@pytest.fixture
def user(make_user):
    return make_user("sara")


@pytest.fixture
def other(make_user):
    return make_user("omar")


@pytest.fixture
def client_for():
    def make(user):
        client = APIClient(raise_request_exception=False)
        client.force_authenticate(user)
        return client

    return make


@pytest.fixture
def api(client_for, user):
    return client_for(user)


@pytest.fixture
def muscles():
    group = MuscleGroup.objects.create(name="Upper", slug="upper")
    return {
        slug: Muscle.objects.create(
            muscle_group=group, name=slug.title(), slug=slug, svg_id=slug
        )
        for slug in ("chest", "triceps", "biceps")
    }


@pytest.fixture
def make_exercise(api):
    def make(name="Bench Press", client=api, **data):
        response = client.post("/api/exercises/", {"name": name, **data}, format="json")
        assert response.status_code == 201, response.data
        return response.data

    return make


@pytest.fixture
def workout(user):
    return Workout.objects.create(user=user, name="Push Day")

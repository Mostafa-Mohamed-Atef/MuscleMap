from io import StringIO

import pytest
from django.core.management import call_command

from apps.muscles.models import Exercise, ExerciseMuscle


def test_create_returns_the_full_exercise(make_exercise, muscles):
    exercise = make_exercise(
        muscle_targets=[{"muscle": str(muscles["chest"].id), "role": "primary", "activation_percent": 100}]
    )
    assert exercise["id"]
    assert exercise["muscle_targets"][0]["muscle_name"] == "Chest"


def test_duplicate_name_is_a_validation_error(api, make_exercise):
    make_exercise("Curl")
    response = api.post("/api/exercises/", {"name": "curl"}, format="json")
    assert response.status_code == 400
    assert "name" in response.data


def test_same_muscle_twice_is_a_validation_error(api, muscles):
    target = {"muscle": str(muscles["chest"].id), "role": "primary"}
    response = api.post(
        "/api/exercises/", {"name": "Fly", "muscle_targets": [target, target]}, format="json"
    )
    assert response.status_code == 400
    assert api.get("/api/exercises/").data["count"] == 0


@pytest.fixture
def library():
    call_command("seed_library", stdout=StringIO())


def test_seeding_twice_changes_nothing(library):
    before = Exercise.objects.count(), ExerciseMuscle.objects.count()
    call_command("seed_library", stdout=StringIO())
    assert (Exercise.objects.count(), ExerciseMuscle.objects.count()) == before
    assert before[0] >= 40


def test_arabic_names_work(api, make_exercise):
    first, second = make_exercise("ضغط الصدر"), make_exercise("سحب علوي")
    assert api.get(f"/api/exercises/{first['id']}/").data["name"] == "ضغط الصدر"
    assert api.get(f"/api/exercises/{second['id']}/").status_code == 200


def test_filters(api, library, make_exercise):
    make_exercise("My Move")
    count = lambda query: api.get(f"/api/exercises/?{query}").data["count"]  # noqa: E731
    assert count("mine=true") == 1
    assert count("search=bench") == 3
    assert 0 < count("muscle=biceps") < count("")


def test_library_exercises_are_read_only(api, library):
    url = f"/api/exercises/{Exercise.objects.filter(user=None).first().id}/"
    assert api.get(url).data["is_library"] is True
    assert api.patch(url, {"name": "Mine now"}).status_code == 404
    assert api.delete(url).status_code == 404


def test_other_users_exercises_are_hidden(client_for, other, make_exercise):
    exercise = make_exercise("Private")
    stranger = client_for(other)
    assert stranger.get(f"/api/exercises/{exercise['id']}/").status_code == 404
    assert stranger.get("/api/exercises/").data["count"] == 0


def test_partial_update_keeps_targets(api, make_exercise, muscles):
    exercise = make_exercise(muscle_targets=[{"muscle": str(muscles["chest"].id)}])
    response = api.patch(f"/api/exercises/{exercise['id']}/", {"name": "New"}, format="json")
    assert response.data["name"] == "New"
    assert len(response.data["muscle_targets"]) == 1


def test_unused_exercise_is_really_deleted(api, make_exercise):
    exercise = make_exercise()
    assert api.delete(f"/api/exercises/{exercise['id']}/").status_code == 204
    assert not Exercise.objects.filter(pk=exercise["id"]).exists()


def test_deleting_a_used_exercise_keeps_history(api, user, workout, make_exercise):
    exercise = make_exercise("Old Favourite")
    api.post(f"/api/workouts/{workout.id}/exercises/", {"exercise": exercise["id"]})
    session = api.post(f"/api/workouts/{workout.id}/start-session/", {"performed_at": "2027-01-01"}).data

    assert api.delete(f"/api/exercises/{exercise['id']}/").status_code == 204

    saved = api.get(f"/api/sessions/{session['id']}/").data
    assert saved["exercises"][0]["exercise_detail"]["name"] == "Old Favourite"
    assert api.get("/api/exercises/").data["count"] == 0
    assert api.get(f"/api/workouts/{workout.id}/").data["exercises"] == []
    make_exercise("Old Favourite")  # the name is free again

    user.delete()  # closing the account still removes everything
    assert Exercise.objects.count() == 0

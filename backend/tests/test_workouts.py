import uuid

import pytest

from apps.workouts.models import Workout

TODAY = {"performed_at": "2027-01-01"}


@pytest.fixture
def session(api, workout, make_exercise):
    api.post(f"/api/workouts/{workout.id}/exercises/", {"exercise": make_exercise()["id"]})
    return api.post(f"/api/workouts/{workout.id}/start-session/", TODAY).data


def sets_url(session):
    return f"/api/sessions/{session['id']}/exercises/{session['exercises'][0]['id']}/sets/"


def test_start_session_copies_exercises_with_three_sets(session):
    assert [s["set_number"] for s in session["exercises"][0]["sets"]] == [1, 2, 3]


def test_add_set_needs_no_body(api, session):
    response = api.post(sets_url(session), {}, format="json")
    assert response.status_code == 201
    assert response.data["set_number"] == 4


def test_invalid_set_values_are_rejected(api, session):
    url = f"{sets_url(session)}{session['exercises'][0]['sets'][0]['id']}/"
    assert api.patch(url, {"weight_kg": -5}).status_code == 400
    assert api.patch(url, {"rpe": 11}).status_code == 400


@pytest.mark.parametrize(
    "url, body",
    [
        ("/api/workouts/{id}/start-session/", TODAY),
        ("/api/workouts/{id}/reorder/", {"order": []}),
        ("/api/sessions/{id}/exercises/{id}/sets/", {}),
    ],
)
def test_missing_parents_return_404(api, url, body):
    assert api.post(url.format(id=uuid.uuid4()), body, format="json").status_code == 404


def test_adding_to_a_missing_workout_returns_404(api, make_exercise):
    response = api.post(f"/api/workouts/{uuid.uuid4()}/exercises/", {"exercise": make_exercise()["id"]})
    assert response.status_code == 404


def test_cannot_use_another_users_exercise(api, client_for, other, workout, make_exercise):
    secret = make_exercise("Secret", client=client_for(other))
    response = api.post(f"/api/workouts/{workout.id}/exercises/", {"exercise": secret["id"]})
    assert response.status_code == 400


def test_cannot_link_a_session_to_another_users_workout(api, other, session):
    secret = Workout.objects.create(user=other, name="Secret plan")
    response = api.patch(f"/api/sessions/{session['id']}/", {"workout": str(secret.id)})
    assert response.data["workout_name"] == "Push Day"


def test_users_cannot_see_each_others_data(client_for, other, workout, session):
    stranger = client_for(other)
    assert stranger.get(f"/api/workouts/{workout.id}/").status_code == 404
    assert stranger.get(f"/api/sessions/{session['id']}/").status_code == 404
    assert stranger.get("/api/workouts/").data["count"] == 0


def test_reorder(api, workout, make_exercise):
    url = f"/api/workouts/{workout.id}/"
    for name in ("A", "B", "C"):
        api.post(f"{url}exercises/", {"exercise": make_exercise(name)["id"]})
    ids = [row["id"] for row in api.get(url).data["exercises"]]
    wanted = [ids[2], ids[0], ids[1]]
    assert api.post(f"{url}reorder/", {"order": wanted}, format="json").status_code == 200
    assert [row["id"] for row in api.get(url).data["exercises"]] == wanted
    assert api.post(f"{url}reorder/", {"order": wanted[:2]}, format="json").status_code == 400


def test_list_counts(api, workout, session):
    row = api.get("/api/workouts/").data["results"][0]
    assert (row["exercise_count"], row["session_count"]) == (1, 1)
    assert api.get("/api/sessions/").data["results"][0]["exercise_count"] == 1


def test_lists_use_a_fixed_number_of_queries(api, user, django_assert_max_num_queries):
    for i in range(10):
        Workout.objects.create(user=user, name=str(i))
    with django_assert_max_num_queries(3):
        api.get("/api/workouts/")


def test_previous_shows_the_heaviest_working_set(api, workout, session):
    sets = session["exercises"][0]["sets"]
    for row, data in zip(
        sets,
        (
            {"weight_kg": 100, "reps": 1, "completed": True, "is_warmup": True},
            {"weight_kg": 60, "reps": 8, "completed": True},
            {"weight_kg": 70, "reps": 5},  # never completed
        ),
    ):
        api.patch(f"{sets_url(session)}{row['id']}/", data, format="json")
    later = api.post(f"/api/workouts/{workout.id}/start-session/", {"performed_at": "2027-01-03"}).data

    previous = api.get(f"/api/sessions/{later['id']}/previous/").data
    row = previous[str(session["exercises"][0]["exercise"])]
    assert (row["weight_kg"], row["reps"]) == (60, 8)
    assert api.get(f"/api/sessions/{session['id']}/previous/").data == {}

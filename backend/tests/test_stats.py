from datetime import date

import pytest

from apps.muscles.models import Exercise, ExerciseMuscle
from apps.stats.services import estimated_one_rep_max, training_level, week_streak
from apps.workouts.models import ExerciseSet, SessionExercise, WorkoutSession

TODAY = date(2027, 1, 15)  # a Friday


@pytest.fixture
def bench(user, muscles):
    exercise = Exercise.objects.create(user=user, name="Bench")
    ExerciseMuscle.objects.create(exercise=exercise, muscle=muscles["chest"], activation_percent=100)
    ExerciseMuscle.objects.create(exercise=exercise, muscle=muscles["triceps"], activation_percent=40)
    return exercise


def log(user, exercise, day, sets, completed=True):
    """sets: (weight, reps) pairs, with optional field overrides as third item."""
    session = WorkoutSession.objects.create(user=user, performed_at=day, completed=completed)
    row = SessionExercise.objects.create(session=session, exercise=exercise)
    for number, (weight, reps, *extra) in enumerate(sets, start=1):
        fields = {"completed": True, **(extra[0] if extra else {})}
        ExerciseSet.objects.create(
            session_exercise=row, set_number=number, weight_kg=weight, reps=reps, **fields
        )


def muscle_stats(client, **query):
    response = client.get("/api/stats/muscles/", {"today": TODAY.isoformat(), **query})
    assert response.status_code == 200
    return {row["slug"]: row for row in response.data}


@pytest.mark.parametrize(
    "sets, level",
    [(0, 0), (0.2, 1), (3.9, 1), (4, 2), (9.9, 2), (10, 3), (19.9, 3), (20, 4), (50, 4)],
)
def test_levels(sets, level):
    assert training_level(sets) == level


@pytest.mark.parametrize(
    "weight, reps, expected",
    [(100, 1, 100), (60, 10, 80), (100, 12, 140), (100, 13, None), (0, 5, None), (None, 5, None)],
)
def test_one_rep_max(weight, reps, expected):
    result = estimated_one_rep_max(weight, reps)
    assert result == (None if expected is None else pytest.approx(expected))


def test_sets_are_weighted_by_activation(api, user, bench, muscles):
    log(user, bench, date(2027, 1, 14), [
        *[(60, 8)] * 4,
        (20, 15, {"is_warmup": True}),
        (60, 8, {"completed": False}),
    ])
    stats = muscle_stats(api)
    chest = stats[muscles["chest"].slug]
    triceps = stats[muscles["triceps"].slug]
    biceps = stats[muscles["biceps"].slug]
    assert (chest["weekly_sets"], chest["level"]) == (4, 2)
    assert (triceps["weekly_sets"], triceps["level"]) == (1.6, 1)
    assert (biceps["weekly_sets"], biceps["level"], biceps["last_trained"]) == (0, 0, None)


def test_range_edges_and_weekly_average(api, user, bench, muscles):
    slug = muscles["chest"].slug
    log(user, bench, date(2027, 1, 9), [(60, 8)] * 4)  # first day of the 7-day range
    log(user, bench, date(2027, 1, 8), [(60, 8)] * 4)  # one day too old for it
    log(user, bench, date(2027, 1, 16), [(60, 8)] * 4)  # in the future
    assert muscle_stats(api)[slug]["weekly_sets"] == 4
    assert muscle_stats(api, days=28)[slug]["weekly_sets"] == 2  # 8 sets / 4 weeks
    assert muscle_stats(api)[slug]["last_trained"] == "2027-01-09"


def test_other_users_sets_never_count(api, other, bench, muscles):
    log(other, bench, TODAY, [(60, 8)] * 4)
    assert muscle_stats(api)[muscles["chest"].slug]["weekly_sets"] == 0


def test_bad_range_is_rejected(api):
    assert api.get("/api/stats/muscles/?days=9999").status_code == 400
    assert api.get("/api/stats/muscles/?today=soon").status_code == 400


def test_exercise_progress(api, user, bench):
    log(user, bench, date(2027, 1, 12), [(70, 3), (60, 10)])
    log(user, bench, date(2027, 1, 5), [(50, 10)])
    data = api.get(f"/api/stats/exercises/{bench.id}/?today={TODAY}").data
    assert [row["performed_at"] for row in data] == ["2027-01-05", "2027-01-12"]
    assert data[1]["best_set"] == {"weight_kg": 70, "reps": 3}
    assert data[1]["estimated_1rm"] == 80  # 60 × 10 beats 70 × 3 (77)
    assert data[1]["volume_kg"] == 810


def test_progress_of_another_users_exercise_is_hidden(client_for, other, bench):
    assert client_for(other).get(f"/api/stats/exercises/{bench.id}/").status_code == 404


def test_week_streak():
    weeks = [date(2027, 1, 6), date(2026, 12, 30), date(2026, 12, 9)]
    assert week_streak(weeks, TODAY) == 2  # this week is still open
    assert week_streak([*weeks, TODAY], TODAY) == 3
    assert week_streak([date(2026, 12, 30)], TODAY) == 0
    assert week_streak([], TODAY) == 0


def test_summary(api, user, bench):
    log(user, bench, date(2026, 12, 1), [(50, 10)])
    log(user, bench, date(2027, 1, 7), [(60, 10)])
    log(user, bench, date(2027, 1, 12), [(40, 10)])
    log(user, bench, date(2027, 1, 13), [(40, 10)], completed=False)
    data = api.get(f"/api/stats/summary/?today={TODAY}").data
    assert data["sessions_this_week"] == 1
    assert data["week_streak"] == 2
    [record] = data["records"]
    assert (record["exercise_name"], record["estimated_1rm"]) == ("Bench", 80)
    assert record["improvement_kg"] == pytest.approx(13.3)

from io import StringIO

from django.core.management import call_command

from apps.accounts.models import User
from apps.workouts.models import WorkoutSession


def test_demo_account_is_created_once(db, client_for):
    call_command("seed_demo", stdout=StringIO())
    call_command("seed_demo", stdout=StringIO())
    assert WorkoutSession.objects.count() == 24

    client = client_for(User.objects.get())
    levels = {row["level"] for row in client.get("/api/stats/muscles/").data}
    assert {0, 1, 2} <= levels
    assert client.get("/api/stats/summary/").data["week_streak"] >= 7

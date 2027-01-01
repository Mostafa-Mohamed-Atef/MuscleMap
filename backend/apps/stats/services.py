"""
Training statistics, calculated from logged sets. Nothing is stored.

Only completed sets that are not warm-ups count ("working sets").
"""

from collections import defaultdict
from datetime import timedelta

from django.db.models import F, Max, Q, Sum

from apps.muscles.models import Muscle
from apps.workouts.models import ExerciseSet, WorkoutSession

# Weekly sets at which a muscle reaches level 2, 3 and 4. A common rule of
# thumb, not medical advice.
LEVEL_STARTS = (4, 10, 20)
MAX_REPS_FOR_ESTIMATE = 12
RECORD_DAYS = 28


def training_level(weekly_sets):
    """0 = not trained, 4 = very high."""
    if weekly_sets <= 0:
        return 0
    return 1 + sum(weekly_sets >= start for start in LEVEL_STARTS)


def estimated_one_rep_max(weight, reps):
    """
    Epley formula: weight × (1 + reps / 30).
    Returns None where it does not apply: no weight, or more than 12 reps.
    """
    if not weight or not reps or reps > MAX_REPS_FOR_ESTIMATE:
        return None
    if reps == 1:
        return float(weight)
    return float(weight) * (1 + reps / 30)


def working_sets(user, today):
    return ExerciseSet.objects.filter(
        session_exercise__session__user=user,
        session_exercise__session__performed_at__lte=today,
        completed=True,
        is_warmup=False,
    )


def muscle_stats(user, days, today):
    """
    Weekly effective sets per muscle over the last `days` days.
    One set adds its muscle's activation share: 4 sets at 40% = 1.6 sets.
    """
    first_day = today - timedelta(days=days - 1)
    targets = "session_exercise__exercise__muscle_targets__"
    totals = {
        row["muscle"]: row
        for row in working_sets(user, today)
        .values(muscle=F(targets + "muscle"))
        .annotate(
            activation=Sum(
                targets + "activation_percent",
                filter=Q(session_exercise__session__performed_at__gte=first_day),
            ),
            last_trained=Max("session_exercise__session__performed_at"),
        )
    }

    result = []
    for muscle in Muscle.objects.select_related("muscle_group"):
        total = totals.get(muscle.pk, {})
        weekly_sets = (total.get("activation") or 0) / 100 / (days / 7)
        result.append(
            {
                "slug": muscle.slug,
                "name": muscle.name,
                "svg_id": muscle.svg_id,
                "body_side": muscle.body_side,
                "muscle_group": muscle.muscle_group.name,
                "weekly_sets": round(weekly_sets, 1),
                "level": training_level(weekly_sets),
                "last_trained": total.get("last_trained"),
            }
        )
    return result


def exercise_progress(user, exercise, today):
    """One entry per session, oldest first."""
    rows = (
        working_sets(user, today)
        .filter(session_exercise__exercise=exercise, reps__gt=0)
        .order_by(
            "session_exercise__session__performed_at",
            "session_exercise__session__created_at",
        )
        .values_list(
            "session_exercise__session_id",
            "session_exercise__session__performed_at",
            "weight_kg",
            "reps",
        )
    )
    sessions = {}
    for session_id, performed_at, weight, reps in rows:
        entry = sessions.setdefault(
            session_id, {"session": session_id, "performed_at": performed_at, "sets": []}
        )
        entry["sets"].append((float(weight or 0), reps))

    progress = []
    for entry in sessions.values():
        sets = entry.pop("sets")
        estimates = [e for e in (estimated_one_rep_max(*s) for s in sets) if e]
        weight, reps = max(sets)  # heaviest set, then most reps
        progress.append(
            {
                **entry,
                "best_set": {"weight_kg": weight, "reps": reps},
                "estimated_1rm": round(max(estimates), 1) if estimates else None,
                "volume_kg": round(sum(w * r for w, r in sets), 1),
            }
        )
    return progress


def week_streak(dates, today):
    """
    Number of weeks in a row with a session. A current week without a session
    yet does not break the streak.
    """
    weeks = {day - timedelta(days=day.weekday()) for day in dates}
    week = today - timedelta(days=today.weekday())
    if week not in weeks:
        week -= timedelta(days=7)
    streak = 0
    while week in weeks:
        streak += 1
        week -= timedelta(days=7)
    return streak


def recent_records(user, today):
    """
    Sessions of the last 28 days that beat every earlier estimated 1RM of the
    same exercise. The first session of an exercise is a start, not a record.
    """
    rows = (
        working_sets(user, today)
        .filter(reps__gt=0, weight_kg__gt=0)
        .values_list(
            "session_exercise__exercise_id",
            "session_exercise__exercise__name",
            "session_exercise__session__performed_at",
            "weight_kg",
            "reps",
        )
    )
    best_per_day = defaultdict(dict)
    for exercise_id, name, day, weight, reps in rows:
        estimate = estimated_one_rep_max(weight, reps)
        if estimate:
            days = best_per_day[exercise_id, name]
            days[day] = max(days.get(day, 0), estimate)

    first_day = today - timedelta(days=RECORD_DAYS - 1)
    records = []
    for (exercise_id, name), days in best_per_day.items():
        best = None
        for day, estimate in sorted(days.items()):
            if best is not None and estimate > best and day >= first_day:
                records.append(
                    {
                        "exercise": exercise_id,
                        "exercise_name": name,
                        "performed_at": day,
                        "estimated_1rm": round(estimate, 1),
                        "improvement_kg": round(estimate - best, 1),
                    }
                )
            best = max(best or 0, estimate)
    return sorted(records, key=lambda record: record["performed_at"], reverse=True)


def summary(user, today):
    dates = list(
        WorkoutSession.objects.filter(
            user=user, completed=True, performed_at__lte=today
        ).values_list("performed_at", flat=True)
    )
    monday = today - timedelta(days=today.weekday())
    return {
        "sessions_this_week": sum(day >= monday for day in dates),
        "week_streak": week_streak(dates, today),
        "records": recent_records(user, today),
    }

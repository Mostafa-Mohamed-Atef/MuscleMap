"""
Built-in muscles and exercises.

svg_id values are the region names used by react-body-highlighter, and
body_side says which view (front/back) shows the muscle.
"""

MUSCLE_DATA = [
    {
        "name": "Chest",
        "slug": "chest",
        "description": "Pectoral muscles covering the front of the upper torso.",
        "display_order": 1,
        "muscles": [
            {"name": "Pectoralis Major", "slug": "pectoralis-major", "svg_id": "chest", "body_side": "front",
             "description": "Large fan-shaped muscle of the chest, responsible for pushing movements."},
        ],
    },
    {
        "name": "Back",
        "slug": "back",
        "description": "Muscles of the posterior torso.",
        "display_order": 2,
        "muscles": [
            {"name": "Trapezius", "slug": "trapezius", "svg_id": "trapezius", "body_side": "back",
             "description": "Large triangular muscle extending from the skull to the mid-back."},
            {"name": "Latissimus Dorsi", "slug": "latissimus-dorsi", "svg_id": "upper-back", "body_side": "back",
             "description": "Broad muscle of the back, responsible for pulling movements."},
            {"name": "Lower Back", "slug": "lower-back", "svg_id": "lower-back", "body_side": "back",
             "description": "Erector spinae group in the lumbar region."},
        ],
    },
    {
        "name": "Shoulders",
        "slug": "shoulders",
        "description": "Deltoid muscles and rotator cuff.",
        "display_order": 3,
        "muscles": [
            {"name": "Front Deltoids", "slug": "front-deltoids", "svg_id": "front-deltoids", "body_side": "front",
             "description": "Anterior head of the deltoid, involved in forward arm movements."},
            {"name": "Back Deltoids", "slug": "back-deltoids", "svg_id": "back-deltoids", "body_side": "back",
             "description": "Posterior head of the deltoid, involved in rearward arm movements."},
        ],
    },
    {
        "name": "Arms",
        "slug": "arms",
        "description": "Upper arm and forearm muscles.",
        "display_order": 4,
        "muscles": [
            {"name": "Biceps", "slug": "biceps", "svg_id": "biceps", "body_side": "front",
             "description": "Two-headed muscle on the front of the upper arm."},
            {"name": "Triceps", "slug": "triceps", "svg_id": "triceps", "body_side": "back",
             "description": "Three-headed muscle on the back of the upper arm."},
            {"name": "Forearms", "slug": "forearms", "svg_id": "forearm", "body_side": "front",
             "description": "Muscles of the forearm controlling wrist and grip."},
        ],
    },
    {
        "name": "Core",
        "slug": "core",
        "description": "Abdominal and oblique muscles.",
        "display_order": 5,
        "muscles": [
            {"name": "Abdominals", "slug": "abdominals", "svg_id": "abs", "body_side": "front",
             "description": "Rectus abdominis — the 'six-pack' muscle."},
            {"name": "Obliques", "slug": "obliques", "svg_id": "obliques", "body_side": "front",
             "description": "Side abdominal muscles for rotation and lateral flexion."},
        ],
    },
    {
        "name": "Legs",
        "slug": "legs",
        "description": "Upper and lower leg muscles.",
        "display_order": 6,
        "muscles": [
            {"name": "Quadriceps", "slug": "quadriceps", "svg_id": "quadriceps", "body_side": "front",
             "description": "Four-headed muscle on the front of the thigh."},
            {"name": "Hamstrings", "slug": "hamstrings", "svg_id": "hamstring", "body_side": "back",
             "description": "Muscles on the back of the thigh."},
            {"name": "Calves", "slug": "calves", "svg_id": "calves", "body_side": "back",
             "description": "Gastrocnemius and soleus muscles of the lower leg."},
            {"name": "Adductors", "slug": "adductors", "svg_id": "adductor", "body_side": "front",
             "description": "Inner thigh muscles responsible for leg adduction."},
            {"name": "Abductors", "slug": "abductors", "svg_id": "abductors", "body_side": "back",
             "description": "Outer hip/thigh muscles responsible for leg abduction."},
        ],
    },
    {
        "name": "Glutes",
        "slug": "glutes",
        "description": "Gluteal muscles of the hip.",
        "display_order": 7,
        "muscles": [
            {"name": "Gluteus Maximus", "slug": "gluteus-maximus", "svg_id": "gluteal", "body_side": "back",
             "description": "Largest muscle in the body, primary hip extensor."},
        ],
    },
]

# Exercise name -> estimated share of a set that each muscle receives.
# These are rough training estimates, not EMG measurements.
EXERCISE_DATA = {
    # Chest
    "Barbell Bench Press": {"pectoralis-major": 100, "triceps": 50, "front-deltoids": 50},
    "Incline Dumbbell Press": {"pectoralis-major": 100, "front-deltoids": 60, "triceps": 40},
    "Dumbbell Bench Press": {"pectoralis-major": 100, "triceps": 40, "front-deltoids": 50},
    "Cable Fly": {"pectoralis-major": 100, "front-deltoids": 30},
    "Push-Up": {"pectoralis-major": 90, "triceps": 50, "front-deltoids": 40, "abdominals": 20},
    "Chest Dip": {"pectoralis-major": 90, "triceps": 70, "front-deltoids": 40},
    # Back
    "Pull-Up": {"latissimus-dorsi": 100, "biceps": 50, "back-deltoids": 30, "forearms": 30},
    "Lat Pulldown": {"latissimus-dorsi": 100, "biceps": 50, "back-deltoids": 30},
    "Barbell Row": {"latissimus-dorsi": 100, "trapezius": 60, "biceps": 50, "back-deltoids": 50, "lower-back": 30},
    "Seated Cable Row": {"latissimus-dorsi": 100, "trapezius": 60, "biceps": 50, "back-deltoids": 40},
    "One-Arm Dumbbell Row": {"latissimus-dorsi": 100, "biceps": 50, "back-deltoids": 40, "trapezius": 40},
    "Barbell Shrug": {"trapezius": 100, "forearms": 40},
    "Back Extension": {"lower-back": 100, "gluteus-maximus": 50, "hamstrings": 50},
    # Shoulders
    "Overhead Press": {"front-deltoids": 100, "triceps": 50, "trapezius": 30, "abdominals": 20},
    "Dumbbell Shoulder Press": {"front-deltoids": 100, "triceps": 50},
    "Lateral Raise": {"front-deltoids": 80, "back-deltoids": 40, "trapezius": 30},
    "Face Pull": {"back-deltoids": 100, "trapezius": 60},
    "Reverse Fly": {"back-deltoids": 100, "trapezius": 50},
    # Arms
    "Barbell Curl": {"biceps": 100, "forearms": 40},
    "Dumbbell Curl": {"biceps": 100, "forearms": 30},
    "Hammer Curl": {"biceps": 80, "forearms": 70},
    "Triceps Pushdown": {"triceps": 100},
    "Overhead Triceps Extension": {"triceps": 100},
    "Close-Grip Bench Press": {"triceps": 100, "pectoralis-major": 60, "front-deltoids": 40},
    "Wrist Curl": {"forearms": 100},
    # Core
    "Crunch": {"abdominals": 100, "obliques": 30},
    "Plank": {"abdominals": 100, "obliques": 50, "lower-back": 20},
    "Hanging Leg Raise": {"abdominals": 100, "obliques": 40, "forearms": 20},
    "Russian Twist": {"obliques": 100, "abdominals": 60},
    # Legs and glutes
    "Back Squat": {"quadriceps": 100, "gluteus-maximus": 70, "adductors": 40, "lower-back": 30, "hamstrings": 30},
    "Front Squat": {"quadriceps": 100, "gluteus-maximus": 60, "abdominals": 30},
    "Leg Press": {"quadriceps": 100, "gluteus-maximus": 50, "adductors": 30},
    "Walking Lunge": {"quadriceps": 90, "gluteus-maximus": 80, "hamstrings": 40, "adductors": 30},
    "Leg Extension": {"quadriceps": 100},
    "Leg Curl": {"hamstrings": 100, "calves": 20},
    "Romanian Deadlift": {"hamstrings": 100, "gluteus-maximus": 80, "lower-back": 50, "forearms": 30},
    "Deadlift": {"lower-back": 90, "gluteus-maximus": 90, "hamstrings": 80, "trapezius": 50, "quadriceps": 40, "forearms": 40},
    "Hip Thrust": {"gluteus-maximus": 100, "hamstrings": 40},
    "Hip Abduction": {"abductors": 100, "gluteus-maximus": 40},
    "Hip Adduction": {"adductors": 100},
    "Standing Calf Raise": {"calves": 100},
}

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

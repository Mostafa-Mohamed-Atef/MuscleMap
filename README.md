# MuscleMap

**A workout tracker that shows which muscles you trained.** Log your sets, and a body map colours each muscle by how much work it got this week.

Built with Django REST Framework, PostgreSQL, React and TypeScript.

![The body map: choosing the chest, then the hamstrings on the back view, shows their weekly sets and matching exercises](docs/heatmap.gif)

## Features

- **Training heatmap:** front and back body map for the last 7 or 28 days, with the muscles you missed
- **Progress:** estimated one-rep max and volume charts per exercise, new records, week streak
- **Workout logging:** warm-up sets, "last time: 60 kg × 8" hints, values saved automatically
- **Exercise library:** 41 built-in exercises, plus your own in any language
- **Lasting history:** past sessions keep their sets when you delete an exercise or workout

## Screenshots

| Progress of one exercise | Logging a session |
|---|---|
| ![One-rep max and volume charts for the back squat](docs/progress.png) | ![A push day session with two completed bench press sets](docs/session.png) |

<details>
<summary>On a phone</summary>

<img src="docs/phone.png" width="600" alt="The body map and a workout session on a phone screen">

</details>

The pictures show the sample data of the demo account.

## Quick start

You need [Docker](https://docs.docker.com/get-docker/).

```bash
git clone https://github.com/Mostafa-Mohamed-Atef/MuscleMap.git
cd MuscleMap
docker compose up --build
```

Open <http://localhost:8080> and sign in with the demo account, which has eight weeks of sample training:

| Email | Password |
|---|---|
| `demo@example.com` | `demo-musclemap` |

The API documentation is at <http://localhost:8080/api/docs/>.

## How the heatmap works

Each exercise lists the muscles it trains, with an estimated share of the effort. A set counts for a muscle by that share:

> 4 sets of bench press, where triceps get 50% = **2 effective sets** for triceps

Only completed sets count, and warm-ups do not. The total is averaged per week:

| Level | Not trained | Low | Moderate | High | Very high |
|---|---|---|---|---|---|
| Sets per week | 0 | under 4 | 4–9 | 10–19 | 20+ |

The one-rep max uses the Epley formula, `weight × (1 + reps / 30)`, for sets of 2 to 12 reps. A single rep counts as its own weight.

The shares and levels are rules of thumb, not measurements or medical advice.

## Architecture

```mermaid
flowchart LR
    B[Browser] --> N[nginx]
    N -->|pages| R[React build]
    N -->|/api| G[Django + gunicorn]
    G --> P[(PostgreSQL)]
```

```
backend/apps/
  accounts/   users, cookie login
  muscles/    muscles, exercises, built-in library
  workouts/   workout plans, sessions, sets
  stats/      heatmap and progress calculations
frontend/src/
  pages/  components/  api/  lib/
```

### Design decisions

- **Login tokens are in HttpOnly cookies**, so scripts cannot read them. Browsers send cookies automatically, so every change also needs a CSRF token. nginx serves the site and the API from one address, which keeps the cookies simple.
- **Statistics are calculated, not stored.** They can never disagree with the logged sets, and one person's data is small enough to add up on each request.
- **Used exercises are archived, not deleted.** The database refuses to delete an exercise that a session refers to.
- **Order and set numbers are assigned under a row lock**, so two requests at once cannot take the same position.

## Development

Hot reload at <http://localhost:5173>:

```bash
docker compose -f docker-compose.dev.yml up --build
```

Run the checks:

```bash
# in backend/, after: pip install -r requirements/development.txt
pytest          # SQLite by default, PostgreSQL when DB_HOST is set
ruff check .

# in frontend/, after: npm ci
npm run lint
npm test
npm run build
npm run test:e2e   # needs the app running, and: npx playwright install chromium
```

GitHub Actions runs all of these, with the backend tests on PostgreSQL.

To run it on a real server, copy `.env.example` to `.env`, set every value, and serve it over HTTPS.

## Limitations

- No password reset or email confirmation
- Weights are in kilograms only
- Hip abductors appear only in the muscle list, because the drawing has no region for them
- The login limit is counted in one server process; running several needs a shared cache

## License

[MIT](LICENSE)

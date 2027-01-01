#!/bin/sh
set -e

python manage.py migrate --noinput
python manage.py seed_library
if [ "$SEED_DEMO" = "1" ]; then
    python manage.py seed_demo
fi

# One process with threads, so the login limit is counted in one place
exec gunicorn config.wsgi --bind 0.0.0.0:8000 --workers 1 --threads 8

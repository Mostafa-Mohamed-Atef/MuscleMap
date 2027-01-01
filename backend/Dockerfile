FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Install system dependencies for psycopg
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev gcc && \
    rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements/ requirements/
RUN pip install --no-cache-dir -r requirements/development.txt

# Copy project
COPY . .

EXPOSE 8000

# Run migrations, seed data, then start the dev server
CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py seed_library && python manage.py runserver 0.0.0.0:8000"]

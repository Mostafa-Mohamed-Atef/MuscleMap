FROM python:3.14-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

# "production" or "development"
ARG REQUIREMENTS=production
COPY requirements/ requirements/
RUN pip install --no-cache-dir -r requirements/${REQUIREMENTS}.txt

COPY . .
ENV DJANGO_SETTINGS_MODULE=config.settings.production
# The key is only needed to load the settings; it is not kept in the image
RUN SECRET_KEY=build-only python manage.py collectstatic --noinput

RUN useradd --create-home app
USER app
EXPOSE 8000
CMD ["sh", "start.sh"]

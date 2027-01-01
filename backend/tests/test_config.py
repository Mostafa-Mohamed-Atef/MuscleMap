import os
import subprocess
import sys
from io import StringIO

from django.core.management import call_command


def load_production(**env):
    """Load the production settings in a new process, as a server would."""
    clean = {k: v for k, v in os.environ.items() if k not in ("SECRET_KEY", "HTTPS_ONLY")}
    return subprocess.run(
        [sys.executable, "-c", "from config.settings import production as p; "
         "print(p.DEBUG, p.SECURE_SSL_REDIRECT, p.SIMPLE_JWT['AUTH_COOKIE_SECURE'])"],
        env={**clean, **env}, capture_output=True, text=True,
    )


def test_production_needs_a_secret_key():
    result = load_production()
    assert result.returncode != 0
    assert "SECRET_KEY not found" in result.stderr


def test_production_is_secure_unless_told_otherwise():
    assert load_production(SECRET_KEY="x").stdout.split() == ["False", "True", "True"]
    assert load_production(SECRET_KEY="x", HTTPS_ONLY="false").stdout.split() == ["False", "False", "False"]


def test_api_docs_cover_every_endpoint(client):
    call_command("spectacular", "--validate", "--fail-on-warn", stdout=StringIO())
    assert client.get("/api/docs/").status_code == 200

import { md } from '../md';
import type { ProjectBrief } from '../types';

const project: ProjectBrief = {
  id: 'p6-project',
  title: 'Ship the Task API',
  tagline: 'Turn your Phase 4 Task Manager API into a production-grade service: packaged, tested, containerized, deployed by CI and documented for on-call.',
  description: md`
    In Phase 4 you built a Task Manager REST API with FastAPI. It works on your Mac. Now make it
    work **everywhere, every time** - the way a professional team would ship it.

    You will not add many features. Instead you add everything around the code that lets a team
    trust it: a proper package, strict quality gates, a fast test suite with enforced coverage,
    structured logs, environment-based configuration, a small and secure Docker image, a CI/CD
    pipeline that deploys every green commit on \`main\`, and the documentation an on-call engineer
    needs at 3 a.m.

    This is the project to show in interviews: a recruiter sees badges, a live URL and a clean
    README; an engineer sees the pipeline, the tests and the runbook.

    Target layout:

    \`\`\`text
    taskapi/
      .github/workflows/ci.yml
      src/taskapi/
        __init__.py   __main__.py   main.py
        settings.py   logging.py    routes/   repo.py
      tests/
        conftest.py   unit/   api/
      Dockerfile   .dockerignore   compose.yaml
      pyproject.toml   requirements.lock   requirements-dev.lock
      .env.example   .pre-commit-config.yaml
      README.md   RUNBOOK.md
    \`\`\`
  `,
  stack: [
    'Python 3.12',
    'FastAPI + uvicorn',
    'pyproject.toml + pip-tools or uv',
    'pytest, pytest-cov, unittest.mock',
    'ruff, mypy, pre-commit',
    'pydantic-settings, logging (JSON)',
    'Docker, docker compose, PostgreSQL',
    'GitHub Actions, GitHub Container Registry',
    'Render, Fly.io or Google Cloud Run',
  ],
  skills: [
    'Packaging with the src layout and pyproject.toml',
    'Reproducible installs with lock files',
    'Professional pytest: fixtures, parametrize, mocks, coverage gates',
    'Static quality gates: ruff, black-style formatting, mypy strict',
    'Twelve-factor configuration and secret hygiene',
    'Structured logging with correlation ids',
    'Production Dockerfiles and docker compose',
    'CI/CD pipelines with GitHub Actions and branch protection',
    'Deploying, health checks, rollbacks and runbooks',
  ],
  milestones: [
    {
      id: 'p6-project-m1',
      title: 'Package it properly',
      detail: md`
        - Create a branch and move the code into a **src layout**: \`src/taskapi/\` with \`__init__.py\`,
          tests in \`tests/\`. Use absolute imports (\`from taskapi.models import Task\`).
        - Write \`pyproject.toml\`: name, version \`0.1.0\`, \`requires-python = ">=3.12"\`, runtime
          dependencies as ranges, and a \`dev\` extra (pytest, pytest-cov, ruff, mypy, pre-commit).
        - Add \`src/taskapi/__main__.py\` so \`python -m taskapi\` starts uvicorn with host and port from
          settings, and a console script \`taskapi = "taskapi.__main__:main"\`.
        - Generate **lock files** (\`pip-compile\` to \`requirements.lock\` / \`requirements-dev.lock\`, or
          \`uv lock\`) and commit them.
        - Verify in a fresh venv: \`pip install -r requirements-dev.lock && pip install -e .\` and
          \`pytest\` still pass. Commit: \`build: adopt src layout and pyproject.toml\`.
      `,
    },
    {
      id: 'p6-project-m2',
      title: 'Quality gates: ruff, mypy, pre-commit',
      detail: md`
        - Configure \`[tool.ruff]\` (line length, \`select = ["E", "W", "F", "I", "B", "UP", "SIM"]\`) and
          \`[tool.mypy] strict = true\` in pyproject.toml.
        - Run \`ruff format .\`, then \`ruff check --fix .\`, then fix the rest by hand. Make it a separate
          formatting-only commit so later diffs stay readable.
        - Add type hints until \`mypy src\` reports zero errors. Handle every \`X | None\` properly
          (e.g. raise a 404 when a task is not found) instead of silencing mypy.
        - Add \`.pre-commit-config.yaml\` with the ruff hooks, run \`pre-commit install\` and
          \`pre-commit run --all-files\`.
      `,
    },
    {
      id: 'p6-project-m3',
      title: 'A test suite you can trust',
      detail: md`
        - Split tests into \`tests/unit\` (pure logic, no I/O) and \`tests/api\` (FastAPI \`TestClient\`).
        - Shared fixtures in \`conftest.py\`: an app wired to a fresh in-memory or SQLite test database per test
          (yield fixture with teardown), and a client fixture. Override dependencies with
          \`app.dependency_overrides\` instead of patching.
        - Use \`@pytest.mark.parametrize\` for validation cases (empty title, too long, bad dates) and
          \`pytest.raises\` for domain errors. Inject a clock wherever "now" matters.
        - Mock anything external (email, webhooks) with \`unittest.mock\` and assert on the calls.
        - Enforce coverage in config: \`addopts = "--cov=taskapi --cov-branch --cov-report=term-missing --cov-fail-under=85"\`.
          Read the "Missing" column and test the important gaps, not just easy lines.
      `,
    },
    {
      id: 'p6-project-m4',
      title: 'Configuration, logging and health',
      detail: md`
        - \`settings.py\`: a pydantic-settings \`Settings\` class (database URL, log level, port, CORS
          origins, debug). Fail fast with a clear message if something is missing or invalid.
        - Commit a \`.env.example\` listing every variable; keep \`.env\` in \`.gitignore\`.
          Search your history for secrets (\`git log -p | grep -i secret\`) and rotate anything you find.
        - \`logging.py\`: configure logging once at startup - JSON lines to stdout with timestamp, level,
          logger, message and \`request_id\`. Replace every \`print\`.
        - Middleware that reads or creates \`X-Request-ID\`, stores it in a \`ContextVar\`, adds it to every
          log line and returns it in the response.
        - \`GET /health\` (liveness, no dependencies) and \`GET /ready\` (checks the database, 503 when it is
          down), each with tests.
      `,
    },
    {
      id: 'p6-project-m5',
      title: 'Containerize it',
      detail: md`
        - Write a **multi-stage Dockerfile** on \`python:3.12-slim\`: install the locked dependencies before
          copying \`src/\` (layer caching), run as a **non-root** user, set \`PYTHONUNBUFFERED=1\`, and use an
          exec-form \`CMD\` (\`python -m taskapi\`) that listens on \`0.0.0.0:$PORT\`.
        - Add a \`.dockerignore\` (\`.git\`, \`.venv\`, caches, \`.env\`, \`tests\`).
        - Check the size with \`docker images\` (aim for under 300 MB) and run it:
          \`docker run --rm -p 8000:8000 --env-file .env taskapi:dev\`.
        - \`compose.yaml\` for local development: the API plus PostgreSQL with a named volume, a
          \`pg_isready\` healthcheck and \`depends_on: condition: service_healthy\`.
          \`docker compose up --build\` must give a working API from a fresh clone.
      `,
    },
    {
      id: 'p6-project-m6',
      title: 'CI with GitHub Actions',
      detail: md`
        - \`.github/workflows/ci.yml\` triggered on pull requests and pushes to \`main\`, with jobs:
          **lint** (\`ruff check\`, \`ruff format --check\`), **typecheck** (\`mypy src\`), **test**
          (pytest with the coverage gate, pip cache keyed on the lock file) and **build** (\`needs\` the
          others; builds the Docker image, pushes to GHCR tagged with the commit SHA only on \`main\`).
        - Quote Python versions in YAML. Give each job the least \`permissions\` it needs.
        - Protect \`main\` with a ruleset: pull request required, the CI jobs as required status checks,
          no force pushes. From now on, every change goes through a PR.
        - Add a CI status badge to the README.
      `,
    },
    {
      id: 'p6-project-m7',
      title: 'Deploy, document and operate',
      detail: md`
        - Create the service on Render, Fly.io or Cloud Run (free tier) with the health check path
          \`/health\` and secrets set in the platform, never in the repo.
        - Add a **deploy** job that runs only on pushes to \`main\` after build succeeds, triggered with a
          secret (Render deploy hook, \`FLY_API_TOKEN\` with \`flyctl deploy\`, or \`gcloud run deploy\`),
          followed by a smoke test: \`curl -fsS https://<your-app>/health\`.
        - Practise a rollback once (deploy a deliberately broken \`/health\`, watch the deploy fail or
          roll back, restore) and write down the exact steps.
        - **README**: badges, one-paragraph pitch, live URL, architecture diagram or bullet overview,
          configuration table, how to run locally (venv) and with Docker, how to test, how deploys work.
        - **RUNBOOK.md**: how to deploy and roll back, where to find logs, how to search by request id,
          what each health endpoint means, and first steps for "high error rate" and "DB unreachable".
      `,
    },
  ],
  acceptance: [
    'A fresh clone runs with `docker compose up --build`, serving the API on localhost:8000 with working `/docs`, `/health` and `/ready`.',
    'Code lives in a `src/taskapi` package configured by `pyproject.toml`; runtime and dev dependencies are separated and lock files are committed; `python -m taskapi` starts the server.',
    '`ruff check .`, `ruff format --check .` and `mypy src` (strict) pass with zero errors and no blanket ignores.',
    'pytest has unit and API tests, uses fixtures and parametrize, mocks external calls, never touches the real network or clock, and enforces >= 85% coverage via `--cov-fail-under=85`.',
    'All configuration comes from environment variables validated at startup; `.env.example` documents every variable and no secret appears anywhere in Git history.',
    'Logs are JSON lines on stdout including level, logger, message and request_id; responses carry `X-Request-ID`.',
    'The Docker image is multi-stage on a slim base, runs as a non-root user, uses an exec-form CMD on `$PORT`, has a `.dockerignore` and is under 300 MB.',
    'GitHub Actions runs lint, type check, tests and image build on every PR; `main` requires these checks; deploys run only from `main` after all checks pass, using GitHub secrets.',
    'The service is live at a public URL with `/health` returning 200; README has a CI badge, architecture overview, local and Docker instructions and a configuration table; RUNBOOK.md covers deploy, rollback, logs and common alerts.',
    'History shows work through pull requests with Conventional Commit messages (e.g. `feat:`, `fix:`, `ci:`, `build:`).',
  ],
  stretch: [
    'Build multi-arch images (linux/amd64 and linux/arm64) with buildx and tag releases with SemVer (`v1.2.0`) in addition to the commit SHA.',
    'Automate releases from Conventional Commits (e.g. release-please) to bump the version and generate a CHANGELOG.',
    'Expose Prometheus metrics (request rate, error rate, latency histogram) at `/metrics` or add OpenTelemetry tracing, and sketch an alert on the error rate.',
    'Add a post-deploy smoke-test job that automatically rolls back when `/health` fails after a deploy.',
    'Enable Dependabot or Renovate for dependency updates and run the test job as a matrix on Python 3.12 and 3.13.',
  ],
};

export default project;

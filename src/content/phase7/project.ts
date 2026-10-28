import { md } from '../md';
import type { ProjectBrief } from '../types';

const project: ProjectBrief = {
  id: 'p7-project',
  title: 'Capstone: Job Application Tracker',
  tagline: 'A deployed, tested, full-stack Python product you use for your own job search - and demo in interviews.',
  description: md`
    Build **Pipeline**, a web app for tracking job applications: companies and roles, stages from
    *applied* to *offer*, notes from each conversation, follow-up reminders, and an analytics page
    that shows where your search is leaking.

    It's the perfect capstone because it is **real**: you'll use it for your own search, it touches
    every skill an employer screens for (API design, data modelling, auth, server-rendered UI,
    testing, Docker, CI/CD, deployment), and it gives you a concrete answer to "tell me about
    something you built" - with a live URL to prove it.

    \`\`\`text
    Browser (Jinja2 pages + HTMX)
        |
    FastAPI app (stateless)  --  routers -> services -> repositories
        |
    PostgreSQL (users, applications, stage_events, notes, reminders)
    \`\`\`

    > Suggested layout: \`app/main.py\` (app factory), \`app/config.py\`, \`app/db.py\`, \`app/models/\`,
    > \`app/schemas/\`, \`app/services/\` (business logic, no HTTP), \`app/routers/\` (\`api.py\`, \`pages.py\`,
    > \`auth.py\`), \`app/templates/\`, \`app/static/\`, \`migrations/\`, \`tests/\`, \`Dockerfile\`,
    > \`docker-compose.yml\`, \`.github/workflows/ci.yml\`.

    Keep the business logic (stage moves, reminders due, analytics) in plain functions that take
    their inputs - including the current time - as arguments. That's what makes them easy to test,
    and it's a design choice worth pointing out in interviews.
  `,
  stack: [
    'Python 3.12',
    'FastAPI',
    'SQLAlchemy 2.0 + Alembic',
    'PostgreSQL',
    'Jinja2 templates (+ optional HTMX)',
    'pytest + FastAPI TestClient',
    'Docker + docker compose',
    'GitHub Actions',
    'Render, Fly.io or Railway (managed Postgres + HTTPS)',
  ],
  skills: [
    'Turning a fuzzy idea into a scoped spec with functional and non-functional requirements',
    'Relational data modelling, including a history table for analytics',
    'Layered FastAPI architecture: routers, services, repositories',
    'Session-based auth with hashed passwords and per-user data isolation',
    'Server-rendered UI with Jinja2 and progressive enhancement with HTMX',
    'Writing pure, testable business logic with injected clocks',
    'A layered pytest suite (unit, API, auth) running against Postgres in CI',
    'Containerising, deploying with CI/CD, and running migrations safely',
    'Documenting architecture and trade-offs, and demoing your work in 2 minutes',
  ],
  milestones: [
    { id: 'p7-m1', title: 'Spec the product and set up the skeleton', detail: md`
      - Write \`docs/SPEC.md\` (one page): who it's for, core flows (add an application, move it
        through stages, add notes, set reminders, view analytics), non-functional goals (works on a
        phone, pages load fast, your data is private), and an explicit **out of scope** list.
      - Sketch the data model: \`users\`, \`applications\` (company, role, url, source, location,
        salary range, applied_at, current stage), \`stage_events\` (application_id, from_stage,
        to_stage, at), \`notes\`, \`reminders\` (due_at, done). Stages: wishlist, applied, screen,
        technical, onsite, offer, rejected, withdrawn.
      - Create the repo and package layout, a virtual environment, \`ruff\` and \`pytest\` config,
        and \`docker-compose.yml\` with Postgres for local development.
      - Add settings loaded from environment variables, an app factory, and \`GET /health\` returning
        \`{"status": "ok"}\` - with its first test. Commit: "Set up project skeleton".
    ` },
    { id: 'p7-m2', title: 'Data model, migrations and the JSON API', detail: md`
      - SQLAlchemy models plus an Alembic migration that creates every table, with foreign keys,
        \`NOT NULL\` where it matters, and indexes on \`(user_id, stage)\` and \`reminders.due_at\`.
      - Pydantic schemas that validate input (stage is an enum, URLs are URLs, dates are dates).
      - A **service layer** with plain functions: \`create_application\`, \`move_stage\` (also writes a
        \`stage_event\`), \`add_note\`, \`create_reminder\`, \`due_reminders(user, now)\`.
      - JSON endpoints under \`/api\`: CRUD for applications (filter by stage, paginate), \`POST
        /api/applications/{id}/stage\`, notes and reminders. Correct status codes: 201, 204, 404, 422.
      - Every query is scoped to the current user. Write a test proving user B gets **404** for
        user A's application (no leaking whether it exists).
    ` },
    { id: 'p7-m3', title: 'Auth and the server-rendered UI', detail: md`
      - Sign up, log in and log out. Hash passwords with argon2 or bcrypt; never store or log them.
        Use a signed, \`HttpOnly\`, \`Secure\`, \`SameSite=Lax\` session cookie, and protect forms against CSRF.
      - Jinja2 templates: a base layout, a **dashboard** grouping applications by stage (with overdue
        reminders on top), an **application page** with a notes timeline and reminders, and
        add/edit forms that re-render with clear validation errors.
      - Optional HTMX: change a stage from a dropdown and add a note without a full page reload
        (\`hx-post\` returns a partial template). The page must still work without JavaScript.
      - Make it usable at phone width; you'll demo it from your phone one day.
      - Tests: sign-up/login/logout flows, pages redirect to login when logged out, and forms
        reject bad input.
    ` },
    { id: 'p7-m4', title: 'Reminders and the analytics page', detail: md`
      - Reminders: a "Follow up in 7 days" button, plus custom dates. The dashboard shows due and
        overdue reminders, computed by \`due_reminders(user, now)\` with \`now\` passed in.
      - Write \`app/services/analytics.py\` as **pure functions** over plain data:
        - applications per stage
        - **response rate** = applications that moved past *applied* (any reply, rejections
          included) / applications submitted
        - stage-to-stage funnel conversion, and median days from applied to first response
      - An \`/analytics\` page showing those numbers in tables plus a simple bar chart (inline SVG
        or a small chart library).
      - Unit-test the analytics with small hand-built datasets, including edge cases: no
        applications, nothing past *applied*, and withdrawn applications.
    ` },
    { id: 'p7-m5', title: 'Test suite, Docker, CI/CD and a public URL', detail: md`
      - Grow the suite to **40+ tests**: services, analytics, API, auth and data isolation. Use
        fixtures for a test database (each test rolled back) and small factory helpers.
      - A \`Dockerfile\`: slim Python base, dependencies installed in their own layer for caching,
        runs as a non-root user, starts with \`uvicorn\`. \`docker compose up\` runs app + Postgres locally.
      - GitHub Actions: on every push and PR, run \`ruff\` and \`pytest\` against a Postgres service
        container and build the image. On \`main\`, deploy - only if everything is green.
      - Deploy to Render, Fly.io or Railway with managed Postgres and HTTPS. Run migrations as a
        release step, configure secrets as environment variables (commit only \`.env.example\`), and
        wire the platform's health check to \`/health\`.
      - Seed a **demo account** with realistic sample data, and check the live site from your phone.
    ` },
    { id: 'p7-m6', title: 'README, architecture, trade-offs and a 2-minute demo', detail: md`
      - README: one-line pitch, **live URL + demo login**, screenshots (dashboard, application page,
        analytics, phone view), features, stack, setup in 3 commands, how to run tests, CI badge.
      - Architecture section: a diagram (GitHub renders Mermaid), the request flow, and the data model.
      - **Trade-offs** you chose and why: server-rendered + HTMX vs a React SPA; sessions vs JWT;
        a \`stage_events\` history table vs only a current-stage column; computing reminders on page
        load vs a background worker; what you would change at 100x the users.
      - A **2-minute demo script** in \`docs/DEMO.md\`:
        - 0:00-0:15 - the problem and who it's for
        - 0:15-1:15 - live: log in as demo, add an application, move it to *screen*, add a note and
          a reminder, open analytics
        - 1:15-1:45 - under the hood: layers, tests in CI, Docker deploy
        - 1:45-2:00 - one trade-off you made and what you'd improve next
      - Rehearse it out loud until it fits in 2 minutes; optionally record it and link the video.
    ` },
    { id: 'p7-m7', title: 'Update your resume and portfolio with this project', detail: md`
      - Write 2-3 impact bullets and run them through your bullet checker from lesson 6: strong
        verb, a metric (tests, response time, users), no "I". Example: "Built a FastAPI + Postgres
        job tracker with 45 pytest tests, CI/CD and Docker deploys; used daily for a 60-application search."
      - Put it at the top of your resume's Projects section with **live** and **repo** links.
      - Pin the repo on GitHub, add it to your profile README and your LinkedIn *Featured* section.
      - Add 2-3 stories from building it to your **story bank**: a tough bug, a trade-off, a deadline.
      - Use the app for your real job search - "I use it myself" is a great interview line - and
        log every application in it.
    ` },
  ],
  acceptance: [
    'The app is live at a public HTTPS URL with a seeded demo account, and the README links both.',
    'Users can sign up, log in and log out; passwords are hashed; every page and API endpoint only exposes the current user\'s data, proven by tests (another user\'s application returns 404).',
    'Users can create, edit and delete applications, move them through stages (each move recorded in a stage history), add notes, and set reminders that appear as due/overdue on the dashboard.',
    'An analytics page shows applications per stage, response rate and stage-to-stage conversion, computed by pure functions with their own unit tests.',
    'The UI is server-rendered with Jinja2, works at phone width, and forms show clear validation errors (HTMX enhancements optional, not required for it to work).',
    'A pytest suite of 40+ tests (services, analytics, API, auth, data isolation) runs in GitHub Actions against Postgres on every push and pull request; main deploys automatically only when CI is green.',
    '`docker compose up` runs the app and database locally; the image runs as a non-root user; configuration comes from environment variables and no secrets are committed.',
    'Database schema changes are managed with Alembic migrations that run as part of deployment.',
    'The README includes screenshots, setup and test instructions, an architecture diagram, a trade-offs section and the 2-minute demo script (or a link to a recorded demo).',
    'The repo has a clean history of small, descriptive commits, passes `ruff`, and the project appears on your resume, pinned on GitHub and on LinkedIn.',
  ],
  stretch: [
    'A background worker (RQ, Celery or APScheduler) that emails a daily digest of due reminders, with idempotent sends so a retry never emails twice.',
    'A drag-and-drop Kanban board (HTMX + SortableJS) for moving applications between stages.',
    'Rate-limit login attempts per IP and per account with the token bucket from the system design lessons.',
    'One-click capture: a bookmarklet or CSV import that creates an application from a job posting URL.',
    'Observability: structured JSON logs, error tracking (e.g. Sentry) and an uptime monitor on `/health`.',
  ],
};

export default project;

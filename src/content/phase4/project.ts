import { md } from '../md';
import type { ProjectBrief } from '../types';

const project: ProjectBrief = {
  id: 'p4-project',
  title: 'Task Manager REST API',
  tagline: 'A secure, tested, documented FastAPI backend with users, tasks and token auth - built the way real teams build services.',
  description: md`
    Build \`task-api\`, a multi-user task manager backend. Users register, log in, and manage **their own**
    tasks: create, read, update, delete, filter, sort and page through them. There is no frontend - the
    product is the API itself, its interactive docs, and a test suite that proves it works.

    It brings together the whole phase: HTTP and REST design, validation with pydantic, a layered
    architecture (routes -> services -> repositories), password hashing and token auth, consistent error
    responses, and pytest with FastAPI's TestClient.

    | Method | Path | Auth | Success |
    | --- | --- | --- | --- |
    | POST | \`/auth/register\` | - | 201 + user (no password fields) |
    | POST | \`/auth/login\` | - | 200 \`{"access_token": ..., "token_type": "bearer"}\` |
    | GET | \`/users/me\` | Bearer | 200 |
    | GET | \`/tasks?status=&priority=&q=&sort=&limit=&offset=\` | Bearer | 200 \`{"items", "total", "limit", "offset"}\` |
    | POST | \`/tasks\` | Bearer | 201 + \`Location\` header |
    | GET | \`/tasks/{task_id}\` | Bearer | 200 |
    | PATCH | \`/tasks/{task_id}\` | Bearer | 200 |
    | DELETE | \`/tasks/{task_id}\` | Bearer | 204 |

    \`\`\`bash
    $ curl -s -X POST localhost:8000/auth/login \
        -H "Content-Type: application/json" \
        -d '{"email": "ada@example.com", "password": "correct horse"}'
    {"access_token": "eyJhbGciOi...", "token_type": "bearer"}
    $ curl -s "localhost:8000/tasks?status=open&sort=-due_date&limit=5" \
        -H "Authorization: Bearer eyJhbGciOi..."
    \`\`\`

    > Suggested layout: \`app/main.py\` (a \`create_app(settings)\` factory), \`app/config.py\`,
    > \`app/models.py\`, \`app/security.py\`, \`app/errors.py\`, \`app/deps.py\`, \`app/routes/\`,
    > \`app/services/\`, \`app/repositories/\`, and \`tests/\` with a \`conftest.py\`.
  `,
  stack: [
    'Python 3.11+',
    'FastAPI + uvicorn',
    'pydantic v2 + pydantic-settings (.env config)',
    'hashlib.pbkdf2_hmac or argon2 (pwdlib / argon2-cffi)',
    'PyJWT (or your own HMAC tokens)',
    'pytest + FastAPI TestClient (httpx)',
    'ruff',
    'Git + GitHub',
  ],
  skills: [
    'Designing a REST API: resources, methods, status codes, error bodies, pagination',
    'Validating input and shaping output with pydantic models',
    'Layered architecture: thin routes, framework-free services, swappable repositories',
    'Dependency injection with FastAPI Depends (and overriding it in tests)',
    'Secure password storage and token-based authentication with expiry',
    'Authorization: enforcing resource ownership on every request',
    'Integration testing with TestClient and fixtures; unit testing services with fakes',
    'Configuration through environment variables; documenting an API (OpenAPI + README)',
  ],
  milestones: [
    { id: 'p4-m1', title: 'Skeleton, config and a health check', detail: md`
      - Create the GitHub repo \`task-api\`, a venv, and \`pip install "fastapi[standard]" pydantic-settings pytest\`.
        Pin versions in \`requirements.txt\`.
      - \`app/config.py\`: a \`Settings(BaseSettings)\` class reading \`.env\`: \`SECRET_KEY\`, \`DATA_FILE\`,
        \`TOKEN_TTL_MINUTES\`, \`PASSWORD_ITERATIONS\`. Commit a \`.env.example\`; add \`.env\`, \`.venv/\` and
        your data file to \`.gitignore\`. Never commit a real secret.
      - \`app/main.py\`: a \`create_app(settings=None)\` factory that builds the app (tests will call it with
        their own settings) and a module-level \`app = create_app()\`.
      - \`GET /health\` returns \`{"status": "ok"}\`. Run \`uvicorn app.main:app --reload\`, open \`/docs\`,
        and write your first TestClient test for it.
    ` },
    { id: 'p4-m2', title: 'Models and the repository layer', detail: md`
      - \`app/models.py\`: pydantic models for input and output - \`UserCreate\`, \`UserOut\`, \`TaskCreate\`,
        \`TaskUpdate\` (all fields optional, for PATCH) and \`TaskOut\`. Tasks have \`id\`, \`title\` (1-200 chars),
        \`description\`, \`status\` (\`open\` / \`in_progress\` / \`done\`), \`priority\` (1-3), optional \`due_date\`,
        \`owner_id\`, \`created_at\`, \`updated_at\`. Forbid extra fields on input models.
      - \`app/repositories/base.py\`: a \`TaskRepository\` and \`UserRepository\` **Protocol** (get, list, add,
        update, delete, find_by_email...).
      - Two implementations: \`InMemory...\` (for tests) and \`JsonFile...\` storing everything in one JSON file.
        Write atomically (temp file + \`os.replace\`), treat a missing file as empty, and guard writes with a
        \`threading.Lock\` - FastAPI runs sync routes in a thread pool.
      - Write **contract tests** parametrized over both implementations, so they provably behave the same.
    ` },
    { id: 'p4-m3', title: 'Services, domain errors and one error format', detail: md`
      - \`app/services/\`: \`UserService\` and \`TaskService\` holding the business rules. They receive repositories
        (and a clock) in their constructors and **never import FastAPI**.
      - Domain errors in \`app/errors.py\`: \`NotFoundError\`, \`ConflictError\`, \`PermissionDeniedError\`,
        \`InvalidInputError\`, all subclasses of \`DomainError\`.
      - Register exception handlers that turn them into **one consistent JSON shape**, e.g.
        \`{"error": {"code": "task_not_found", "message": "Task 12 not found"}}\`. Also handle
        \`RequestValidationError\` so 422s use the same envelope (keep the per-field details).
      - Unexpected exceptions: a generic 500 body, details only in the server log.
      - Unit-test the services with in-memory repositories - most of your rule tests live here.
    ` },
    { id: 'p4-m4', title: 'Registration, login and token auth', detail: md`
      - \`app/security.py\`: salted, slow password hashing (PBKDF2 with 600k iterations, or Argon2id via a library)
        and \`hmac.compare_digest\` for comparisons. Store only the hash string.
      - \`POST /auth/register\` (409 for a duplicate email, normalized to lowercase) and \`POST /auth/login\`
        (one generic "invalid email or password" message for both failure cases).
      - Issue signed tokens with \`sub\` and \`exp\` claims (PyJWT with \`algorithms=["HS256"]\` pinned, or the
        HMAC token from the auth lesson), signed with \`SECRET_KEY\` from settings.
      - A \`get_current_user\` dependency: missing, malformed, tampered or expired token -> 401 with a
        \`WWW-Authenticate: Bearer\` header. \`GET /users/me\` returns the current user via \`UserOut\`.
    ` },
    { id: 'p4-m5', title: 'Task endpoints: CRUD, filters, sorting, pagination', detail: md`
      - Thin route handlers in \`app/routes/tasks.py\` (an \`APIRouter\` with \`prefix="/tasks"\` and tags), wired with
        \`Depends\`. Correct codes: 201 + \`Location\` on create, 204 on delete, 200 elsewhere.
      - **Ownership on every request**: another user's task answers 404 (do not reveal it exists) - enforced
        in the service, not just the route.
      - \`PATCH\` applies only the fields sent (\`model_dump(exclude_unset=True)\`) and bumps \`updated_at\`.
      - \`GET /tasks\`: filter by \`status\`, \`priority\`, \`due_before\` and a case-insensitive \`q\` search on the title;
        \`sort\` from an **allow-list** (\`created_at\`, \`due_date\`, \`priority\`, with \`-\` for descending);
        \`limit\` 1-100 (default 20) and \`offset\` >= 0; respond with \`{"items", "total", "limit", "offset"}\`.
    ` },
    { id: 'p4-m6', title: 'A serious test suite (25+ tests)', detail: md`
      - \`tests/conftest.py\`: fixtures for settings pointing at \`tmp_path\`, a \`client\` built with \`create_app\`, a
        registered user's \`auth_headers\`, and a second user for ownership tests.
      - Cover at least: register (success, duplicate 409, invalid body 422), login (success, wrong password,
        unknown email - same message), protected routes without / with a bad / with an **expired** token
        (inject a clock to expire it), full CRUD, PATCH semantics, filters, sorting, pagination edges
        (\`limit=0\`, \`limit=101\`, offset past the end), invalid sort field, another user's task (404), and
        that failed requests change nothing.
      - Use \`app.dependency_overrides\` at least once (e.g. a fixed clock or an in-memory repository).
      - \`pytest -q\` passes from a fresh clone; no test touches your real data file.
    ` },
    { id: 'p4-m7', title: 'Docs, README and polish', detail: md`
      - OpenAPI polish: app title, description and version; tags per router; \`summary\` on each route;
        \`responses={404: ..., 409: ...}\` so error cases show up in \`/docs\`; example bodies on models.
      - README: what it is, setup (venv, install, copy \`.env.example\` to \`.env\`), how to run and test, an
        **endpoint table**, a **curl walkthrough** (register -> login -> create -> list with filters -> update -> delete),
        the error format, and a short architecture section explaining the layers.
      - Run \`ruff check\` and \`ruff format\`; add type hints to public functions; remove debug prints.
      - Review history: small commits with clear messages. Push and check the README renders.
    ` },
  ],
  acceptance: [
    'Every endpoint in the README works as documented, and `/docs` lists all of them with request/response schemas, tags and documented error responses.',
    'Status codes are correct throughout: 201 with a Location header on create, 204 on delete, and 401, 404, 409 and 422 in the documented cases; every error, including validation errors, uses one consistent JSON shape, and no stack trace or internal message ever reaches a client.',
    'Passwords are stored only as salted, slow hashes compared in constant time; tokens carry an expiry and are signed with a secret read from the environment; missing, tampered and expired tokens get 401.',
    'A user can never read, list, modify or delete another user\'s tasks, and tests prove it.',
    'Routes contain no business rules or file I/O, services do not import FastAPI and raise domain errors, and repositories sit behind an interface: swapping the JSON-file repository for the in-memory one changes only dependency wiring.',
    'JSON-file storage survives restarts, writes atomically, and starts empty when the file does not exist.',
    'GET /tasks supports filtering, allow-listed sorting and limit/offset pagination with validated bounds, returning items plus total.',
    'A pytest suite of at least 25 tests (service unit tests plus TestClient integration tests, including auth failures, validation errors, 404/409 cases and ownership) passes with `pytest` from a fresh clone and never touches the real data file.',
    'Configuration comes from environment variables / `.env`; `.env.example` is committed and `.env` is git-ignored; the app starts with `uvicorn app.main:app --reload` by following the README.',
    'The README includes setup, configuration, run and test instructions, an endpoint table, curl examples and an architecture overview; code is formatted with ruff, public functions have type hints, and the commit history is clean.',
  ],
  stretch: [
    'Replace the JSON file with SQLite by writing one new repository class (sqlite3 or SQLModel) - no service or route changes - and run the repository contract tests against it.',
    'Switch the task list to cursor-based pagination and support `ETag` / `If-None-Match` (304) on `GET /tasks/{task_id}`.',
    'Add login rate limiting with a lockout window, plus short-lived access tokens with revocable refresh tokens.',
    'Support an `Idempotency-Key` header on `POST /tasks` so retried creates never produce duplicates.',
    'Add a Dockerfile and a GitHub Actions workflow that runs `ruff check` and `pytest` on every push.',
  ],
};

export default project;

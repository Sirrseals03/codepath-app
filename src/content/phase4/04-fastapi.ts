import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p4-fastapi',
  title: 'FastAPI and layered architecture',
  minutes: 18,
  summary:
    'Build APIs the modern Python way: FastAPI routes, pydantic models, status codes, errors and dependency injection - on top of a framework-free service layer.',
  blocks: [
    { kind: 'text', md: md`
      **FastAPI** is the most popular modern Python API framework. It combines **Starlette** (routing,
      middleware - lesson 3) with **pydantic** (validation - lesson 2), and drives both from your
      **type hints**. You write typed functions; FastAPI builds the routing table, parses and validates
      input, serializes output and generates interactive docs.

      FastAPI can't run in this browser, so its code is shown read-only. Set it up on your Mac:
    ` },
    { kind: 'code', lang: 'bash', code: md`
      mkdir todo-api && cd todo-api
      python3 -m venv .venv
      source .venv/bin/activate
      pip install "fastapi[standard]"   # includes uvicorn + httpx
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      # main.py
      from fastapi import FastAPI

      app = FastAPI(title="Todo API")

      @app.get("/health")
      def health():
          return {"status": "ok"}   # dict -> JSON, 200 by default
    ` },
    { kind: 'text', md: md`
      Start a dev server with auto-reload, then open **http://127.0.0.1:8000/docs**: interactive
      Swagger UI generated from your code, where you can send real requests. \`/redoc\` is an alternative
      view, and \`/openapi.json\` is the raw OpenAPI spec other tools can use to generate clients.
    ` },
    { kind: 'code', lang: 'bash', code: md`
      fastapi dev main.py              # FastAPI CLI, reloads on save
      uvicorn main:app --reload        # the same, via the ASGI server
      curl http://127.0.0.1:8000/health
    ` },
    { kind: 'fill', q: 'Type the uvicorn command that serves the `app` object from `main.py` with auto-reload:',
      accept: ['uvicorn main:app --reload', 'python -m uvicorn main:app --reload', 'uvicorn main:app --reload --port 8000', 'uvicorn --reload main:app'],
      explain: '`uvicorn main:app --reload`: "module `main`, attribute `app`". `--reload` restarts on file changes - great in development, never in production.' },
    { kind: 'text', md: md`
      ## Path and query parameters from type hints
      A function parameter whose name appears in the path template is a **path param**. Other simple
      parameters are **query params**. The hint does the conversion and validation: \`todo_id: int\`
      turns \`"42"\` into \`42\`, and \`/todos/abc\` gets an automatic 422.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      from typing import Annotated
      from fastapi import Query

      @app.get("/todos/{todo_id}")
      def get_todo(todo_id: int):
          ...

      @app.get("/todos")
      def list_todos(
          done: bool | None = None,                  # optional filter
          limit: Annotated[int, Query(ge=1, le=100)] = 20,
          offset: Annotated[int, Query(ge=0)] = 0,
      ):
          ...
    ` },
    { kind: 'mcq', q: 'With the `list_todos` above, what does `GET /todos?limit=abc` return?',
      options: [
        '200, using the default limit of 20',
        '422 with an error located at `["query", "limit"]`',
        '500, because `int("abc")` raises ValueError',
        '404, because no route matches',
      ],
      answer: 1,
      explain:
        'FastAPI validates every parameter before calling your function, so your code never sees `"abc"`. The route matched (the path is fine), and nothing crashed, so it is neither 404 nor 500. Silently falling back to the default would hide client bugs.' },
    { kind: 'text', md: md`
      ## Request bodies and response models
      A parameter typed as a pydantic model is read from the **JSON body**. Use **separate models** for
      what clients send (\`TodoCreate\`) and what you return (\`TodoOut\`). \`response_model\` filters
      the output to exactly those fields, and \`status_code\` sets the success code.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      from pydantic import BaseModel, Field

      class TodoCreate(BaseModel):
          title: str = Field(min_length=1, max_length=100)

      class TodoOut(BaseModel):
          id: int
          title: str
          done: bool

      @app.post("/todos", response_model=TodoOut, status_code=201)
      def create_todo(body: TodoCreate):
          return service.create(body.title)   # a dict is fine
    ` },
    { kind: 'mcq', q: 'Your stored user records include `password_hash`. Why return them through a `UserOut` response model instead of as-is?',
      options: [
        'Response models make the endpoint faster',
        'Only declared fields are sent, so internal fields like `password_hash` can never leak, and the API contract stays stable when storage changes',
        'FastAPI cannot serialize dicts',
        'Response models are required for GET endpoints',
      ],
      answer: 1,
      explain:
        'The output model is an allow-list for responses - the mirror image of input validation. Without it, adding a column to storage silently adds it to your public API. FastAPI serializes dicts fine; the model is about safety and contracts.' },
    { kind: 'text', md: md`
      ## Errors: HTTPException vs domain errors
      Inside a route you can \`raise HTTPException(status_code=404, detail="Todo not found")\`, which
      FastAPI turns into \`{"detail": "Todo not found"}\`. But your **service** layer should not know
      about HTTP. Let it raise **domain errors** (\`NotFoundError\`, \`ConflictError\`) and map them to
      status codes **once**, with exception handlers:
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      from fastapi import Request
      from fastapi.responses import JSONResponse

      STATUS = {NotFoundError: 404, ConflictError: 409,
                InvalidInputError: 422}

      @app.exception_handler(DomainError)
      async def domain_error(request: Request, exc: DomainError):
          return JSONResponse(status_code=STATUS.get(type(exc), 400),
                              content={"detail": str(exc)})
    ` },
    { kind: 'text', md: md`
      ## Dependency injection with Depends
      Handlers declare what they **need**; FastAPI provides it per request by calling the dependency
      function. Use it for the service, the database session, settings and the current user. In tests,
      \`app.dependency_overrides[get_service] = ...\` swaps in a fake - no code changes.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      from typing import Annotated
      from fastapi import Depends

      repo = InMemoryTodoRepo()

      def get_service() -> TodoService:
          return TodoService(repo)

      Service = Annotated[TodoService, Depends(get_service)]

      @app.delete("/todos/{todo_id}", status_code=204)
      def delete_todo(todo_id: int, service: Service):
          service.delete(todo_id)       # NotFoundError -> 404
    ` },
    { kind: 'text', md: md`
      ## Layered architecture
      Real codebases split an API into layers, each talking only to the one below:

      - **Routes** (HTTP): parse input, call a service, pick status codes. Thin.
      - **Services** (business rules): "titles are unique", "only owners may edit". No HTTP, no SQL.
      - **Repositories** (storage): get/add/update/delete behind an interface. Dict, JSON file or Postgres.

      Why bother? You can test every business rule in milliseconds without a server, swap JSON for a
      database by writing one new class, and keep each file small enough to understand.
    ` },
    { kind: 'code', lang: 'text', code: md`
      app/
        main.py                 # create app, include routers, handlers
        models.py               # pydantic schemas (TodoCreate, TodoOut)
        routes/todos.py         # APIRouter: HTTP only
        services/todos.py       # TodoService: rules, domain errors
        repositories/todos.py   # TodoRepo interface + implementations
      tests/
    ` },
    { kind: 'mcq', q: 'Where should the rule "todo titles must be unique, ignoring case" live?',
      options: [
        'In the route handler, next to the status code',
        'In the service layer',
        'In the repository, inside the save method',
        'In the pydantic `TodoCreate` model',
      ],
      answer: 1,
      explain:
        'It is a business rule, so it belongs in the service, which can ask the repository for existing titles. Pydantic can check the shape of one request but cannot see other todos; routes should stay thin; and burying rules in storage means they vanish when you swap the repository. (A DB unique index is still a good safety net.)' },
    { kind: 'text', md: md`
      ## A framework-free service
      The service receives its repository through the constructor - **dependency injection** without any
      framework. Python's \`typing.Protocol\` can describe the interface: any class with these methods
      fits, no inheritance required ("duck typing" that type checkers understand).
    ` },
    { kind: 'code', lang: 'python', code: md`
      from typing import Protocol

      class TodoRepo(Protocol):
          def get(self, todo_id: int) -> dict | None: ...
          def insert(self, title: str) -> dict: ...

      class DictRepo:                      # no inheritance needed
          def __init__(self):
              self.rows = {}
          def get(self, todo_id):
              return self.rows.get(todo_id)
          def insert(self, title):
              row = {"id": len(self.rows) + 1, "title": title}
              self.rows[row["id"]] = row
              return row

      repo: TodoRepo = DictRepo()
      print(repo.insert("Write tests"), repo.get(99))
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        class DomainError(Exception): pass
        class NotFoundError(DomainError): pass
        class TodoNotFound(NotFoundError): pass

        STATUS = {NotFoundError: 404, DomainError: 400}

        def to_status(exc):
            for cls, code in STATUS.items():
                if isinstance(exc, cls):
                    return code
            return 500

        print(to_status(TodoNotFound()), to_status(DomainError()),
              to_status(KeyError()))
      `,
      options: ['500 400 500', '404 400 500', '400 400 500', '404 400 404'],
      answer: 1,
      explain:
        '`isinstance` matches subclasses, so `TodoNotFound` is a `NotFoundError` and maps to 404 - checked first because dicts keep insertion order. A bare `DomainError` gets 400. `KeyError` is not a domain error: it is a bug, so 500. Put specific classes before general ones.' },
    { kind: 'exercise', id: 'p4-fastapi-ex', lang: 'python',
      prompt: md`
        Write the **service layer** of a todo API - no framework, so it is easy to test. The starter gives you
        \`DomainError\` and an \`InMemoryTodoRepo\`. Add three subclasses of \`DomainError\`:
        \`NotFoundError\`, \`ConflictError\`, \`InvalidInputError\`. Then write \`TodoService(repo)\`:

        - \`create(title)\`: title must be a string that is non-empty after \`strip()\` and at most 100 chars,
          else \`InvalidInputError\`. Store it stripped. A title equal to an existing one **ignoring case**
          raises \`ConflictError\`. Returns the new todo dict.
        - \`get(todo_id)\`: the todo, or \`NotFoundError\`.
        - \`list(done=None)\`: todos sorted by id; if \`done\` is True/False, only those.
        - \`rename(todo_id, title)\`: \`NotFoundError\` first, then the same title rules as create - but
          renaming a todo to its *own* title in another case is fine.
        - \`complete(todo_id)\`: sets done=True (doing it twice is fine). \`NotFoundError\` if missing.
        - \`delete(todo_id)\`: \`NotFoundError\` if missing.

        Only use the repo's public methods - the tests swap in a different repository.
      `,
      starter: md`
        class DomainError(Exception):
            pass

        # define NotFoundError, ConflictError, InvalidInputError


        class InMemoryTodoRepo:
            def __init__(self):
                self._rows = {}
                self._next_id = 1

            def insert(self, title):
                row = {"id": self._next_id, "title": title, "done": False}
                self._rows[row["id"]] = row
                self._next_id += 1
                return dict(row)

            def get(self, todo_id):
                row = self._rows.get(todo_id)
                return dict(row) if row else None

            def list(self):
                return [dict(r) for r in self._rows.values()]

            def update(self, todo_id, **fields):
                self._rows[todo_id].update(fields)
                return dict(self._rows[todo_id])

            def delete(self, todo_id):
                del self._rows[todo_id]


        class TodoService:
            def __init__(self, repo):
                self.repo = repo

            def create(self, title):
                return self.repo.insert(title)
      `,
      solution: md`
        class DomainError(Exception):
            pass


        class NotFoundError(DomainError):
            pass


        class ConflictError(DomainError):
            pass


        class InvalidInputError(DomainError):
            pass


        class InMemoryTodoRepo:
            def __init__(self):
                self._rows = {}
                self._next_id = 1

            def insert(self, title):
                row = {"id": self._next_id, "title": title, "done": False}
                self._rows[row["id"]] = row
                self._next_id += 1
                return dict(row)

            def get(self, todo_id):
                row = self._rows.get(todo_id)
                return dict(row) if row else None

            def list(self):
                return [dict(r) for r in self._rows.values()]

            def update(self, todo_id, **fields):
                self._rows[todo_id].update(fields)
                return dict(self._rows[todo_id])

            def delete(self, todo_id):
                del self._rows[todo_id]


        class TodoService:
            def __init__(self, repo):
                self.repo = repo

            def _clean_title(self, title):
                if not isinstance(title, str) or not title.strip():
                    raise InvalidInputError("title must be a non-empty string")
                title = title.strip()
                if len(title) > 100:
                    raise InvalidInputError("title must be at most 100 characters")
                return title

            def _ensure_unique(self, title, exclude_id=None):
                for todo in self.repo.list():
                    same = todo["title"].lower() == title.lower()
                    if same and todo["id"] != exclude_id:
                        raise ConflictError(f"todo {title!r} already exists")

            def create(self, title):
                title = self._clean_title(title)
                self._ensure_unique(title)
                return self.repo.insert(title)

            def get(self, todo_id):
                todo = self.repo.get(todo_id)
                if todo is None:
                    raise NotFoundError(f"todo {todo_id} not found")
                return todo

            def list(self, done=None):
                todos = sorted(self.repo.list(), key=lambda t: t["id"])
                if done is not None:
                    todos = [t for t in todos if t["done"] == done]
                return todos

            def rename(self, todo_id, title):
                self.get(todo_id)
                title = self._clean_title(title)
                self._ensure_unique(title, exclude_id=todo_id)
                return self.repo.update(todo_id, title=title)

            def complete(self, todo_id):
                self.get(todo_id)
                return self.repo.update(todo_id, done=True)

            def delete(self, todo_id):
                self.get(todo_id)
                self.repo.delete(todo_id)
      `,
      tests: [
        { name: 'error classes inherit from DomainError', code: md`
          for cls in (NotFoundError, ConflictError, InvalidInputError):
              assert issubclass(cls, DomainError), cls
        ` },
        { name: 'create strips the title and returns the todo', code: md`
          svc = TodoService(InMemoryTodoRepo())
          t = svc.create("  Buy milk ")
          assert t == {"id": 1, "title": "Buy milk", "done": False}, t
          assert svc.get(1) == t
        ` },
        { name: 'invalid titles raise InvalidInputError', code: md`
          svc = TodoService(InMemoryTodoRepo())
          for bad in ["", "   ", None, 42, "x" * 101]:
              try:
                  svc.create(bad)
              except InvalidInputError:
                  pass
              else:
                  raise AssertionError(f"expected InvalidInputError for {bad!r}")
          assert svc.list() == [], "nothing should be stored"
          assert svc.create("x" * 100)["title"] == "x" * 100
        ` },
        { name: 'duplicate title (any case) raises ConflictError', code: md`
          svc = TodoService(InMemoryTodoRepo())
          svc.create("Buy milk")
          try:
              svc.create(" BUY MILK")
          except ConflictError:
              pass
          else:
              raise AssertionError("expected ConflictError")
          assert len(svc.list()) == 1
        ` },
        { name: 'get / delete a missing todo raise NotFoundError', code: md`
          svc = TodoService(InMemoryTodoRepo())
          for action in (lambda: svc.get(7), lambda: svc.delete(7),
                         lambda: svc.complete(7)):
              try:
                  action()
              except NotFoundError:
                  pass
              else:
                  raise AssertionError("expected NotFoundError")
        ` },
        { name: 'list sorts by id and filters by done', code: md`
          svc = TodoService(InMemoryTodoRepo())
          for title in ["a", "b", "c"]:
              svc.create(title)
          svc.complete(2)
          assert [t["id"] for t in svc.list()] == [1, 2, 3]
          assert [t["id"] for t in svc.list(done=True)] == [2]
          assert [t["id"] for t in svc.list(done=False)] == [1, 3]
        ` },
        { name: 'complete is idempotent', code: md`
          svc = TodoService(InMemoryTodoRepo())
          svc.create("a")
          assert svc.complete(1)["done"] is True
          assert svc.complete(1)["done"] is True
        ` },
        { name: 'rename rules', code: md`
          svc = TodoService(InMemoryTodoRepo())
          svc.create("Buy milk")
          svc.create("Walk dog")
          assert svc.rename(1, "BUY MILK")["title"] == "BUY MILK"
          try:
              svc.rename(1, "walk dog")
          except ConflictError:
              pass
          else:
              raise AssertionError("expected ConflictError")
          try:
              svc.rename(99, "")
          except NotFoundError:
              pass
          else:
              raise AssertionError("missing todo must raise NotFoundError first")
        ` },
        { name: 'delete removes the todo', code: md`
          svc = TodoService(InMemoryTodoRepo())
          svc.create("a")
          svc.delete(1)
          assert svc.list() == []
          try:
              svc.get(1)
          except NotFoundError:
              pass
          else:
              raise AssertionError("expected NotFoundError after delete")
        ` },
        { name: 'works with any repository that has the same methods', code: md`
          class ListRepo:
              def __init__(self):
                  self.items = []
              def insert(self, title):
                  row = {"id": 100 + len(self.items), "title": title, "done": False}
                  self.items.append(row)
                  return dict(row)
              def get(self, todo_id):
                  for r in self.items:
                      if r["id"] == todo_id:
                          return dict(r)
                  return None
              def list(self):
                  return [dict(r) for r in reversed(self.items)]
              def update(self, todo_id, **fields):
                  for r in self.items:
                      if r["id"] == todo_id:
                          r.update(fields)
                          return dict(r)
              def delete(self, todo_id):
                  self.items = [r for r in self.items if r["id"] != todo_id]

          svc = TodoService(ListRepo())
          svc.create("a")
          svc.create("b")
          svc.complete(101)
          assert [t["id"] for t in svc.list()] == [100, 101]
          assert [t["title"] for t in svc.list(done=True)] == ["b"]
          svc.delete(100)
          assert [t["id"] for t in svc.list()] == [101]
        ` },
      ],
      hints: [
        'Write two private helpers first: `_clean_title(title)` (type check, strip, empty, max length) and `_ensure_unique(title, exclude_id=None)` (loop over `self.repo.list()`, compare `.lower()`).',
        'Make `get` raise NotFoundError when the repo returns None - then `rename`, `complete` and `delete` can start with `self.get(todo_id)` to check existence.',
        'For `list`, sort with `sorted(self.repo.list(), key=lambda t: t["id"])` - never assume the repo returns rows in order - then filter with `t["done"] == done` when `done is not None`.',
      ] },
  ],
  cards: [
    { front: 'How does FastAPI decide where a parameter comes from?', back: 'Name in the path template -> path param; pydantic model -> JSON body; other simple types -> query param. The type hint drives conversion and 422 validation.' },
    { front: 'Why separate input and output models (TodoCreate / TodoOut)?', back: 'Input models block mass assignment; output models are an allow-list that stops internal fields (password_hash) leaking and keeps the API contract stable.' },
    { front: 'Where do FastAPI\'s auto docs live?', back: '/docs (Swagger UI), /redoc, and the raw spec at /openapi.json.' },
    { front: 'What does Depends do?', back: 'Declares a dependency FastAPI calls per request (service, DB session, current user). Tests replace it with app.dependency_overrides.' },
    { front: 'Routes -> services -> repositories: who does what?', back: 'Routes: HTTP in/out and status codes. Services: business rules, domain errors, no HTTP. Repositories: storage behind an interface.' },
    { front: 'HTTPException vs domain errors?', back: 'Services raise domain errors (NotFoundError); one exception handler maps them to status codes. HTTPException is fine inside routes only.' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'An `async def` route calls `time.sleep(2)` (or the blocking `requests` library). What happens under load?',
        code: md`
          @app.get("/report")
          async def report():
              time.sleep(2)
              return {"ok": True}
        `,
        lang: 'python',
        options: [
          'Nothing special: async makes it non-blocking',
          'It blocks the event loop, so every other request on that worker waits too',
          'FastAPI automatically moves it to a thread',
          'It raises a RuntimeError',
        ],
        answer: 1,
        explain:
          'FastAPI runs plain `def` routes in a thread pool, but `async def` routes run directly on the event loop - a blocking call there freezes the whole worker. Use `def` for blocking code, or `async def` with async libraries (`await asyncio.sleep`, `httpx.AsyncClient`).' },
      { kind: 'mcq', q: 'A route declares `response_model=UserOut` (fields: id, email) but returns a dict that also has `password_hash`. What does the client get?',
        options: [
          'All three fields',
          'Only `id` and `email`: the extra field is filtered out',
          'A 500 error, because the dict does not match',
          'A 422 error',
        ],
        answer: 1,
        explain:
          'FastAPI validates and serializes the return value through the response model, keeping only declared fields. That is the point: it is a safety net against leaking internals. (A *missing* required field, on the other hand, would cause a server error.)' },
      { kind: 'mcq', q: 'In a test you want the API to use a fake repository. What is the FastAPI way?',
        options: [
          'Edit `get_repo` to check an `IS_TESTING` environment variable',
          '`app.dependency_overrides[get_repo] = lambda: FakeRepo()`',
          'Monkeypatch the database driver',
          'Run a real database for every test',
        ],
        answer: 1,
        explain:
          'Because routes receive dependencies instead of creating them, tests can swap them from the outside. Test-only branches in production code (`if IS_TESTING`) are a smell: the code you test is no longer the code you ship.' },
      { kind: 'mcq', q: 'Your `TodoService.delete` currently does `raise HTTPException(404)`. Why is a reviewer asking you to change it?',
        options: [
          'HTTPException is deprecated',
          'The service should not know about HTTP; raise a domain error and map it to 404 in one exception handler, so the service also works from a CLI, a worker or tests',
          '404 is the wrong code for a missing todo',
          'Exceptions should never be raised in services',
        ],
        answer: 1,
        explain:
          'Layering means the business layer has no HTTP concepts. A `NotFoundError` is meaningful anywhere (CLI, background job, test); `HTTPException` only means something in a web request.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from typing import Protocol

          class Repo(Protocol):
              def get(self, key): ...

          def lookup(repo: Repo, key):
              return repo.get(key)

          print(lookup({"a": 5}, "a"), lookup({"a": 5}, "b"))
        `,
        options: ['TypeError', '5 None', '5 KeyError', 'None None'],
        answer: 1,
        explain:
          'Type hints and Protocols are **not enforced at runtime**. A dict happens to have a `.get` method, so it "fits" and works. Checking happens in tools like mypy or pyright, or - for request data - in pydantic, which validates on purpose.' },
      { kind: 'mcq', q: 'Which status and body should a successful `DELETE /todos/5` return?',
        options: [
          '200 with `{"deleted": true}` or 204 with no body - and 204 is the common REST choice',
          '201 Created',
          '404, because the todo is now gone',
          '202 Accepted, always',
        ],
        answer: 0,
        explain:
          '204 No Content says "done, nothing to show". 200 with a body is also valid if you want to return something. 202 means "accepted, will happen later" - only for async work. 404 is for when it did not exist in the first place.' },
      { kind: 'fill', q: 'Complete the decorator so a successful create returns 201: `@app.post("/todos", status_code=___)`',
        accept: ['201', 'status.HTTP_201_CREATED'],
        explain: '`status_code=201` (or `status.HTTP_201_CREATED` from `fastapi`). Without it FastAPI uses 200 for every success.' },
    ],
    exercise: { kind: 'exercise', id: 'p4-fastapi-test', lang: 'python',
      prompt: md`
        Write the **route layer** by hand - what FastAPI does for you. The starter has a working
        \`TodoService\`. Write \`handle_request(service, method, path, query=None, body=None)\` returning
        \`(status, body)\`. \`query\` is a dict of strings; \`body\` is parsed JSON.

        - \`GET /todos\`: 200 \`{"items": [...], "total": n}\`. Optional query: \`done\` (\`"true"\`/\`"false"\`),
          \`limit\` (int 1-100, default 20), \`offset\` (int >= 0, default 0). \`total\` counts before paging.
        - \`POST /todos\`: body must be a dict with a \`"title"\` key, else 422. Success: 201 + the todo.
        - \`GET /todos/{id}\`: 200 + todo. \`DELETE /todos/{id}\`: 204 with body \`None\`.
          A non-numeric id is a 422.
        - Errors map: \`NotFoundError\` 404, \`ConflictError\` 409, \`InvalidInputError\` (and bad query or body) 422.
          Error bodies are \`{"detail": <message>}\`.
        - Unknown path: 404 \`{"detail": "Not Found"}\`. Known path, other method: 405 \`{"detail": "Method Not Allowed"}\`.
      `,
      starter: md`
        class DomainError(Exception): pass
        class NotFoundError(DomainError): pass
        class ConflictError(DomainError): pass
        class InvalidInputError(DomainError): pass


        class TodoService:
            """Working and tested - do not change."""
            def __init__(self):
                self.todos = {}
                self.next_id = 1

            def create(self, title):
                if not isinstance(title, str) or not title.strip():
                    raise InvalidInputError("title must be a non-empty string")
                title = title.strip()
                if any(t["title"] == title for t in self.todos.values()):
                    raise ConflictError(f"todo {title!r} already exists")
                todo = {"id": self.next_id, "title": title, "done": False}
                self.todos[todo["id"]] = todo
                self.next_id += 1
                return dict(todo)

            def get(self, todo_id):
                if todo_id not in self.todos:
                    raise NotFoundError(f"todo {todo_id} not found")
                return dict(self.todos[todo_id])

            def list(self, done=None):
                return [dict(t) for t in self.todos.values()
                        if done is None or t["done"] == done]

            def delete(self, todo_id):
                self.get(todo_id)
                del self.todos[todo_id]


        def handle_request(service, method, path, query=None, body=None):
            if method == "POST":
                return 201, service.create(body["title"])
            return 404, {"detail": "Not Found"}
      `,
      solution: md`
        class DomainError(Exception): pass
        class NotFoundError(DomainError): pass
        class ConflictError(DomainError): pass
        class InvalidInputError(DomainError): pass


        class TodoService:
            """Working and tested - do not change."""
            def __init__(self):
                self.todos = {}
                self.next_id = 1

            def create(self, title):
                if not isinstance(title, str) or not title.strip():
                    raise InvalidInputError("title must be a non-empty string")
                title = title.strip()
                if any(t["title"] == title for t in self.todos.values()):
                    raise ConflictError(f"todo {title!r} already exists")
                todo = {"id": self.next_id, "title": title, "done": False}
                self.todos[todo["id"]] = todo
                self.next_id += 1
                return dict(todo)

            def get(self, todo_id):
                if todo_id not in self.todos:
                    raise NotFoundError(f"todo {todo_id} not found")
                return dict(self.todos[todo_id])

            def list(self, done=None):
                return [dict(t) for t in self.todos.values()
                        if done is None or t["done"] == done]

            def delete(self, todo_id):
                self.get(todo_id)
                del self.todos[todo_id]


        STATUS = {NotFoundError: 404, ConflictError: 409, InvalidInputError: 422}


        def int_param(query, name, default, low, high=None):
            raw = query.get(name)
            if raw is None:
                return default
            try:
                value = int(raw)
            except ValueError:
                raise InvalidInputError(f"{name} must be an integer")
            if value < low or (high is not None and value > high):
                raise InvalidInputError(f"{name} is out of range")
            return value


        def list_todos(service, query):
            done = query.get("done")
            if done is not None:
                if done not in ("true", "false"):
                    raise InvalidInputError("done must be true or false")
                done = done == "true"
            limit = int_param(query, "limit", 20, 1, 100)
            offset = int_param(query, "offset", 0, 0)
            items = service.list(done=done)
            return {"items": items[offset:offset + limit], "total": len(items)}


        def route(service, method, path, query, body):
            parts = path.strip("/").split("/")
            if parts == ["todos"]:
                if method == "GET":
                    return 200, list_todos(service, query)
                if method == "POST":
                    if not isinstance(body, dict) or "title" not in body:
                        raise InvalidInputError("body must be an object with a title")
                    return 201, service.create(body["title"])
                return 405, {"detail": "Method Not Allowed"}
            if len(parts) == 2 and parts[0] == "todos":
                if method not in ("GET", "DELETE"):
                    return 405, {"detail": "Method Not Allowed"}
                if not parts[1].isdigit():
                    raise InvalidInputError("todo id must be an integer")
                todo_id = int(parts[1])
                if method == "GET":
                    return 200, service.get(todo_id)
                service.delete(todo_id)
                return 204, None
            return 404, {"detail": "Not Found"}


        def handle_request(service, method, path, query=None, body=None):
            try:
                return route(service, method, path, query or {}, body)
            except DomainError as e:
                return STATUS.get(type(e), 400), {"detail": str(e)}
      `,
      tests: [
        { name: 'POST creates (201), GET reads it back (200)', code: md`
          s = TodoService()
          assert handle_request(s, "POST", "/todos", body={"title": "Ship"}) == (201, {"id": 1, "title": "Ship", "done": False})
          assert handle_request(s, "GET", "/todos/1") == (200, {"id": 1, "title": "Ship", "done": False})
        ` },
        { name: 'POST with a bad body is a 422 and stores nothing', code: md`
          s = TodoService()
          for body in [None, [], {"name": "x"}, "Ship"]:
              status, out = handle_request(s, "POST", "/todos", body=body)
              assert status == 422 and "detail" in out, (body, status, out)
          assert s.todos == {}
        ` },
        { name: 'service errors map to 422 and 409', code: md`
          s = TodoService()
          status, out = handle_request(s, "POST", "/todos", body={"title": "  "})
          assert status == 422 and "title" in out["detail"], (status, out)
          handle_request(s, "POST", "/todos", body={"title": "Ship"})
          status, out = handle_request(s, "POST", "/todos", body={"title": "Ship"})
          assert status == 409, (status, out)
        ` },
        { name: 'missing todo is a 404 with the message', code: md`
          status, out = handle_request(TodoService(), "GET", "/todos/7")
          assert status == 404 and out == {"detail": "todo 7 not found"}, (status, out)
        ` },
        { name: 'non-numeric id is a 422', code: md`
          for path in ["/todos/abc", "/todos/-1", "/todos/1.5"]:
              status, out = handle_request(TodoService(), "GET", path)
              assert status == 422, (path, status, out)
        ` },
        { name: 'DELETE returns 204 then 404', code: md`
          s = TodoService()
          handle_request(s, "POST", "/todos", body={"title": "a"})
          assert handle_request(s, "DELETE", "/todos/1") == (204, None)
          assert handle_request(s, "DELETE", "/todos/1")[0] == 404
        ` },
        { name: 'list: envelope, paging and total', code: md`
          s = TodoService()
          for i in range(5):
              handle_request(s, "POST", "/todos", body={"title": f"t{i}"})
          status, out = handle_request(s, "GET", "/todos", query={"limit": "2", "offset": "2"})
          assert status == 200, (status, out)
          assert [t["id"] for t in out["items"]] == [3, 4] and out["total"] == 5, out
          status, out = handle_request(s, "GET", "/todos")
          assert len(out["items"]) == 5 and out["total"] == 5, out
        ` },
        { name: 'list: done filter', code: md`
          s = TodoService()
          for t in ["a", "b", "c"]:
              handle_request(s, "POST", "/todos", body={"title": t})
          s.todos[2]["done"] = True
          _, out = handle_request(s, "GET", "/todos", query={"done": "true"})
          assert [t["id"] for t in out["items"]] == [2] and out["total"] == 1, out
          _, out = handle_request(s, "GET", "/todos", query={"done": "false"})
          assert [t["id"] for t in out["items"]] == [1, 3], out
        ` },
        { name: 'list: invalid query values are 422', code: md`
          s = TodoService()
          for q in [{"done": "yes"}, {"limit": "0"}, {"limit": "101"},
                    {"limit": "abc"}, {"offset": "-1"}]:
              status, out = handle_request(s, "GET", "/todos", query=q)
              assert status == 422 and "detail" in out, (q, status, out)
        ` },
        { name: '404 for unknown paths, 405 for unsupported methods', code: md`
          s = TodoService()
          assert handle_request(s, "GET", "/users") == (404, {"detail": "Not Found"})
          assert handle_request(s, "GET", "/todos/1/comments")[0] == 404
          assert handle_request(s, "PUT", "/todos") == (405, {"detail": "Method Not Allowed"})
          assert handle_request(s, "PATCH", "/todos/1")[0] == 405
        ` },
      ],
      hints: [
        'Separate routing from error mapping: an inner `route(...)` function that may raise domain errors, and `handle_request` that wraps it in try/except and turns a `DomainError` into `(STATUS[type(e)], {"detail": str(e)})`.',
        'Bad input you detect yourself (body, query, id) can simply `raise InvalidInputError(...)` - the same mapping then gives you the 422 for free.',
        'Split the path with `.strip("/").split("/")`: `["todos"]` is the collection, `["todos", id]` an item. Check the method (405) before validating the id with `.isdigit()`. For paging, slice `items[offset:offset + limit]` and use `len(items)` as total.',
      ] },
  },
};

export default lesson;

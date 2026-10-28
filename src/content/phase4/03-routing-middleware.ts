import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p4-routing',
  title: 'Routing and middleware under the hood',
  minutes: 16,
  summary:
    'See what a web framework really does: a routing table, path parameters, request and response objects, and the middleware onion around your handlers.',
  blocks: [
    { kind: 'text', md: md`
      A web framework feels like magic: write \`@app.get("/users/{id}")\` and requests show up in your
      function. It is not magic, just a few simple pieces. Knowing them makes framework errors readable
      and makes you productive in *any* framework (FastAPI, Flask, Django, Express, Spring).
    ` },
    { kind: 'code', lang: 'text', code: md`
      client --HTTP--> server (uvicorn): parse bytes -> request object
        -> middleware: logging           (wraps everything below)
          -> middleware: auth
            -> router: find handler for (method, path)
              -> handler(request, **path_params) -> response
        <- response flows back out through each middleware
      server: response object -> bytes --HTTP--> client
    ` },
    { kind: 'text', md: md`
      ## The routing table
      At its core a router is a **lookup table** from \`(method, path)\` to a handler function. For
      fixed paths, a dict is enough:
    ` },
    { kind: 'code', lang: 'python', code: md`
      def health(req):
          return 200, {"ok": True}

      def list_users(req):
          return 200, ["ada", "linus"]

      routes = {("GET", "/health"): health,
                ("GET", "/users"): list_users}

      def dispatch(method, path):
          handler = routes.get((method, path))
          if handler is None:
              return 404, {"error": "not found"}
          return handler({"method": method, "path": path})

      print(dispatch("GET", "/health"))
      print(dispatch("GET", "/nope"))
    ` },
    { kind: 'text', md: md`
      ## Path parameters
      \`/users/42\` and \`/users/7\` cannot each have a dict entry. Instead the router stores a **pattern**
      and matches **segment by segment**: split on \`/\`, compare literal segments exactly, and capture
      the \`{name}\` segments into a params dict.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def match(pattern, path):
            p_parts = pattern.strip("/").split("/")
            parts = path.strip("/").split("/")
            if len(p_parts) != len(parts):
                return None
            params = {}
            for p, v in zip(p_parts, parts):
                if p.startswith("{") and p.endswith("}"):
                    params[p[1:-1]] = v
                elif p != v:
                    return None
            return params

        print(match("/users/{id}", "/users/42"))
        print(match("/users/{id}", "/users/42/tasks"))
      `,
      options: [
        "{'id': 42}\nNone",
        "{'id': '42'}\nNone",
        "{'id': '42'}\n{'id': '42'}",
        "{'id': '42'}\n{'id': '42/tasks'}",
      ],
      answer: 1,
      explain:
        'Captured params are always **strings** - the URL is text. Converting `"42"` to an int (and answering 422 or 404 for `"abc"`) is a separate step; FastAPI does it from your type hint. The second path has 3 segments vs the pattern\'s 2, so it does not match.' },
    { kind: 'mcq', q: 'Routes are checked in registration order and the first match wins. Which order makes `GET /users/me` reach `get_me`?',
      code: md`
        # Order A
        router.add("GET", "/users/{id}", get_user)
        router.add("GET", "/users/me", get_me)

        # Order B
        router.add("GET", "/users/me", get_me)
        router.add("GET", "/users/{id}", get_user)
      `,
      lang: 'python',
      options: [
        'Order A',
        'Order B',
        'Either: routers always prefer exact matches',
        'Neither: `me` is not a valid id',
      ],
      answer: 1,
      explain:
        'With first-match-wins, Order A sends `/users/me` to `get_user` with `id="me"` (then probably a 422 or 404). FastAPI matches in declaration order too, so declare fixed paths before parametric ones. Some routers do rank static segments higher - but don\'t rely on it without checking.' },
    { kind: 'text', md: md`
      ## 404 vs 405
      If **no** route matches the path, answer **404 Not Found**. If the path matches some route but
      not with this method, answer **405 Method Not Allowed** and list what *is* allowed in an \`Allow\`
      header. To do that, the router must keep scanning after a path-only match.
    ` },
    { kind: 'mcq', q: '`/tasks/{id}` is registered for GET and PUT only. A client sends `DELETE /tasks/5`. What should the router answer?',
      options: [
        '404 Not Found',
        '405 Method Not Allowed with `Allow: GET, PUT`',
        '400 Bad Request',
        '200 OK, ignoring the method',
      ],
      answer: 1,
      explain:
        'The path is real; the method is the problem. 404 would make the client think task 5 does not exist. The `Allow` header turns the error into documentation.' },
    { kind: 'text', md: md`
      ## Request and response objects
      Frameworks wrap the raw HTTP in objects so handlers stay small and testable: a **Request**
      (method, path, query, headers, body, path params) goes in, a **Response** (status, headers, body)
      comes out. Because a handler is just a function from request to response, you can test it by
      calling it - no server needed.
    ` },
    { kind: 'code', lang: 'python', code: md`
      from dataclasses import dataclass, field

      @dataclass
      class Request:
          method: str
          path: str
          headers: dict = field(default_factory=dict)
          params: dict = field(default_factory=dict)

      @dataclass
      class Response:
          status: int = 200
          body: object = None
          headers: dict = field(default_factory=dict)

      def get_user(req):
          return Response(body={"id": int(req.params["id"])})

      print(get_user(Request("GET", "/users/7", params={"id": "7"})))
    ` },
    { kind: 'text', md: md`
      ## Middleware: the onion
      **Middleware** is code that runs around **every** request: logging, timing, request IDs, CORS,
      authentication, turning exceptions into 500s. In code it is a function that takes the *next*
      handler and returns a new handler that wraps it - a closure, or a decorator applied by the framework.

      Code before \`next_handler(req)\` runs on the way **in**; code after it runs on the way **out**.
      A middleware may also **short-circuit**: return a 401 without calling \`next_handler\` at all.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        def tag(name):
            def middleware(next_handler):
                def handle(req):
                    print("in", name)
                    resp = next_handler(req)
                    print("out", name)
                    return resp
                return handle
            return middleware

        def handler(req):
            print("handler")
            return 200

        app = handler
        for mw in [tag("A"), tag("B")]:
            app = mw(app)
        app({})
      `,
      options: [
        'in A\nin B\nhandler\nout B\nout A',
        'in B\nin A\nhandler\nout A\nout B',
        'in A\nout A\nin B\nout B\nhandler',
        'in B\nin A\nhandler\nout B\nout A',
      ],
      answer: 1,
      explain:
        'The loop builds `B(A(handler))`: each wrap goes *around* the previous app, so the **last** one applied is the outermost and runs first. The way out mirrors the way in. Starlette/FastAPI behave the same: the middleware added last with `app.add_middleware` runs first.' },
    { kind: 'mcq', q: 'Which job belongs in middleware rather than in a route handler?',
      options: [
        'Computing the total price of an order',
        'Validating the body of `POST /tasks`',
        'Adding an `X-Request-ID` header to every response and logging its duration',
        'Deciding whether user 7 may edit task 12',
      ],
      answer: 2,
      explain:
        'Middleware is for **cross-cutting** concerns that apply to every request the same way. Price totals and body rules are specific to one endpoint. "May user 7 edit task 12?" needs the task\'s owner, so it lives in the service layer - middleware can establish *who* the user is, but not every per-resource rule.' },
    { kind: 'text', md: md`
      ## Exceptions to status codes
      One more common middleware: catch **domain exceptions** from deeper layers and map them to
      responses in **one** place - \`NotFound\` -> 404, \`Conflict\` -> 409 - and turn anything unexpected
      into a generic 500. Log the details on the server, but never send stack traces or internal
      messages to the client.
    ` },
    { kind: 'fill', q: 'Type the FastAPI decorator line that registers a GET handler for `/users/{user_id}` on `app`:',
      accept: ['@app.get("/users/{user_id}")', "@app.get('/users/{user_id}')"],
      explain: '`@app.get("/users/{user_id}")` adds a row to the routing table: method GET, that pattern, and the decorated function as the handler. A parameter named `user_id` in the function receives the captured segment.' },
    { kind: 'exercise', id: 'p4-routing-ex', lang: 'python',
      prompt: md`
        Build a tiny router. \`Router\` has:

        - \`add(method, pattern, handler)\` - patterns like \`/users/{user_id}/tasks/{task_id}\`.
        - \`dispatch(method, path)\` - returns whatever the matched handler returns. The handler is
          called with the path params as **keyword arguments** (string values): \`handler(user_id="7")\`.

        Rules:
        - Methods are case-insensitive (\`"get"\` = \`"GET"\`). Ignore any \`?query\` and a trailing \`/\`.
        - A \`{param}\` segment matches any **non-empty** segment; other segments must match exactly.
        - The first registered route that matches both method and path wins.
        - No route matches the path: return \`(404, {"error": "not found"})\`.
        - The path matches but not the method: \`(405, {"error": "method not allowed", "allow": [...]})\`
          with the allowed methods **sorted**.
      `,
      starter: md`
        class Router:
            def __init__(self):
                self.routes = []

            def add(self, method, pattern, handler):
                self.routes.append((method, pattern, handler))

            def dispatch(self, method, path):
                for m, pattern, handler in self.routes:
                    if m == method and pattern == path:
                        return handler()
                return 404, {"error": "not found"}
      `,
      solution: md`
        def split_path(path):
            return path.strip("/").split("/")


        def match(pattern_parts, parts):
            if len(pattern_parts) != len(parts):
                return None
            params = {}
            for p, v in zip(pattern_parts, parts):
                if p.startswith("{") and p.endswith("}"):
                    if v == "":
                        return None
                    params[p[1:-1]] = v
                elif p != v:
                    return None
            return params


        class Router:
            def __init__(self):
                self.routes = []

            def add(self, method, pattern, handler):
                self.routes.append((method.upper(), split_path(pattern), handler))

            def dispatch(self, method, path):
                method = method.upper()
                parts = split_path(path.split("?", 1)[0])
                allowed = set()
                for route_method, pattern_parts, handler in self.routes:
                    params = match(pattern_parts, parts)
                    if params is None:
                        continue
                    if route_method == method:
                        return handler(**params)
                    allowed.add(route_method)
                if allowed:
                    return 405, {"error": "method not allowed",
                                 "allow": sorted(allowed)}
                return 404, {"error": "not found"}
      `,
      tests: [
        { name: 'static route', code: md`
          r = Router()
          r.add("GET", "/health", lambda: (200, {"ok": True}))
          assert r.dispatch("GET", "/health") == (200, {"ok": True})
        ` },
        { name: 'path param is passed as a string keyword argument', code: md`
          r = Router()
          r.add("GET", "/users/{user_id}", lambda user_id: (200, user_id))
          assert r.dispatch("GET", "/users/42") == (200, "42"), r.dispatch("GET", "/users/42")
        ` },
        { name: 'several params', code: md`
          r = Router()
          r.add("GET", "/users/{uid}/tasks/{tid}", lambda uid, tid: (200, [uid, tid]))
          assert r.dispatch("GET", "/users/7/tasks/3") == (200, ["7", "3"])
        ` },
        { name: '404 when no pattern matches', code: md`
          r = Router()
          r.add("GET", "/users/{user_id}", lambda user_id: (200, user_id))
          for path in ["/users", "/users/42/extra", "/tasks/1"]:
              assert r.dispatch("GET", path) == (404, {"error": "not found"}), path
        ` },
        { name: '405 lists allowed methods, sorted', code: md`
          r = Router()
          r.add("PUT", "/tasks/{id}", lambda id: (200, "put"))
          r.add("GET", "/tasks/{id}", lambda id: (200, "get"))
          got = r.dispatch("DELETE", "/tasks/5")
          assert got == (405, {"error": "method not allowed", "allow": ["GET", "PUT"]}), got
        ` },
        { name: 'methods are case-insensitive', code: md`
          r = Router()
          r.add("post", "/tasks", lambda: (201, "created"))
          assert r.dispatch("POST", "/tasks") == (201, "created")
          assert r.dispatch("post", "/tasks") == (201, "created")
        ` },
        { name: 'query string and trailing slash are ignored', code: md`
          r = Router()
          r.add("GET", "/tasks/{id}", lambda id: (200, id))
          assert r.dispatch("GET", "/tasks/9?verbose=1") == (200, "9")
          assert r.dispatch("GET", "/tasks/9/") == (200, "9")
        ` },
        { name: 'empty segment does not match a param', code: md`
          r = Router()
          r.add("GET", "/users/{id}/tasks", lambda id: (200, id))
          assert r.dispatch("GET", "/users//tasks")[0] == 404
        ` },
        { name: 'first registered match wins', code: md`
          r = Router()
          r.add("GET", "/users/me", lambda: (200, "me"))
          r.add("GET", "/users/{id}", lambda id: (200, "user " + id))
          assert r.dispatch("GET", "/users/me") == (200, "me")
          assert r.dispatch("GET", "/users/5") == (200, "user 5")
        ` },
        { name: 'same path, different methods both work', code: md`
          r = Router()
          r.add("GET", "/tasks", lambda: (200, "list"))
          r.add("POST", "/tasks", lambda: (201, "create"))
          assert r.dispatch("POST", "/tasks") == (201, "create")
          assert r.dispatch("GET", "/tasks") == (200, "list")
        ` },
        { name: 'root path', code: md`
          r = Router()
          r.add("GET", "/", lambda: (200, "home"))
          assert r.dispatch("GET", "/") == (200, "home")
          assert r.dispatch("GET", "/x")[0] == 404
        ` },
      ],
      hints: [
        'Store patterns pre-split into segments. For each route, first ask "does the path match?" and only then "does the method match?" - that is what lets you tell 404 from 405.',
        'Normalize first: `method.upper()`, drop the query with `path.split("?", 1)[0]`, and split with `.strip("/").split("/")`. A param segment is one that starts with "{" and ends with "}".',
        'Collect methods of routes whose path matched into a set `allowed`. After the loop: if `allowed` is non-empty return the 405 with `sorted(allowed)`, else the 404. Call the handler with `handler(**params)`.',
      ] },
  ],
  cards: [
    { front: 'What is a routing table?', back: 'A lookup from (method, path pattern) to handler. The router splits the path into segments and matches literal segments exactly and {param} segments by capturing them.' },
    { front: 'What type are captured path params?', back: 'Strings. Converting and validating them (int, UUID) is a separate step; FastAPI does it from the type hint and answers 422 on failure.' },
    { front: '404 vs 405?', back: '404: no route matches the path. 405: the path matches, but not with this method (send an Allow header).' },
    { front: 'What is middleware?', back: 'A function that wraps the next handler: code before the call runs on the way in, code after on the way out; it can short-circuit. Used for cross-cutting concerns.' },
    { front: 'Middleware order when wrapping in a loop?', back: 'Each wrap goes around the previous app, so the last one applied is outermost and runs first.' },
    { front: 'Why declare /users/me before /users/{id}?', back: 'Routers like FastAPI match in declaration order; otherwise "me" is captured as an id.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          def auth(next_handler):
              def handle(req):
                  if req.get("token") != "s3cret":
                      print("auth: reject")
                      return 401
                  print("auth: ok")
                  return next_handler(req)
              return handle

          def handler(req):
              print("handler")
              return 200

          app = auth(handler)
          print(app({"token": "nope"}))
        `,
        options: [
          'auth: reject\nhandler\n401',
          'auth: reject\n401',
          'auth: reject\n200',
          'handler\nauth: reject\n401',
        ],
        answer: 1,
        explain:
          'The middleware **short-circuits**: it returns 401 without calling `next_handler`, so the handler never runs. This is why auth middleware protects every route at once.' },
      { kind: 'predict', lang: 'python',
        code: md`
          def counter(next_handler):
              count = 0
              def handle(req):
                  nonlocal count
                  count += 1
                  return f"{next_handler(req)}#{count}"
              return handle

          app = counter(lambda req: "ok")
          app("a")
          app("b")
          print(app("c"))
        `,
        options: ['ok#1', 'ok#3', 'ok#0', 'ok#2'],
        answer: 1,
        explain:
          'The middleware is built once, and its closure state lives as long as the app, shared by **every** request (and every user). Handy for counters, dangerous for per-request data: never stash the current user in a middleware variable.' },
      { kind: 'mcq', q: 'You want every request logged with its final status - including the ones rejected by auth. How should you order the middleware?',
        options: [
          'Auth outermost, logging inside it',
          'Logging outermost, auth inside it',
          'Order does not matter',
          'Put logging inside each handler instead',
        ],
        answer: 1,
        explain:
          'If auth is outside, it returns 401 before the request ever reaches the logger. The outermost layer sees everything that comes in and every response that goes out, so logging, request IDs and error handling usually sit on the outside.' },
      { kind: 'mcq', q: 'Which design uses the path and query string correctly?',
        options: [
          '`GET /tasks?id=17` to fetch task 17, `GET /tasks/open` to list open tasks',
          '`GET /tasks/17` to fetch task 17, `GET /tasks?status=open` to list open tasks',
          '`GET /tasks/17` to fetch task 17, `GET /tasks/status/open` to list open tasks',
          '`GET /task?id=17` and `GET /tasks?open`',
        ],
        answer: 1,
        explain:
          'An id identifies a resource, so it goes in the path. A status refines a listing, so it is a query filter. `/tasks/open` would also collide with `/tasks/{id}` in the router.' },
      { kind: 'mcq', q: 'An error-handling middleware catches an unexpected `KeyError(\'db_password\')` from a handler. What should the client receive?',
        options: [
          '500 with `{"error": "KeyError: \'db_password\'"}` so they can report it',
          '500 with a generic body like `{"error": "internal server error"}`, while the full traceback goes to the server logs',
          '404, because a key was not found',
          '200 with an empty body',
        ],
        answer: 1,
        explain:
          'Unexpected errors are bugs: 500. Error text can leak internals (config names, SQL, file paths), so log it server-side - ideally with a request ID you also return, so support can find the log line.' },
      { kind: 'mcq', q: 'Why are handlers that take a request object and return a response object easy to test?',
        options: [
          'Because they run faster than normal functions',
          'Because you can call them directly with a hand-built request and assert on the returned response - no server or network needed',
          'Because the framework tests them automatically',
          'Because request objects cannot contain bugs',
        ],
        answer: 1,
        explain:
          'A handler is just a function: input in, output out. That is the same reason FastAPI\'s TestClient can call your app in-process instead of over a socket.' },
      { kind: 'fill', q: 'Type the response header that a 405 response uses to list the supported methods:',
        accept: ['Allow', 'Allow:', 'allow'],
        explain: 'The `Allow` header, e.g. `Allow: GET, PUT`. It is required on 405 responses and turns the error into a hint.' },
    ],
    exercise: { kind: 'exercise', id: 'p4-routing-test', lang: 'python',
      prompt: md`
        Build a middleware stack. Requests are dicts \`{"method", "path", "headers"}\`; responses are dicts
        \`{"status": int, "body": ..., "headers": dict}\`. A handler takes a request and returns a response;
        a middleware takes the next handler and returns a new handler. Write:

        1. \`compose(handler, middlewares)\` - \`middlewares[0]\` is the **outermost** (runs first).
        2. \`error_middleware(next_handler)\` - calls next; maps \`NotFound\` to 404 and \`Forbidden\` to 403
           with body \`{"error": str(e)}\`; any other \`Exception\` to 500 with body
           \`{"error": "internal server error"}\` (never leak the message). Error responses have \`headers={}\`.
        3. \`make_auth_middleware(tokens)\` - \`tokens\` maps token -> username. Find the \`Authorization\`
           header **case-insensitively**; it must be \`Bearer <token>\` with a known token. Otherwise return 401,
           body \`{"error": "unauthorized"}\`, headers \`{"WWW-Authenticate": "Bearer"}\`, **without** calling next.
           On success set \`request["user"]\` and call next.
        4. \`make_request_id_middleware(new_id)\` - calls \`new_id()\` once per request, stores it in
           \`request["request_id"]\`, and adds header \`X-Request-ID\` to whatever response comes back.
      `,
      starter: md`
        class NotFound(Exception):
            pass


        class Forbidden(Exception):
            pass


        def compose(handler, middlewares):
            app = handler
            for mw in middlewares:
                app = mw(app)
            return app


        def error_middleware(next_handler):
            return next_handler


        def make_auth_middleware(tokens):
            def middleware(next_handler):
                return next_handler
            return middleware


        def make_request_id_middleware(new_id):
            def middleware(next_handler):
                return next_handler
            return middleware
      `,
      solution: md`
        class NotFound(Exception):
            pass


        class Forbidden(Exception):
            pass


        def compose(handler, middlewares):
            app = handler
            for mw in reversed(middlewares):
                app = mw(app)
            return app


        def error_middleware(next_handler):
            def handle(request):
                try:
                    return next_handler(request)
                except NotFound as e:
                    return {"status": 404, "body": {"error": str(e)}, "headers": {}}
                except Forbidden as e:
                    return {"status": 403, "body": {"error": str(e)}, "headers": {}}
                except Exception:
                    return {"status": 500,
                            "body": {"error": "internal server error"},
                            "headers": {}}
            return handle


        def make_auth_middleware(tokens):
            def middleware(next_handler):
                def handle(request):
                    value = ""
                    for name, v in request.get("headers", {}).items():
                        if name.lower() == "authorization":
                            value = v
                    scheme, _, token = value.partition(" ")
                    if scheme.lower() != "bearer" or token not in tokens:
                        return {"status": 401,
                                "body": {"error": "unauthorized"},
                                "headers": {"WWW-Authenticate": "Bearer"}}
                    request["user"] = tokens[token]
                    return next_handler(request)
                return handle
            return middleware


        def make_request_id_middleware(new_id):
            def middleware(next_handler):
                def handle(request):
                    rid = new_id()
                    request["request_id"] = rid
                    response = next_handler(request)
                    response["headers"]["X-Request-ID"] = rid
                    return response
                return handle
            return middleware
      `,
      tests: [
        { name: 'compose: first middleware is outermost', code: md`
          log = []
          def tag(name):
              def mw(nxt):
                  def handle(req):
                      log.append(name + " in")
                      resp = nxt(req)
                      log.append(name + " out")
                      return resp
                  return handle
              return mw
          def h(req):
              log.append("handler")
              return {"status": 200, "body": None, "headers": {}}
          compose(h, [tag("A"), tag("B")])({"headers": {}})
          assert log == ["A in", "B in", "handler", "B out", "A out"], log
        ` },
        { name: 'compose with no middleware calls the handler', code: md`
          ok = lambda req: {"status": 200, "body": "hi", "headers": {}}
          assert compose(ok, [])({})["body"] == "hi"
        ` },
        { name: 'error_middleware maps NotFound and Forbidden', code: md`
          def nf(req): raise NotFound("task 9 not found")
          def fb(req): raise Forbidden("not your task")
          r = error_middleware(nf)({})
          assert r == {"status": 404, "body": {"error": "task 9 not found"}, "headers": {}}, r
          r = error_middleware(fb)({})
          assert r["status"] == 403 and r["body"] == {"error": "not your task"}, r
        ` },
        { name: 'unexpected errors become a generic 500', code: md`
          def boom(req): raise KeyError("db_password")
          r = error_middleware(boom)({})
          assert r["status"] == 500, r
          assert "db_password" not in str(r), "500 must not leak internals"
        ` },
        { name: 'error_middleware passes normal responses through', code: md`
          ok = {"status": 201, "body": {"id": 1}, "headers": {"Location": "/t/1"}}
          assert error_middleware(lambda req: ok)({}) == ok
        ` },
        { name: 'auth rejects missing or bad credentials without calling next', code: md`
          calls = []
          def h(req):
              calls.append(req)
              return {"status": 200, "body": None, "headers": {}}
          app = make_auth_middleware({"t1": "ada"})(h)
          for headers in [{}, {"Authorization": "Bearer nope"},
                          {"Authorization": "Basic t1"}, {"Authorization": "Bearer"},
                          {"Authorization": "t1"}]:
              r = app({"headers": headers})
              assert r["status"] == 401, (headers, r)
              assert r["headers"] == {"WWW-Authenticate": "Bearer"}, r
          assert calls == [], "handler must not run for rejected requests"
        ` },
        { name: 'auth accepts a valid token, header name in any case', code: md`
          seen = []
          def h(req):
              seen.append(req["user"])
              return {"status": 200, "body": None, "headers": {}}
          app = make_auth_middleware({"t1": "ada", "t2": "linus"})(h)
          assert app({"headers": {"Authorization": "Bearer t1"}})["status"] == 200
          assert app({"headers": {"authorization": "Bearer t2"}})["status"] == 200
          assert seen == ["ada", "linus"], seen
        ` },
        { name: 'request id: one id per request, set on request and response', code: md`
          ids = iter(["r1", "r2"])
          seen = []
          def h(req):
              seen.append(req["request_id"])
              return {"status": 200, "body": None, "headers": {}}
          app = make_request_id_middleware(lambda: next(ids))(h)
          assert app({"headers": {}})["headers"]["X-Request-ID"] == "r1"
          assert app({"headers": {}})["headers"]["X-Request-ID"] == "r2"
          assert seen == ["r1", "r2"], seen
        ` },
        { name: 'full stack: 401 still gets a request id', code: md`
          app = compose(lambda req: {"status": 200, "body": None, "headers": {}},
                        [make_request_id_middleware(lambda: "rid"),
                         error_middleware,
                         make_auth_middleware({"t": "ada"})])
          r = app({"method": "GET", "path": "/x", "headers": {}})
          assert r["status"] == 401 and r["headers"]["X-Request-ID"] == "rid", r
        ` },
        { name: 'full stack: handler errors are mapped and tagged', code: md`
          def h(req):
              raise NotFound(f"nothing for {req['user']}")
          app = compose(h, [make_request_id_middleware(lambda: "rid"),
                            error_middleware,
                            make_auth_middleware({"t": "ada"})])
          r = app({"method": "GET", "path": "/x", "headers": {"Authorization": "Bearer t"}})
          assert r["status"] == 404, r
          assert r["body"] == {"error": "nothing for ada"}, r
          assert r["headers"]["X-Request-ID"] == "rid", r
        ` },
      ],
      hints: [
        'Each middleware has the same skeleton: `def handle(request): ...before...; response = next_handler(request); ...after...; return response`, and the outer function returns `handle`. Factories (`make_...`) add one more outer level that takes the config.',
        'For compose, wrapping in a loop makes the LAST item outermost - so loop over `reversed(middlewares)`. For errors, put `except NotFound` and `except Forbidden` before the catch-all `except Exception`.',
        'For auth, loop over `request["headers"].items()` comparing `name.lower() == "authorization"`, then `scheme, _, token = value.partition(" ")` and check `scheme.lower() == "bearer"` and `token in tokens`.',
      ] },
  },
};

export default lesson;

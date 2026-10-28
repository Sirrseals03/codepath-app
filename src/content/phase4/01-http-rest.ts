import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p4-http-rest',
  title: 'HTTP and REST API design',
  minutes: 17,
  summary:
    'Read raw HTTP the way a server does, choose the right method and status code, and design clean REST endpoints.',
  blocks: [
    { kind: 'text', md: md`
      Every backend you will build does one job over and over: **receive an HTTP request, send back an
      HTTP response**. Frameworks hide the details, but when something breaks (a mystery 415, a missing
      header, a customer charged twice) you need to see what is really on the wire.

      HTTP/1.1 is **plain text** sent over a TCP connection. The client speaks first and the server answers.
      HTTP is **stateless**: each request carries everything the server needs - who you are and what you want.
    ` },
    { kind: 'code', lang: 'text', code: md`
      POST /api/tasks?notify=true HTTP/1.1
      Host: api.example.com
      Content-Type: application/json
      Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
      Content-Length: 41

      {"title": "Ship v1", "due": "2026-11-01"}
    ` },
    { kind: 'text', md: md`
      ## Anatomy of a request
      1. **Request line**: method, target (path plus optional \`?query\`), protocol version.
      2. **Headers**: \`Name: value\` lines. Names are case-insensitive: \`content-type\` equals \`Content-Type\`.
      3. A **blank line** ends the headers. Every line ends with \`\r\n\` (CRLF).
      4. An optional **body**. \`Content-Type\` says how to read it; \`Content-Length\` says how many **bytes** it is.

      The response has the same shape, but starts with a **status line**:
    ` },
    { kind: 'code', lang: 'text', code: md`
      HTTP/1.1 201 Created
      Content-Type: application/json
      Location: /api/tasks/17

      {"id": 17, "title": "Ship v1", "done": false}
    ` },
    { kind: 'mcq', q: 'Which header tells the server how to interpret the request body?',
      options: ['Accept', 'Content-Type', 'Host', 'Authorization'],
      answer: 1,
      explain:
        '`Content-Type: application/json` describes the body being sent. `Accept` is the tempting wrong answer: it says what format the client wants *back*. Send JSON with the wrong Content-Type and many frameworks will not parse it as JSON, answering 415 or 422.' },
    { kind: 'text', md: md`
      ## Status codes: the server's verdict
      | Range | Meaning | Common codes |
      | --- | --- | --- |
      | 2xx | success | 200 OK, 201 Created, 204 No Content |
      | 3xx | look elsewhere / use your cache | 301 Moved Permanently, 304 Not Modified |
      | 4xx | the **client** must change something | 400, 401, 403, 404, 409, 422, 429 |
      | 5xx | the **server** failed | 500, 502, 503, 504 |

      The big split: **4xx** means "your request is wrong; sending it again won't help".
      **5xx** means "we broke; it may work later".
    ` },
    { kind: 'text', md: md`
      ## The 4xx codes you will use every week
      - **400 Bad Request**: malformed - unparseable JSON, broken syntax.
      - **401 Unauthorized**: not *authenticated* - missing or invalid credentials (misleading name).
      - **403 Forbidden**: authenticated, but not *allowed* to do this.
      - **404 Not Found** / **405 Method Not Allowed** (path exists, method doesn't).
      - **409 Conflict**: clashes with current state - duplicate email, stale version.
      - **422 Unprocessable Content**: well-formed but invalid values (FastAPI's validation error).
      - **429 Too Many Requests**: rate limited, slow down.
    ` },
    { kind: 'mcq', q: 'A client POSTs valid JSON to `/users`, but the email is already registered. Which status fits best?',
      options: ['400 Bad Request', '404 Not Found', '409 Conflict', '500 Internal Server Error'],
      answer: 2,
      explain:
        'The request is well-formed and valid on its own; it conflicts with the **current state** of the server, which is exactly 409. 400 would suggest the request itself is malformed, and 500 blames the server for something that is not a bug.' },
    { kind: 'text', md: md`
      ## Methods, safety and idempotency
      | Method | Use | Safe | Idempotent |
      | --- | --- | --- | --- |
      | GET | read | yes | yes |
      | POST | create, or trigger an action | no | no |
      | PUT | replace the whole resource | no | yes |
      | PATCH | change some fields | no | not guaranteed |
      | DELETE | remove | no | yes |

      **Safe**: does not change server state. **Idempotent**: sending it N times leaves the server in the
      same state as sending it once. This matters because networks fail, and clients, proxies and load
      balancers **retry**.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        users = {}
        next_id = 1

        def post_user(data):
            global next_id
            users[next_id] = data
            next_id += 1

        def put_user(uid, data):
            users[uid] = data

        put_user(10, {"name": "Ada"})
        put_user(10, {"name": "Ada"})   # retried
        post_user({"name": "Bob"})
        post_user({"name": "Bob"})      # retried
        print(len(users), sorted(users))
      `,
      options: ['2 [1, 10]', '3 [1, 2, 10]', '4 [1, 2, 10, 10]', '2 [10, 1]'],
      answer: 1,
      explain:
        'PUT names the exact resource, so repeating it overwrites user 10 with the same data: one user. POST lets the server pick the id, so the retry creates a **second** Bob (ids 1 and 2). That is how retried POSTs double-charge customers. Dict keys are unique, so "10, 10" is impossible.' },
    { kind: 'mcq', q: 'A request timed out and you do not know if the server processed it. Which one is safe to retry automatically?',
      options: [
        '`POST /payments` with `{"amount": 50}`',
        '`PUT /users/7/email` with `{"email": "ada@x.io"}`',
        '`POST /orders` with a cart',
        '`PATCH /counters/1` with `{"op": "increment"}`',
      ],
      answer: 1,
      explain:
        'PUT sets a value, so applying it twice gives the same result. The POSTs would create a second payment or order, and an "increment" PATCH would add 2 instead of 1 - PATCH is only idempotent if it sets values rather than changing them relative to the old state.' },
    { kind: 'text', md: md`
      ## REST resource design
      REST APIs model your data as **resources** addressed by URLs. The method is the verb, so paths are **nouns**:

      - Collections are **plural**: \`/tasks\`, and one item is \`/tasks/17\`. No \`/getTasks\` or \`/deleteTask?id=17\`.
      - **Nest** to show ownership, one level deep: \`/users/7/tasks\`. Deeper than that, link by id.
      - **Query params** filter, sort and paginate a collection: \`/tasks?status=open&sort=-due&limit=20&offset=40\`.

      Rule of thumb: the **path** says *which* resource; the **query** refines *how you view* a collection.
    ` },
    { kind: 'code', lang: 'text', code: md`
      GET    /tasks          list (filter with ?status=open)  200
      POST   /tasks          create                           201 + Location
      GET    /tasks/17       read one                         200 or 404
      PUT    /tasks/17       replace                          200
      PATCH  /tasks/17       update some fields               200
      DELETE /tasks/17       delete                           204, no body
      GET    /users/7/tasks  tasks owned by user 7            200
    ` },
    { kind: 'mcq', q: 'What is the most RESTful way to mark task 5 as done?',
      options: [
        '`POST /markTaskDone?id=5`',
        '`GET /tasks/5/done`',
        '`PATCH /tasks/5` with body `{"done": true}`',
        '`POST /tasks/5/update` with body `{"done": true}`',
      ],
      answer: 2,
      explain:
        'You are changing one field of an existing resource, which is PATCH on the resource URL. The GET version is actively dangerous: GET must be safe, and browsers, link previewers and crawlers fire GETs freely - one prefetch could complete your tasks. Verbs in paths (`markTaskDone`, `update`) duplicate what the method already says.' },
    { kind: 'text', md: md`
      ## JSON conventions
      Bodies are JSON with \`Content-Type: application/json\`. Great APIs are boringly consistent:
      one naming style (\`snake_case\` is common in Python), timestamps in ISO 8601 UTC
      (\`"2026-11-01T09:30:00Z"\`), one error shape everywhere, and list endpoints wrapped in an envelope:
    ` },
    { kind: 'code', lang: 'json', code: md`
      {
        "items": [{"id": 17, "title": "Ship v1", "done": false}],
        "total": 132,
        "limit": 20,
        "offset": 40
      }
    ` },
    { kind: 'mcq', q: 'Why return `{"items": [...], "total": 132}` from `GET /tasks` instead of a bare JSON list?',
      options: [
        'JSON does not allow a list at the top level',
        'You can add pagination info and metadata later without breaking existing clients',
        'Bare lists are slower to parse',
        'HTTP requires every body to be an object',
      ],
      answer: 1,
      explain:
        'A top-level list is valid JSON and valid HTTP. The point is evolution: once clients depend on a bare list, adding `total` or `next_cursor` is a breaking change. An envelope leaves room to grow.' },
    { kind: 'text', md: md`
      ## Talking to APIs with curl
      \`curl\` sends HTTP requests from the terminal - the fastest way to poke at an API (on your Mac
      it is preinstalled). \`-i\` shows the status line and response headers; \`-v\` also shows the request.
    ` },
    { kind: 'code', lang: 'bash', code: md`
      # GET with a query string (quote it: & is special in the shell)
      curl -i "http://localhost:8000/tasks?status=open&limit=5"

      # POST a JSON body
      curl -X POST http://localhost:8000/tasks \
        -H "Content-Type: application/json" \
        -d '{"title": "Write tests"}'

      # DELETE one task
      curl -i -X DELETE http://localhost:8000/tasks/5
    ` },
    { kind: 'fill', q: 'Complete the command so curl sends a DELETE request: `curl ____ http://localhost:8000/tasks/5`',
      accept: ['-X DELETE', '--request DELETE', '-XDELETE', '-i -X DELETE', '-X DELETE -i'],
      explain:
        '`-X DELETE` (long form `--request DELETE`) sets the method. Without it curl sends GET, or POST when you pass `-d` data.' },
    { kind: 'text', md: md`
      ## What a server does first: parse
      Before any of your code runs, the server splits the raw text at the **first** blank line
      (\`\r\n\r\n\`): the head above, the body below. Then it parses the request line and the headers.
      For the query string, Python's \`urllib.parse\` does the decoding for you.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from urllib.parse import urlsplit, parse_qs

        parts = urlsplit("/tasks?tag=home&tag=urgent&q=buy%20milk")
        print(parts.path)
        print(parse_qs(parts.query))
      `,
      options: [
        "/tasks\n{'tag': 'urgent', 'q': 'buy milk'}",
        "/tasks\n{'tag': ['home', 'urgent'], 'q': ['buy milk']}",
        "/tasks?tag=home\n{'tag': ['urgent'], 'q': ['buy%20milk']}",
        "/tasks\n{'tag': ['home', 'urgent'], 'q': ['buy%20milk']}",
      ],
      answer: 1,
      explain:
        'A query key can repeat, so `parse_qs` always maps each name to a **list** of values - even single ones. It also percent-decodes (`%20` becomes a space). A plain dict would silently keep only the last `tag`.' },
    { kind: 'exercise', id: 'p4-http-rest-ex', lang: 'python',
      prompt: md`
        Write \`parse_request(raw)\` that parses a raw HTTP/1.1 request string into a dict:

        \`\`\`python
        {"method": "GET", "path": "/tasks", "query": {...},
         "headers": {...}, "body": ""}
        \`\`\`

        - Lines end with \`\r\n\`. The head and body are separated by the **first** \`\r\n\r\n\`;
          the body is everything after it (\`""\` if there is none).
        - The request line must have exactly 3 parts (method, target, version) and the version must
          start with \`"HTTP/"\`; otherwise raise \`ValueError\`.
        - \`path\` is the target without the query string. \`query\` maps each name to a **list** of
          values (use \`parse_qs\` with \`keep_blank_values=True\`).
        - \`headers\` has **lowercased** names and stripped values. A header line without a \`:\`
          raises \`ValueError\`. Careful: values can contain \`:\` too (\`Host: localhost:8000\`).
      `,
      starter: md`
        from urllib.parse import urlsplit, parse_qs


        def parse_request(raw):
            # 1. split head and body at the first blank line
            # 2. parse the request line
            # 3. parse the headers
            pass
      `,
      solution: md`
        from urllib.parse import urlsplit, parse_qs


        def parse_request(raw):
            head, _, body = raw.partition("\r\n\r\n")
            lines = head.split("\r\n")
            parts = lines[0].split(" ")
            if len(parts) != 3 or not parts[2].startswith("HTTP/"):
                raise ValueError(f"bad request line: {lines[0]!r}")
            method, target, _version = parts
            url = urlsplit(target)
            headers = {}
            for line in lines[1:]:
                if ":" not in line:
                    raise ValueError(f"bad header line: {line!r}")
                name, value = line.split(":", 1)
                headers[name.strip().lower()] = value.strip()
            return {
                "method": method,
                "path": url.path,
                "query": parse_qs(url.query, keep_blank_values=True),
                "headers": headers,
                "body": body,
            }
      `,
      tests: [
        { name: 'parses a simple GET', code: md`
          r = parse_request("GET /tasks HTTP/1.1\r\nHost: api.test\r\n\r\n")
          assert r["method"] == "GET", r
          assert r["path"] == "/tasks", r
          assert r["query"] == {}, r
          assert r["headers"] == {"host": "api.test"}, r
          assert r["body"] == "", r
        ` },
        { name: 'query: repeated keys become lists and values are decoded', code: md`
          raw = "GET /search?q=buy%20milk&tag=a&tag=b HTTP/1.1\r\nHost: x\r\n\r\n"
          r = parse_request(raw)
          assert r["path"] == "/search", r["path"]
          assert r["query"] == {"q": ["buy milk"], "tag": ["a", "b"]}, r["query"]
        ` },
        { name: 'query keeps blank values', code: md`
          r = parse_request("GET /t?done=&x=1 HTTP/1.1\r\n\r\n")
          assert r["query"] == {"done": [""], "x": ["1"]}, r["query"]
        ` },
        { name: 'header names lowercased, values stripped', code: md`
          raw = "GET / HTTP/1.1\r\nContent-Type:   application/json  \r\nX-Request-ID: abc\r\n\r\n"
          h = parse_request(raw)["headers"]
          assert h == {"content-type": "application/json", "x-request-id": "abc"}, h
        ` },
        { name: 'header value may contain ":"', code: md`
          r = parse_request("GET / HTTP/1.1\r\nHost: localhost:8000\r\n\r\n")
          assert r["headers"]["host"] == "localhost:8000", r["headers"]
        ` },
        { name: 'POST body is kept exactly', code: md`
          import json
          body = '{"title": "Ship v1"}'
          raw = "POST /tasks HTTP/1.1\r\nContent-Type: application/json\r\n\r\n" + body
          r = parse_request(raw)
          assert r["method"] == "POST"
          assert r["body"] == body, r["body"]
          assert json.loads(r["body"]) == {"title": "Ship v1"}
        ` },
        { name: 'only the FIRST blank line splits head from body', code: md`
          raw = "POST /notes HTTP/1.1\r\nHost: x\r\n\r\nline1\r\n\r\nline2"
          assert parse_request(raw)["body"] == "line1\r\n\r\nline2"
        ` },
        { name: 'missing blank line still parses with empty body', code: md`
          r = parse_request("DELETE /tasks/5 HTTP/1.1\r\nHost: x")
          assert r["method"] == "DELETE" and r["path"] == "/tasks/5", r
          assert r["body"] == "", r
        ` },
        { name: 'bad request line raises ValueError', code: md`
          for bad in ["GET /\r\n\r\n", "GET / FTP/1.0\r\n\r\n", "GET /a b HTTP/1.1\r\n\r\n", ""]:
              try:
                  parse_request(bad)
              except ValueError:
                  pass
              else:
                  raise AssertionError(f"expected ValueError for {bad!r}")
        ` },
        { name: 'header line without ":" raises ValueError', code: md`
          try:
              parse_request("GET / HTTP/1.1\r\nHost x\r\n\r\n")
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
        ` },
      ],
      hints: [
        'Work top-down like a server: separate head from body first, then the first line, then the rest. `str.partition` splits at the first occurrence only.',
        '`head.split("\\r\\n")` gives the lines; `lines[0].split(" ")` must give exactly 3 parts. `urlsplit(target)` gives you `.path` and `.query`.',
        'For headers use `line.split(":", 1)` so only the first colon splits, then `.strip().lower()` the name and `.strip()` the value.',
      ] },
  ],
  cards: [
    { front: 'What are the parts of an HTTP request?', back: 'Request line (method, target, version), headers, a blank line (CRLF CRLF), then an optional body.' },
    { front: '4xx vs 5xx?', back: '4xx: the client must change the request (retrying the same one will not help). 5xx: the server failed; it may work later.' },
    { front: 'What does idempotent mean for an HTTP method?', back: 'Sending it N times leaves the server in the same state as sending it once. GET, PUT, DELETE are; POST is not.' },
    { front: 'What does "safe" mean for an HTTP method?', back: 'It does not change server state (GET, HEAD, OPTIONS). Never let a GET modify data.' },
    { front: '401 vs 403?', back: '401: not authenticated (who are you?). 403: authenticated but not allowed (I know you, but no).' },
    { front: 'REST path vs query string?', back: 'Path = which resource (plural nouns, ids: /users/7/tasks). Query = filter, sort, paginate a collection (?status=open&limit=20).' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          from urllib.parse import parse_qs
          print(parse_qs("a=1&a=2&b=&c"))
        `,
        options: [
          "{'a': ['1', '2'], 'b': [''], 'c': ['']}",
          "{'a': ['1', '2']}",
          "{'a': '2', 'b': '', 'c': ''}",
          "{'a': ['1', '2'], 'b': ['']}",
        ],
        answer: 1,
        explain:
          'By default `parse_qs` **drops** blank values: `b=` and a bare `c` vanish. That is why the exercise asked for `keep_blank_values=True` - otherwise `?done=` is indistinguishable from no filter at all.' },
      { kind: 'predict', lang: 'python',
        code: md`
          body = '{"name": "Zoë"}'
          print(len(body), len(body.encode("utf-8")))
        `,
        options: ['15 15', '15 16', '16 16', '14 16'],
        answer: 1,
        explain:
          'The string has 15 characters, but "ë" takes 2 bytes in UTF-8. `Content-Length` counts **bytes**, so a server that used `len(body)` here would send a wrong header and the client would cut off or hang waiting for the last byte.' },
      { kind: 'mcq', q: '`DELETE /tasks/5` returns 204. The client retries after a timeout and now gets 404. Is DELETE still idempotent?',
        options: [
          'No: the two responses differ, so it is not idempotent',
          'Yes: idempotency is about server state, and task 5 is gone either way',
          'Only if the server returns 204 both times',
          'No: only GET is idempotent',
        ],
        answer: 1,
        explain:
          'Idempotency is defined by the effect on the server, not by identical responses. After one DELETE or ten, task 5 does not exist. Returning 404 (or 204) on the repeat are both acceptable designs.' },
      { kind: 'mcq', q: 'Your API supports `GET` and `POST` on `/tasks`. A client sends `PUT /tasks`. What should it get back?',
        options: [
          '404 Not Found',
          '400 Bad Request',
          '405 Method Not Allowed, with an `Allow: GET, POST` header',
          '501 Not Implemented with a stack trace',
        ],
        answer: 2,
        explain:
          'The path exists, the method is not supported on it: 405. The `Allow` header tells the client what it can do instead. 404 would wrongly claim the resource does not exist.' },
      { kind: 'mcq', q: 'Which endpoint best fetches page 2 (20 per page) of user 7\'s completed tasks, newest first?',
        options: [
          '`POST /getTasks` with `{"user": 7, "done": true, "page": 2}`',
          '`GET /users/7/tasks/done/page/2`',
          '`GET /users/7/tasks?done=true&sort=-created_at&limit=20&offset=20`',
          '`GET /tasks/user=7&done=true&page=2`',
        ],
        answer: 2,
        explain:
          'The path identifies the collection (user 7\'s tasks); filtering, sorting and paging go in the query. Using POST for a read loses caching and safe retries; baking filters into the path creates an endless number of fake "resources".' },
      { kind: 'mcq', q: 'Users report occasional `502 Bad Gateway` errors. What does that most likely mean?',
        options: [
          'The client sent a malformed request',
          'A proxy or load balancer in front of your app got no valid response from it (crashed, restarting, or timed out)',
          'The resource was moved to a new URL',
          'The user is not logged in',
        ],
        answer: 1,
        explain:
          '502 comes from the gateway (nginx, a cloud load balancer) talking to your app, not from your app itself. Check whether app processes are crashing or restarting. 503 usually means "temporarily unavailable"; 504 means the upstream was too slow.' },
      { kind: 'mcq', q: '`POST /orders` timed out. The client cannot tell whether the order was created. What is the professional fix?',
        options: [
          'Never retry POST requests, ever',
          'Change the endpoint to GET so it can be retried',
          'Send a unique `Idempotency-Key` header; the server remembers keys and replays the first result for repeats',
          'Retry immediately in a tight loop until it succeeds',
        ],
        answer: 2,
        explain:
          'An idempotency key makes a non-idempotent operation safe to retry: the server stores the key with the outcome and returns that outcome for duplicates (Stripe works this way). Switching to GET breaks the "GET is safe" rule; never retrying leaves customers guessing.' },
      { kind: 'fill', q: 'Type the header line (name and value) that tells a server the request body is JSON:',
        accept: ['Content-Type: application/json', 'content-type: application/json', 'Content-type: application/json'],
        explain: '`Content-Type: application/json`. The name is case-insensitive; the media type is `application/json`.' },
    ],
    exercise: { kind: 'exercise', id: 'p4-http-rest-test', lang: 'python',
      prompt: md`
        Now the other direction. Write \`build_response(status, data=None, headers=None)\` that returns a raw
        HTTP/1.1 response string. Use the \`REASONS\` dict from the starter.

        - Status line: \`HTTP/1.1 <code> <reason>\`. A status not in \`REASONS\` raises \`ValueError\`.
        - If \`data\` is not \`None\`: the body is \`json.dumps(data, ensure_ascii=False)\` (keeps "é" as is),
          and the headers start with
          \`Content-Type: application/json\` then \`Content-Length: <n>\`, where n counts **UTF-8 bytes**.
        - If \`data\` is \`None\`: empty body and \`Content-Length: 0\` - except **204**, which sends no
          Content-Length at all. Passing data with 204 raises \`ValueError\` (204 means "no content").
        - Then any extra \`headers\` (a dict) in their given order.
        - Lines end with \`\r\n\`; a blank line (\`\r\n\`) separates head and body.
      `,
      starter: md`
        import json

        REASONS = {200: "OK", 201: "Created", 204: "No Content",
                   400: "Bad Request", 404: "Not Found",
                   409: "Conflict", 422: "Unprocessable Content",
                   500: "Internal Server Error"}


        def build_response(status, data=None, headers=None):
            body = json.dumps(data)
            return f"HTTP/1.1 {status}\r\n\r\n{body}"
      `,
      solution: md`
        import json

        REASONS = {200: "OK", 201: "Created", 204: "No Content",
                   400: "Bad Request", 404: "Not Found",
                   409: "Conflict", 422: "Unprocessable Content",
                   500: "Internal Server Error"}


        def build_response(status, data=None, headers=None):
            if status not in REASONS:
                raise ValueError(f"unknown status {status}")
            lines = [f"HTTP/1.1 {status} {REASONS[status]}"]
            body = ""
            if data is not None:
                if status == 204:
                    raise ValueError("204 responses cannot have a body")
                body = json.dumps(data, ensure_ascii=False)
                lines.append("Content-Type: application/json")
                lines.append(f"Content-Length: {len(body.encode('utf-8'))}")
            elif status != 204:
                lines.append("Content-Length: 0")
            for name, value in (headers or {}).items():
                lines.append(f"{name}: {value}")
            return "\r\n".join(lines) + "\r\n\r\n" + body
      `,
      tests: [
        { name: '201 with JSON body and a Location header', code: md`
          got = build_response(201, {"id": 1}, {"Location": "/tasks/1"})
          want = ("HTTP/1.1 201 Created\r\n"
                  "Content-Type: application/json\r\n"
                  "Content-Length: 9\r\n"
                  "Location: /tasks/1\r\n"
                  "\r\n"
                  '{"id": 1}')
          assert got == want, repr(got)
        ` },
        { name: 'Content-Length counts UTF-8 bytes, not characters', code: md`
          got = build_response(200, {"name": "Zoë"})
          assert "Content-Length: 16\r\n" in got, repr(got)
          assert got.endswith('\r\n\r\n{"name": "Zoë"}'), repr(got)
        ` },
        { name: '204 has no body and no Content-Length', code: md`
          got = build_response(204)
          assert got == "HTTP/1.1 204 No Content\r\n\r\n", repr(got)
        ` },
        { name: '204 with data raises ValueError', code: md`
          try:
              build_response(204, {"x": 1})
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
        ` },
        { name: 'no data on other statuses sends Content-Length: 0', code: md`
          got = build_response(404)
          assert got == "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n", repr(got)
        ` },
        { name: 'falsy data like [] or 0 is still a body', code: md`
          got = build_response(200, [])
          assert got.endswith("\r\n\r\n[]"), repr(got)
          assert "Content-Length: 2" in got, repr(got)
          assert build_response(200, 0).endswith("\r\n\r\n0")
        ` },
        { name: 'unknown status raises ValueError', code: md`
          try:
              build_response(299)
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError for 299")
        ` },
        { name: 'extra headers keep their order', code: md`
          got = build_response(200, None, {"X-B": "2", "X-A": "1"})
          assert got.index("X-B: 2") < got.index("X-A: 1"), repr(got)
        ` },
      ],
      hints: [
        'Build a list of header lines, then join with "\\r\\n" and add "\\r\\n\\r\\n" plus the body at the end.',
        'Check `data is not None` rather than `if data:` - an empty list or 0 is still a body that must be sent.',
        'Content-Length is `len(body.encode("utf-8"))`. Handle the 204 cases before adding any Content-Length line.',
      ] },
  },
};

export default lesson;

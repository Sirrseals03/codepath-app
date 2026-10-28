import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p4-calling-apis',
  title: 'Calling other APIs reliably',
  minutes: 17,
  summary:
    'Consume third-party APIs like a professional: timeouts, status checks, pagination, rate limits, retries with backoff and jitter, idempotency keys and caching.',
  blocks: [
    { kind: 'text', md: md`
      Your backend is also a **client**: it charges cards through Stripe, sends email, calls a weather API
      or another team's service. Those calls cross a network, and networks fail in every way possible:
      slow responses, dropped connections, rate limits, outages, and "it worked but the reply got lost".

      Reliable clients assume failure and handle it on purpose. Two popular libraries (installed on your Mac):
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      import requests   # pip install requests

      resp = requests.get(
          "https://api.github.com/repos/python/cpython/issues",
          params={"state": "open", "per_page": 50},
          headers={"Accept": "application/vnd.github+json"},
          timeout=(3.05, 10),        # connect, read (seconds)
      )
      resp.raise_for_status()        # HTTPError on 4xx/5xx
      issues = resp.json()
      print(resp.headers.get("Link"))   # where the next page is
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      import httpx      # pip install httpx (also has an async client)

      with httpx.Client(base_url="https://api.example.com",
                        timeout=5.0,
                        headers={"Authorization": f"Bearer {TOKEN}"}) as client:
          r = client.get("/orders", params={"status": "paid"})
          if r.status_code == 429:
              wait = int(r.headers.get("Retry-After", "1"))
          r.raise_for_status()
          orders = r.json()
    ` },
    { kind: 'mcq', q: 'You call `requests.get(url)` with no `timeout`. The remote server accepts the connection, then never answers. What happens?',
      options: [
        'requests gives up after its default 30 seconds',
        'The call can wait forever, tying up that worker',
        'It raises immediately because the server is slow',
        'It retries automatically three times',
      ],
      answer: 1,
      explain:
        '`requests` has **no default timeout**. Under load, every stuck call holds a worker until your whole API stops responding. Always pass `timeout=`. (httpx defaults to 5 seconds - but be explicit anyway.)' },
    { kind: 'text', md: md`
      ## Check the status, then classify
      Never use \`resp.json()\` without checking the status first - an error page parsed as data causes
      confusing bugs three layers later. Then decide: is retrying **useful**?

      | Retry? | Cases |
      | --- | --- |
      | yes, with backoff | timeouts, connection errors, 429, 502, 503, 504 |
      | no - fix the request | 400, 401, 403, 404, 409, 422 |
      | carefully | 500 (may be a bug), and any non-idempotent request (POST) |
    ` },
    { kind: 'mcq', q: 'Which response is worth retrying automatically?',
      options: ['400 Bad Request', '404 Not Found', '503 Service Unavailable', '422 Unprocessable Content'],
      answer: 2,
      explain:
        '503 means "temporarily unavailable" - waiting and retrying often works. The 4xx responses describe a problem with *your request*; sending the identical request again gets the identical answer, and just adds load.' },
    { kind: 'text', md: md`
      ## Pagination
      APIs return big collections in **pages**. Two styles:

      - **Offset/page**: \`?limit=50&offset=100\` or \`?page=3\`. Simple and lets you jump to page 7, but items
        shift when data changes between requests, and large offsets get slow.
      - **Cursor**: each response includes \`next_cursor\` (an opaque token); send it back to get the next page.
        Stable under inserts and deletes, and efficient. Stop when the cursor is empty.
    ` },
    { kind: 'code', lang: 'python', code: md`
      PAGES = {
          None: {"items": [1, 2], "next_cursor": "c1"},
          "c1": {"items": [3, 4], "next_cursor": "c2"},
          "c2": {"items": [5], "next_cursor": None},
      }

      def get_page(cursor):          # a fake API
          return PAGES[cursor]

      items, cursor = [], None
      while True:
          page = get_page(cursor)
          items.extend(page["items"])
          cursor = page["next_cursor"]
          if cursor is None:
              break
      print(items)
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        data = ["a", "b", "c", "d", "e"]

        def page(offset, limit=2):
            return data[offset:offset + limit]

        seen = page(0)
        data.remove("a")        # someone deletes "a" meanwhile
        seen += page(2)
        seen += page(4)
        print(seen)
      `,
      options: [
        "['a', 'b', 'c', 'd', 'e']",
        "['a', 'b', 'd', 'e']",
        "['a', 'b', 'c', 'd']",
        "['a', 'b', 'b', 'c', 'd', 'e']",
      ],
      answer: 1,
      explain:
        'After the delete, everything shifts left by one: "c" moves to offset 1, which you already read. Offset paging silently **skipped** an item (an insert would duplicate one instead). Cursors avoid this because they point at a position in the data, not a count.' },
    { kind: 'text', md: md`
      ## Rate limits, backoff and jitter
      Most APIs cap how fast you may call them. Exceed it and you get **429 Too Many Requests**, usually with a
      \`Retry-After\` header (seconds to wait). Respect it.

      For other transient failures, wait longer after each failure: **exponential backoff**
      (\`base * 2 ** attempt\`, capped). Add **jitter** - randomness - so a thousand clients that failed at
      the same moment don't all retry at the same moment and knock the service over again.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        base, cap = 0.5, 4.0
        delays = [min(cap, base * 2 ** a) for a in range(5)]
        print(delays)
      `,
      options: [
        '[0.5, 1.0, 2.0, 4.0, 8.0]',
        '[0.5, 1.0, 2.0, 4.0, 4.0]',
        '[1.0, 2.0, 4.0, 4.0, 4.0]',
        '[0.5, 1.0, 1.5, 2.0, 2.5]',
      ],
      answer: 1,
      explain:
        'Attempt 0 waits `0.5 * 2**0 = 0.5`, then 1.0, 2.0, 4.0; attempt 4 would be 8.0 but the cap keeps it at 4.0. Without a cap, the tenth retry would wait over four minutes. The last option is linear growth, not exponential.' },
    { kind: 'code', lang: 'python', code: md`
      import random

      random.seed(7)   # deterministic for the demo

      def full_jitter(attempt, base=0.5, cap=8.0):
          return random.uniform(0, min(cap, base * 2 ** attempt))

      print([round(full_jitter(a), 2) for a in range(5)])
    ` },
    { kind: 'text', md: md`
      ## Idempotency keys
      A \`POST /payments\` times out. Did it go through? Retrying might charge twice; not retrying might
      charge zero times. The fix: the client generates a unique **idempotency key** (\`uuid.uuid4()\`) for the
      *operation* and sends it as an \`Idempotency-Key\` header. The server stores each key with its result;
      a repeat with the same key gets the stored result instead of a second charge. Stripe and many payment
      APIs work this way.
    ` },
    { kind: 'mcq', q: 'Where should the idempotency key be generated in a retry loop?',
      code: md`
        # A
        for attempt in range(4):
            key = str(uuid.uuid4())
            resp = send(order, key)

        # B
        key = str(uuid.uuid4())
        for attempt in range(4):
            resp = send(order, key)
      `,
      lang: 'python',
      options: [
        'A: a fresh key per attempt is more secure',
        'B: one key for the logical operation, reused by every retry',
        'Either one works',
        'Neither: keys belong in the response',
      ],
      answer: 1,
      explain:
        'The server deduplicates by key. In A every retry looks like a brand-new payment, so the key protects nothing. Generate it once per *operation*, before the loop, and reuse it.' },
    { kind: 'text', md: md`
      ## Caching and failing fast
      - **Cache** responses that change rarely (exchange rates, config) for a **TTL**. It cuts latency, cost and
        rate-limit pressure. Never cache per-user data under a shared key. HTTP also has built-in validation:
        send \`If-None-Match: <etag>\` and a \`304 Not Modified\` means "your copy is still good".
      - When a dependency is down, don't make every request wait through timeouts and retries. A **circuit
        breaker** stops calling it for a while after repeated failures and fails fast instead.
    ` },
    { kind: 'code', lang: 'python', code: md`
      class TTLCache:
          def __init__(self, ttl, clock):
              self.ttl, self.clock = ttl, clock
              self.data = {}

          def get(self, key):
              entry = self.data.get(key)
              if entry is None or self.clock() >= entry[1]:
                  return None
              return entry[0]

          def set(self, key, value):
              self.data[key] = (value, self.clock() + self.ttl)

      now = [0]
      cache = TTLCache(60, lambda: now[0])
      cache.set("rates", {"EUR": 1.08})
      now[0] = 59
      print(cache.get("rates"))
      now[0] = 60
      print(cache.get("rates"))
    ` },
    { kind: 'fill', q: 'Type the name of the response header that tells a client how many seconds to wait after a 429:',
      accept: ['Retry-After', 'retry-after', 'Retry-After:'],
      explain: '`Retry-After`, e.g. `Retry-After: 30`. It can also be an HTTP date. 503 responses may send it too.' },
    { kind: 'exercise', id: 'p4-calling-apis-ex', lang: 'python',
      prompt: md`
        Write \`fetch_all(get_page, sleep, max_retries=3, base_delay=0.5)\` that downloads every item from a
        cursor-paginated API. Both \`get_page\` and \`sleep\` are **injected**, so tests use fakes and nothing
        really waits.

        - \`get_page(cursor)\` returns \`{"items": [...], "next_cursor": str or None}\`; start with \`None\` and
          stop when \`next_cursor\` is \`None\`. Return all items in order.
        - On \`RateLimited\`, call \`sleep(e.retry_after)\`. On any other \`TransientError\`, call
          \`sleep(base_delay * 2 ** n)\` where \`n\` is how many retries this page already had (0, 1, 2...).
          Then retry the **same** cursor.
        - At most \`max_retries\` retries per page (the count resets for each new page). When they are used up,
          re-raise the last error - without sleeping first.
        - Any other exception propagates immediately.
        - If a \`next_cursor\` repeats one you already followed, raise \`RuntimeError\` (avoid infinite loops).
      `,
      starter: md`
        class TransientError(Exception):
            pass


        class RateLimited(TransientError):
            def __init__(self, retry_after):
                super().__init__(f"rate limited, retry in {retry_after}s")
                self.retry_after = retry_after


        def fetch_all(get_page, sleep, max_retries=3, base_delay=0.5):
            items = []
            cursor = None
            while True:
                page = get_page(cursor)
                items.extend(page["items"])
                cursor = page["next_cursor"]
                if cursor is None:
                    return items
      `,
      solution: md`
        class TransientError(Exception):
            pass


        class RateLimited(TransientError):
            def __init__(self, retry_after):
                super().__init__(f"rate limited, retry in {retry_after}s")
                self.retry_after = retry_after


        def fetch_page(get_page, cursor, sleep, max_retries, base_delay):
            for attempt in range(max_retries + 1):
                try:
                    return get_page(cursor)
                except RateLimited as e:
                    if attempt == max_retries:
                        raise
                    sleep(e.retry_after)
                except TransientError:
                    if attempt == max_retries:
                        raise
                    sleep(base_delay * 2 ** attempt)


        def fetch_all(get_page, sleep, max_retries=3, base_delay=0.5):
            items, cursor, followed = [], None, set()
            while True:
                page = fetch_page(get_page, cursor, sleep, max_retries, base_delay)
                items.extend(page["items"])
                cursor = page["next_cursor"]
                if cursor is None:
                    return items
                if cursor in followed:
                    raise RuntimeError(f"cursor {cursor!r} repeated")
                followed.add(cursor)
      `,
      tests: [
        { name: 'single page, no sleeping', code: md`
          from unittest.mock import Mock
          sleeps = []
          api = Mock(side_effect=[{"items": [1, 2], "next_cursor": None}])
          assert fetch_all(api, sleeps.append) == [1, 2]
          assert sleeps == [] and api.call_count == 1
        ` },
        { name: 'follows cursors in order', code: md`
          from unittest.mock import Mock, call
          api = Mock(side_effect=[
              {"items": [1, 2], "next_cursor": "c1"},
              {"items": [3], "next_cursor": "c2"},
              {"items": [4, 5], "next_cursor": None}])
          assert fetch_all(api, lambda s: None) == [1, 2, 3, 4, 5]
          assert api.call_args_list == [call(None), call("c1"), call("c2")], api.call_args_list
        ` },
        { name: 'retries transient errors with exponential backoff', code: md`
          from unittest.mock import Mock, call
          sleeps = []
          api = Mock(side_effect=[TransientError(), TransientError(),
                                  {"items": ["x"], "next_cursor": None}])
          assert fetch_all(api, sleeps.append) == ["x"]
          assert sleeps == [0.5, 1.0], sleeps
          assert api.call_args_list == [call(None)] * 3, "retry the same cursor"
        ` },
        { name: 'retry count resets for each page', code: md`
          from unittest.mock import Mock, call
          sleeps = []
          api = Mock(side_effect=[
              TransientError(), {"items": [1], "next_cursor": "c1"},
              TransientError(), TransientError(), {"items": [2], "next_cursor": None}])
          assert fetch_all(api, sleeps.append) == [1, 2]
          assert sleeps == [0.5, 0.5, 1.0], sleeps
          assert api.call_args_list[2:] == [call("c1")] * 3, api.call_args_list
        ` },
        { name: 'gives up after max_retries without a final sleep', code: md`
          from unittest.mock import Mock
          sleeps = []
          api = Mock(side_effect=[TransientError("down")] * 4)
          try:
              fetch_all(api, sleeps.append)
          except TransientError:
              pass
          else:
              raise AssertionError("expected the last TransientError")
          assert api.call_count == 4, api.call_count
          assert sleeps == [0.5, 1.0, 2.0], sleeps
        ` },
        { name: 'respects max_retries and base_delay arguments', code: md`
          from unittest.mock import Mock
          sleeps = []
          api = Mock(side_effect=[TransientError(), TransientError()])
          try:
              fetch_all(api, sleeps.append, max_retries=1, base_delay=2)
          except TransientError:
              pass
          else:
              raise AssertionError("expected TransientError")
          assert sleeps == [2], sleeps
        ` },
        { name: 'RateLimited waits exactly retry_after', code: md`
          from unittest.mock import Mock
          sleeps = []
          api = Mock(side_effect=[TransientError(), RateLimited(7), TransientError(),
                                  {"items": [1], "next_cursor": None}])
          assert fetch_all(api, sleeps.append) == [1]
          assert sleeps == [0.5, 7, 2.0], sleeps
        ` },
        { name: 'other errors propagate immediately', code: md`
          from unittest.mock import Mock
          sleeps = []
          api = Mock(side_effect=[ValueError("400 bad request"), {"items": [], "next_cursor": None}])
          try:
              fetch_all(api, sleeps.append)
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
          assert api.call_count == 1 and sleeps == [], (api.call_count, sleeps)
        ` },
        { name: 'detects a cursor loop', code: md`
          PAGES = {None: {"items": [1], "next_cursor": "a"},
                   "a": {"items": [2], "next_cursor": "b"},
                   "b": {"items": [3], "next_cursor": "a"}}
          calls = []
          def api(cursor):
              calls.append(cursor)
              if len(calls) > 20:
                  raise AssertionError("still paging after 20 calls: detect the repeated cursor")
              return PAGES[cursor]
          try:
              fetch_all(api, lambda s: None)
          except RuntimeError:
              pass
          else:
              raise AssertionError("expected RuntimeError for the repeated cursor")
        ` },
        { name: 'empty pages are fine', code: md`
          from unittest.mock import Mock
          api = Mock(side_effect=[{"items": [], "next_cursor": "c1"},
                                  {"items": [3], "next_cursor": None}])
          assert fetch_all(api, lambda s: None) == [3]
        ` },
      ],
      hints: [
        'Split it in two: `fetch_page(...)` gets ONE page with retries, and `fetch_all` loops over cursors calling it. Keep a set of cursors you already followed for the loop check.',
        'In `fetch_page`, loop `for attempt in range(max_retries + 1)` and `return get_page(cursor)` inside `try`. `RateLimited` is a subclass of `TransientError`, so its `except` clause must come first.',
        'In each except clause: `if attempt == max_retries: raise` (re-raises the current error, no sleep), otherwise sleep `e.retry_after` or `base_delay * 2 ** attempt`. Exceptions you do not catch propagate on their own.',
      ] },
  ],
  cards: [
    { front: 'Why always pass a timeout?', back: 'Without one (the default in requests), a hung server can block a worker forever; enough of them and your whole API stalls.' },
    { front: 'Which failures are worth retrying?', back: 'Timeouts, connection errors, 429, 502, 503, 504. Not 400/401/403/404/422 - the same request will fail the same way.' },
    { front: 'Offset vs cursor pagination?', back: 'Offset: simple, jumpable, but skips or duplicates items when data changes and gets slow when deep. Cursor: stable and efficient; follow next_cursor until it is empty.' },
    { front: 'Exponential backoff with jitter?', back: 'Wait base * 2**attempt (capped), randomized (e.g. uniform(0, that)), so clients back off fast and do not retry in sync.' },
    { front: 'What is an idempotency key?', back: 'A unique id per logical operation sent in a header; the server stores it with the result, so retries of the same operation are not executed twice.' },
    { front: 'What does 429 + Retry-After mean?', back: 'You are rate limited; wait that many seconds (or until that date) before trying again.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          attempts = 0

          def flaky():
              global attempts
              attempts += 1
              if attempts < 3:
                  raise TimeoutError
              return "ok"

          for i in range(5):
              try:
                  result = flaky()
                  break
              except TimeoutError:
                  continue
          print(result, attempts, i)
        `,
        options: ['ok 3 2', 'ok 3 3', 'ok 5 4', 'ok 2 2'],
        answer: 0,
        explain:
          'Calls 1 and 2 time out (i = 0, 1); call 3 succeeds at i = 2 and `break` stops the loop, so `i` stays 2. The loop variable keeps its last value after the loop - handy for logging "succeeded on attempt N".' },
      { kind: 'predict', lang: 'python',
        code: md`
          cache, calls = {}, []

          def get_count(key, fetch):
              if cache.get(key):
                  return cache[key]
              cache[key] = fetch()
              return cache[key]

          fetch = lambda: calls.append(1) or 0
          get_count("unread", fetch)
          get_count("unread", fetch)
          print(len(calls))
        `,
        options: ['1', '2', '0', 'KeyError'],
        answer: 1,
        explain:
          'The cached value is `0`, which is falsy, so `if cache.get(key):` treats a hit as a miss and fetches again. Same bug for `[]`, `""` and `False`. Test membership with `if key in cache:` (or compare to a sentinel).' },
      { kind: 'mcq', q: 'An API had a 2-minute outage. When it recovers, it instantly falls over again. Thousands of clients use backoff without jitter. Why?',
        options: [
          'Backoff is too slow',
          'Clients that failed at the same moment retry at the same moments, hitting the API in synchronized waves (thundering herd)',
          'The clients should have used offset pagination',
          'The API should return 404 during outages',
        ],
        answer: 1,
        explain:
          'Deterministic backoff keeps clients in lockstep: all wait 1 s, then 2 s, then 4 s together. Jitter spreads the retries out over time, which is why AWS and Google recommend "full jitter".' },
      { kind: 'mcq', q: 'You sync a social feed where new posts arrive every second. Which pagination keeps you from missing or repeating posts?',
        options: [
          '`?page=N` with 50 per page',
          '`?offset=N&limit=50`',
          'A cursor such as `?after=<id of the last post seen>`',
          'Fetch everything in one huge request',
        ],
        answer: 2,
        explain:
          'With pages and offsets, every new post shifts what "page 3" means, so you see duplicates or gaps. A cursor anchors on a specific item, so inserts elsewhere do not move your position.' },
      { kind: 'mcq', q: 'A payment provider is down. Each of your requests now spends 10 s timing out, times 4 retries, and your API\'s workers are all stuck waiting. Which pattern addresses this?',
        options: [
          'More retries with longer timeouts',
          'A circuit breaker: after repeated failures, stop calling for a while and fail fast (or queue the work)',
          'Remove the timeout',
          'Cache payment responses for an hour',
        ],
        answer: 1,
        explain:
          'Retries help with blips, not outages. A circuit breaker "opens" after N failures and rejects calls immediately for a cool-down period, then lets a trial request through. Your API stays responsive and the failing service gets room to recover.' },
      { kind: 'mcq', q: 'You cache responses of `GET /me` (the current user\'s profile) keyed only by URL for 5 minutes. What happens?',
        options: [
          'Nothing bad; it is a GET',
          'Users get each other\'s profiles, because every user requests the same URL',
          'The cache never hits',
          'The responses become 304s',
        ],
        answer: 1,
        explain:
          'The URL is the same for everyone; the user comes from the auth header. Per-user data needs the user id in the cache key - or no shared cache at all. This exact bug has leaked private data at real companies.' },
      { kind: 'mcq', q: 'A client retries **every** non-2xx response up to 5 times. What is wrong with that?',
        options: [
          'Nothing: more retries means more reliability',
          '4xx errors like 400, 401 or 422 will fail identically every time, so it multiplies load and delays the real error',
          'It should retry 10 times',
          'It should only retry 404s',
        ],
        answer: 1,
        explain:
          'Retry only failures that can succeed later (timeouts, 429, 502-504). A bad request stays bad; surface the error immediately so a human or the calling code can fix it.' },
      { kind: 'fill', q: 'Type a Python expression (using the uuid module) that creates a random idempotency key string:',
        accept: ['str(uuid.uuid4())', 'uuid.uuid4().hex', 'str(uuid4())', 'uuid4().hex', 'uuid.uuid4()'],
        explain: '`str(uuid.uuid4())` gives a random 128-bit id like "9b2c...". Generate it once per operation and reuse it on every retry.' },
    ],
    exercise: { kind: 'exercise', id: 'p4-calling-apis-test', lang: 'python',
      prompt: md`
        Write \`call_with_retries(send, sleep, rand, make_key, max_attempts=4, base=0.5, cap=8.0)\`, a
        production-style retry wrapper. Everything is injected, so tests control time and randomness.

        - Call \`make_key()\` **once** and pass that same idempotency key to every \`send(key)\` call.
        - \`send(key)\` returns \`{"status": int, "headers": dict, "body": ...}\` or raises.
        - Retry on status 429, 502, 503, 504 and on \`ConnectionError\` / \`TimeoutError\`. Return any other
          response immediately; let other exceptions propagate.
        - Delay before the next attempt (attempt numbers start at 0): if the response has a \`Retry-After\`
          header (name in any case) holding a non-negative integer, wait that long - but if it is **greater than
          \`cap\`**, give up and return that response. Otherwise wait \`rand(0, min(cap, base * 2 ** attempt))\` (full jitter).
        - Make at most \`max_attempts\` attempts and don't sleep after the last one. If all fail, return the last
          response, or raise the last exception if the last attempt raised.
      `,
      starter: md`
        RETRYABLE = {429, 502, 503, 504}


        def call_with_retries(send, sleep, rand, make_key,
                              max_attempts=4, base=0.5, cap=8.0):
            for attempt in range(max_attempts):
                resp = send(make_key())
                if resp["status"] not in RETRYABLE:
                    return resp
                sleep(base * 2 ** attempt)
            return resp
      `,
      solution: md`
        RETRYABLE = {429, 502, 503, 504}


        def retry_after(resp):
            for name, value in resp["headers"].items():
                if name.lower() == "retry-after":
                    value = str(value).strip()
                    return int(value) if value.isdigit() else None
            return None


        def call_with_retries(send, sleep, rand, make_key,
                              max_attempts=4, base=0.5, cap=8.0):
            key = make_key()
            for attempt in range(max_attempts):
                resp, error = None, None
                try:
                    resp = send(key)
                except (ConnectionError, TimeoutError) as e:
                    error = e
                if resp is not None and resp["status"] not in RETRYABLE:
                    return resp
                if attempt == max_attempts - 1:
                    break
                wait = retry_after(resp) if resp is not None else None
                if wait is not None and wait > cap:
                    return resp
                if wait is None:
                    wait = rand(0, min(cap, base * 2 ** attempt))
                sleep(wait)
            if error is not None:
                raise error
            return resp
      `,
      tests: [
        { name: 'success on the first try: one call, no sleep', code: md`
          from unittest.mock import Mock
          ok = {"status": 200, "headers": {}, "body": "done"}
          send, sleep = Mock(return_value=ok), Mock()
          got = call_with_retries(send, sleep, Mock(), lambda: "key-1")
          assert got == ok
          send.assert_called_once_with("key-1")
          sleep.assert_not_called()
        ` },
        { name: 'non-retryable statuses return immediately', code: md`
          from unittest.mock import Mock
          for status in (400, 404, 409, 500):
              resp = {"status": status, "headers": {}, "body": None}
              send, sleep = Mock(return_value=resp), Mock()
              assert call_with_retries(send, sleep, Mock(), lambda: "k") == resp
              assert send.call_count == 1 and not sleep.called, status
        ` },
        { name: 'retries 503 with full jitter', code: md`
          from unittest.mock import Mock, call
          bad = {"status": 503, "headers": {}, "body": None}
          ok = {"status": 200, "headers": {}, "body": "ok"}
          send = Mock(side_effect=[bad, bad, ok])
          sleep, rand = Mock(), Mock(return_value=0.25)
          assert call_with_retries(send, sleep, rand, lambda: "k") == ok
          assert rand.call_args_list == [call(0, 0.5), call(0, 1.0)], rand.call_args_list
          assert sleep.call_args_list == [call(0.25), call(0.25)]
        ` },
        { name: 'backoff is capped, last response returned after max attempts', code: md`
          from unittest.mock import Mock, call
          bad = {"status": 502, "headers": {}, "body": None}
          send, sleep = Mock(return_value=bad), Mock()
          rand = Mock(side_effect=lambda lo, hi: hi)
          got = call_with_retries(send, sleep, rand, lambda: "k", max_attempts=5, base=1, cap=3)
          assert got == bad and send.call_count == 5
          assert sleep.call_args_list == [call(1), call(2), call(3), call(3)], sleep.call_args_list
        ` },
        { name: 'Retry-After is honored (any header case)', code: md`
          from unittest.mock import Mock, call
          limited = {"status": 429, "headers": {"retry-after": "2"}, "body": None}
          ok = {"status": 200, "headers": {}, "body": "ok"}
          send, sleep, rand = Mock(side_effect=[limited, ok]), Mock(), Mock()
          assert call_with_retries(send, sleep, rand, lambda: "k") == ok
          assert sleep.call_args_list == [call(2)], sleep.call_args_list
          rand.assert_not_called()
        ` },
        { name: 'Retry-After above the cap: give up, no sleep', code: md`
          from unittest.mock import Mock
          limited = {"status": 429, "headers": {"Retry-After": "120"}, "body": None}
          send, sleep = Mock(return_value=limited), Mock()
          assert call_with_retries(send, sleep, Mock(), lambda: "k") == limited
          assert send.call_count == 1 and not sleep.called
        ` },
        { name: 'non-integer Retry-After falls back to jitter', code: md`
          from unittest.mock import Mock, call
          r = {"status": 503, "headers": {"Retry-After": "Wed, 21 Oct 2026 07:28:00 GMT"}, "body": None}
          ok = {"status": 200, "headers": {}, "body": "ok"}
          send, sleep, rand = Mock(side_effect=[r, ok]), Mock(), Mock(return_value=0.1)
          assert call_with_retries(send, sleep, rand, lambda: "k") == ok
          assert sleep.call_args_list == [call(0.1)]
        ` },
        { name: 'network errors are retried', code: md`
          from unittest.mock import Mock
          ok = {"status": 201, "headers": {}, "body": {"id": 1}}
          send = Mock(side_effect=[TimeoutError(), ConnectionError(), ok])
          sleep = Mock()
          assert call_with_retries(send, sleep, Mock(return_value=0), lambda: "k") == ok
          assert sleep.call_count == 2
        ` },
        { name: 'raises the last network error when attempts run out', code: md`
          from unittest.mock import Mock
          send = Mock(side_effect=[TimeoutError(), ConnectionError("reset")])
          sleep = Mock()
          try:
              call_with_retries(send, sleep, Mock(return_value=0), lambda: "k", max_attempts=2)
          except ConnectionError as e:
              assert "reset" in str(e)
          else:
              raise AssertionError("expected ConnectionError")
          assert sleep.call_count == 1, "no sleep after the last attempt"
        ` },
        { name: 'one idempotency key for every attempt', code: md`
          from unittest.mock import Mock
          bad = {"status": 503, "headers": {}, "body": None}
          ok = {"status": 200, "headers": {}, "body": "ok"}
          send = Mock(side_effect=[bad, TimeoutError(), ok])
          make_key = Mock(side_effect=["k1", "k2", "k3"])
          call_with_retries(send, Mock(), Mock(return_value=0), make_key)
          make_key.assert_called_once()
          assert [c.args[0] for c in send.call_args_list] == ["k1", "k1", "k1"]
        ` },
        { name: 'other exceptions propagate immediately', code: md`
          from unittest.mock import Mock
          send, sleep = Mock(side_effect=ValueError("bad payload")), Mock()
          try:
              call_with_retries(send, sleep, Mock(), lambda: "k")
          except ValueError:
              pass
          else:
              raise AssertionError("expected ValueError")
          assert send.call_count == 1 and not sleep.called
        ` },
      ],
      hints: [
        'Generate the key before the loop. Inside the loop, wrap only `send(key)` in try/except `(ConnectionError, TimeoutError)` and remember either the response or the error from this attempt.',
        'Order inside the loop: (1) a non-retryable response -> return it; (2) last attempt -> break; (3) compute the wait: Retry-After if present and valid (give up if > cap), else `rand(0, min(cap, base * 2 ** attempt))`; (4) sleep.',
        'A helper `retry_after(resp)` can scan `resp["headers"].items()` comparing `name.lower() == "retry-after"` and return `int(value)` only if `value.isdigit()`. After the loop: raise the stored error if the last attempt raised, else return the last response.',
      ] },
  },
};

export default lesson;

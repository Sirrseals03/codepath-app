import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p7-design-blocks',
  title: 'System design building blocks',
  minutes: 18,
  summary:
    'Rate limiters, queues and workers, idempotency and consistent hashing - then put them together to design a URL shortener end to end.',
  blocks: [
    { kind: 'text', md: md`
      ## Building blocks
      Most designs reuse the same handful of parts. Know *what problem each solves* and its
      trade-offs, and you can assemble almost anything.

      ## Rate limiting
      A rate limiter caps how many requests a client (user, API key, IP) can make in a time window.
      It stops abuse and runaway scripts, keeps things fair, and protects slower systems behind it.
      Over the limit, the server answers **429 Too Many Requests**, ideally with a \`Retry-After\` header.
    ` },
    { kind: 'text', md: md`
      | Algorithm | Idea | Trade-off |
      |---|---|---|
      | Fixed window | Count per clock minute | Simple; 2x burst at edges |
      | Sliding log | Keep timestamps of recent requests | Exact; memory per request |
      | Token bucket | Tokens refill at a steady rate; each request spends one | Allows bursts; tiny state |

      In production the counters live in a shared store like **Redis**, so every app server sees
      the same limits - remember: stateless servers.
    ` },
    { kind: 'mcq', q: 'A fixed-window limiter allows 100 requests per clock minute. What can a client do?',
      options: [
        'Nothing beyond 100 requests in any 60 seconds',
        'Send 100 at 0:59 and 100 more at 1:00 - 200 requests in about one second',
        'Send unlimited requests',
        'Only 50 per half minute',
      ],
      answer: 1,
      explain:
        'Counts reset at each window boundary, so a burst straddling the boundary gets double the limit. Sliding windows and token buckets smooth this out - which is why interviewers ask about it.' },
    { kind: 'predict', lang: 'python',
      code: md`
        from collections import deque

        class SlidingWindowLog:
            def __init__(self, limit, window):
                self.limit, self.window = limit, window
                self.log = deque()  # recent request times

            def allow(self, now):
                while self.log and self.log[0] <= now - self.window:
                    self.log.popleft()
                if len(self.log) < self.limit:
                    self.log.append(now)
                    return True
                return False

        lim = SlidingWindowLog(limit=2, window=10)
        print([lim.allow(t) for t in [0, 1, 5, 10, 11]])
      `,
      options: [
        '[True, True, False, True, True]',
        '[True, True, False, False, True]',
        '[True, True, True, True, True]',
        '[True, True, False, False, False]',
      ],
      answer: 0,
      explain:
        'At t=5 the log holds 0 and 1, so it is full. At t=10 the request from t=0 drops out (0 <= 10 - 10), leaving room. At t=11 the t=1 request drops out too. Denied requests are not logged. Passing `now` in (an injected clock) makes this testable without waiting.' },
    { kind: 'text', md: md`
      ## Token bucket
      Each client has a bucket holding up to **capacity** tokens, refilled at **rate** tokens per
      second. A request spends one token; no token, no entry. Capacity sets the allowed **burst**,
      rate sets the **sustained** throughput. You don't need a timer: on each request, add
      \`elapsed_seconds * rate\` tokens (capped at capacity), then try to spend one.

      You'll build one per user in this lesson's exercise.
    ` },
    { kind: 'text', md: md`
      ## Queues and async workers
      Some work is too slow for a request: sending email, resizing images, generating a PDF report.
      The request handler puts a **message** on a **queue** and returns right away (often \`202 Accepted\`);
      **worker** processes take messages off and do the work.

      Wins: fast responses, spikes are absorbed by the queue, failed jobs can be **retried**, and
      producers and workers scale independently. Tools: Celery or RQ with Redis, RabbitMQ, AWS SQS, Kafka.
    ` },
    { kind: 'mcq', q: 'Which piece of work best belongs on a queue rather than inside the HTTP request?',
      options: [
        'Checking the user\'s password at login',
        'Generating a 50-page PDF report and emailing it',
        'Reading one row to show a profile page',
        'Validating a form field',
      ],
      answer: 1,
      explain:
        'Slow, non-interactive work where the user does not need the result immediately is ideal for a worker: respond "your report is on its way" and process in the background. The others are fast and their result is needed right now.' },
    { kind: 'text', md: md`
      ## Idempotency
      Networks fail in the worst way: a client sends "charge $30", the response times out, and it
      **can't know** whether the charge happened. So it retries. Queues do the same - most deliver
      **at least once**, so a worker may see a message twice.

      An operation is **idempotent** if doing it twice has the same effect as once. Make risky ones
      idempotent with an **idempotency key**: the client sends a unique key with the request; the
      server records key -> result and replays the stored result for repeats.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        balance = 100
        processed = {}  # idempotency key -> response

        def charge(key, amount):
            global balance
            if key in processed:
                return processed[key]  # replay, no new charge
            balance -= amount
            processed[key] = f"charged {amount}"
            return processed[key]

        charge("order-42", 30)
        charge("order-42", 30)  # retry after a timeout
        charge("order-43", 30)
        print(balance)
      `,
      options: ['40', '10', '70', '100'],
      answer: 0,
      explain:
        'The retry reuses key "order-42", so it returns the stored response without charging again. "order-43" is a genuinely new charge. Two charges of 30 leave 40. Without the key check the customer would be charged three times.' },
    { kind: 'text', md: md`
      ## Consistent hashing
      To spread keys over N cache servers, the obvious move is \`hash(key) % N\`. The catch: when N
      changes, almost every key maps somewhere new, so the caches go cold all at once.

      Run this to measure it (we use \`hashlib\` because Python's built-in \`hash()\` of a string changes
      between runs):
    ` },
    { kind: 'code', lang: 'python', code: md`
      import hashlib

      def h(key):
          digest = hashlib.md5(key.encode()).hexdigest()
          return int(digest, 16)

      keys = [f"user:{i}" for i in range(10_000)]
      moved = sum(h(k) % 4 != h(k) % 5 for k in keys)
      print(f"4 -> 5 servers: {moved / len(keys):.0%} moved")
    ` },
    { kind: 'text', md: md`
      **Consistent hashing** places servers at positions on a ring (0 to 2^32). A key belongs to the
      first server **clockwise** from its own position, wrapping around at the end. Adding a server
      only takes keys from its clockwise neighbour: about **1/N** of keys move instead of nearly all.

      Each server is placed at many points (**virtual nodes**, e.g. 100 each) so the load evens out.
      Used by: Cassandra, DynamoDB, CDNs and cache clusters.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from bisect import bisect_left

        ring = [(10, "A"), (40, "B"), (70, "C")]  # sorted
        points = [p for p, _ in ring]

        def owner(key_pos):
            i = bisect_left(points, key_pos)
            return ring[i % len(ring)][1]  # wrap around

        print(owner(5), owner(10), owner(41), owner(75))
      `,
      options: ['A A C A', 'A B C C', 'A A B C', 'B B C A'],
      answer: 0,
      explain:
        '5 goes clockwise to A at 10. 10 sits exactly on A (`bisect_left` returns A\'s index). 41 passes B at 40 and lands on C at 70. 75 is past the last point, so `i` is 3 and `3 % 3` wraps around to A.' },
    { kind: 'mcq', q: 'Modulo hashing moved about 80% of keys going from 4 to 5 servers. On a hash ring with 4 servers, adding a 5th moves roughly...',
      options: ['80% of keys', '50% of keys', 'About 20% (1/5) of keys', '0% of keys'],
      answer: 2,
      explain:
        'The new server takes over slices of the ring that previously belonged to other servers - about its fair share, 1/5. Every other key stays put, so most of the cache stays warm.' },
    { kind: 'text', md: md`
      ## Putting it together: a URL shortener
      **Requirements.** Functional: shorten a long URL; visiting the short link redirects; optional
      custom alias and expiry. Non-functional: redirects are very fast and highly available; it's
      read-heavy (~100 reads per write); codes are hard to guess.

      **Estimates.** 100M new links/month is ~40 writes/s, so ~4,000 redirects/s on average.
      100M x 12 months x 5 years x ~500 bytes is ~3 TB. Big, but not exotic.
    ` },
    { kind: 'text', md: md`
      **API.** \`POST /urls {long_url, alias?, expires_at?}\` -> \`201 {code, short_url}\`.
      \`GET /{code}\` -> redirect, or \`404\`.

      **Codes.** 7 characters of base62 (0-9, a-z, A-Z) give 62^7, about 3.5 trillion. Options:
      - Encode an incrementing ID in base62: unique without checks, but sequential codes are guessable.
      - Random 7 characters: insert with a **unique constraint** and retry on the rare collision.

      **Data model.** \`links(code PK, long_url, user_id, created_at, expires_at)\`.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        ALPHABET = ("0123456789abcdefghijklmnopqrstuvwxyz"
                    "ABCDEFGHIJKLMNOPQRSTUVWXYZ")

        def encode(n):
            if n == 0:
                return ALPHABET[0]
            out = []
            while n:
                n, r = divmod(n, 62)
                out.append(ALPHABET[r])
            return "".join(reversed(out))

        print(encode(61), encode(62), encode(125))
      `,
      options: ['Z 10 21', 'Z 01 12', 'z 10 21', '61 62 125'],
      answer: 0,
      explain:
        'Base62 works like base 10 with 62 digits. 61 is the last single digit, "Z". 62 is "one sixty-two and zero": "10". 125 = 2 x 62 + 1, so "21". `divmod` produces digits least-significant first, hence the `reversed`.' },
    { kind: 'text', md: md`
      **High-level design.** Load balancer -> stateless app servers -> **Redis cache** (code ->
      long URL, cache-aside) -> database. Popular links are almost always cache hits.

      **Where the blocks fit.** A **token bucket** per user/IP on \`POST /urls\` stops spam. Each
      redirect publishes a click event to a **queue**; **workers** aggregate analytics, so redirects
      stay fast. With many cache nodes, **consistent hashing** decides which one holds a code.
      Make \`POST\` **idempotent** with a key so client retries don't create duplicates.
    ` },
    { kind: 'mcq', q: 'Your shortener must count every click for analytics. Which redirect status should it return?',
      options: [
        '301 Moved Permanently - browsers cache it, so repeat visits skip your servers',
        '302 Found (temporary) - browsers come back to you each time, so you can count every click',
        '200 OK with the long URL in the body',
        '404 Not Found',
      ],
      answer: 1,
      explain:
        'A 301 is cached by browsers: great for reducing load, but repeat clicks never reach you, so analytics undercount. A 302 (or 307) sends every click through your server. Naming this trade-off is a classic URL-shortener talking point.' },
    { kind: 'exercise', id: 'p7-design-blocks-ex', lang: 'python',
      prompt: md`
        Build the per-user **token bucket** limiter for the shortener's \`POST /urls\`.

        \`RateLimiter(capacity, refill_rate, clock)\` - \`clock()\` returns the current time in seconds
        (injected, so tests never sleep):
        - \`capacity < 1\` or \`refill_rate <= 0\` raises \`ValueError\`.
        - Each user starts with a **full** bucket of \`capacity\` tokens.
        - Tokens refill continuously at \`refill_rate\` per second, never above \`capacity\`.
        - \`allow(user)\`: if the user has at least 1 token, spend one and return \`True\`; otherwise
          return \`False\` (a denied request costs nothing).
        - \`retry_after(user)\`: seconds until \`allow\` would succeed - \`0.0\` if it would succeed now.
      `,
      starter: md`
        class RateLimiter:
            def __init__(self, capacity, refill_rate, clock):
                self.clock = clock

            def allow(self, user):
                return True

            def retry_after(self, user):
                return 0.0
      `,
      solution: md`
        class RateLimiter:
            def __init__(self, capacity, refill_rate, clock):
                if capacity < 1 or refill_rate <= 0:
                    raise ValueError("settings must be positive")
                self.capacity = capacity
                self.rate = refill_rate  # tokens per second
                self.clock = clock
                self._buckets = {}  # user -> (tokens, last_seen)

            def _refill(self, user):
                now = self.clock()
                full = (self.capacity, now)
                tokens, last = self._buckets.get(user, full)
                gained = (now - last) * self.rate
                tokens = min(self.capacity, tokens + gained)
                self._buckets[user] = (tokens, now)
                return tokens, now

            def allow(self, user):
                tokens, now = self._refill(user)
                if tokens >= 1:
                    self._buckets[user] = (tokens - 1, now)
                    return True
                return False

            def retry_after(self, user):
                tokens, _ = self._refill(user)
                if tokens >= 1:
                    return 0.0
                return (1 - tokens) / self.rate
      `,
      tests: [
        { name: 'a new user gets a full burst, then is limited', code: md`
          rl = RateLimiter(3, 1, lambda: 0)
          got = [rl.allow("ana") for _ in range(4)]
          assert got == [True, True, True, False], got
        ` },
        { name: 'each user has their own bucket', code: md`
          rl = RateLimiter(1, 1, lambda: 0)
          assert rl.allow("ana") is True
          assert rl.allow("ana") is False
          assert rl.allow("ben") is True, "ben has his own bucket"
        ` },
        { name: 'tokens refill over time', code: md`
          now = [0]
          rl = RateLimiter(3, 1, lambda: now[0])
          for _ in range(3):
              rl.allow("ana")
          now[0] = 1
          assert rl.allow("ana") is True
          assert rl.allow("ana") is False
          now[0] = 3
          got = [rl.allow("ana") for _ in range(3)]
          assert got == [True, True, False], got
        ` },
        { name: 'refill is capped at capacity', code: md`
          now = [0]
          rl = RateLimiter(3, 1, lambda: now[0])
          for _ in range(3):
              rl.allow("ana")
          now[0] = 100
          got = [rl.allow("ana") for _ in range(4)]
          assert got == [True, True, True, False], got
        ` },
        { name: 'fractional refill rates work', code: md`
          now = [0]
          rl = RateLimiter(1, 0.5, lambda: now[0])
          assert rl.allow("ana") is True
          now[0] = 1
          assert rl.allow("ana") is False, "only 0.5 tokens after 1 s"
          now[0] = 2
          assert rl.allow("ana") is True
        ` },
        { name: 'denied requests do not use up tokens', code: md`
          now = [0]
          rl = RateLimiter(1, 1, lambda: now[0])
          assert rl.allow("ana") is True
          now[0] = 0.5
          assert rl.allow("ana") is False
          assert rl.allow("ana") is False
          now[0] = 1.0
          assert rl.allow("ana") is True, "denials must not cost tokens"
        ` },
        { name: 'retry_after reports the wait in seconds', code: md`
          import math
          now = [0]
          rl = RateLimiter(2, 0.5, lambda: now[0])
          assert rl.retry_after("new user") == 0.0
          rl.allow("ana")
          rl.allow("ana")
          assert math.isclose(rl.retry_after("ana"), 2.0), rl.retry_after("ana")
          now[0] = 1
          assert math.isclose(rl.retry_after("ana"), 1.0), rl.retry_after("ana")
          now[0] = 2
          assert rl.retry_after("ana") == 0.0
        ` },
        { name: 'invalid settings raise ValueError', code: md`
          for cap, rate in [(0, 1), (3, 0), (3, -1)]:
              try:
                  RateLimiter(cap, rate, lambda: 0)
              except ValueError:
                  pass
              else:
                  raise AssertionError(f"RateLimiter({cap}, {rate}) should raise")
        ` },
      ],
      hints: [
        'Store two numbers per user: tokens left and the time you last updated them. A user you have never seen starts at `(capacity, now)`.',
        'Write a `_refill(user)` helper: `tokens = min(capacity, tokens + (now - last) * rate)`, then save `(tokens, now)`. Call it at the start of both `allow` and `retry_after`.',
        'In `allow`, only subtract a token when `tokens >= 1`. In `retry_after`, you are short by `1 - tokens` tokens, which take `(1 - tokens) / rate` seconds to arrive.',
      ] },
  ],
  cards: [
    { front: 'Token bucket: what do capacity and rate control?', back: 'Capacity = the largest burst allowed. Refill rate = the sustained requests per second.' },
    { front: 'Weakness of a fixed-window rate limiter?', back: 'A burst straddling a window boundary can get 2x the limit in a moment.' },
    { front: 'Why put work on a queue?', back: 'Fast responses, spikes absorbed, retries for failures, producers and workers scale independently.' },
    { front: 'What is an idempotency key?', back: 'A unique client-sent key; the server stores key -> result and replays it on retries, so the effect happens once.' },
    { front: 'Why consistent hashing instead of hash % N?', back: 'Changing N remaps almost every key with modulo; on a ring only ~1/N of keys move. Virtual nodes even out the load.' },
    { front: 'URL shortener: 301 or 302?', back: '301 is cached by browsers (less load, lost analytics). 302/307 sends every click to you (countable).' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'Token bucket: capacity 10, refill 1 token/s. A client is idle for a minute, then fires 15 requests at once. How many are allowed?',
        options: ['15', '10', '1', '60'],
        answer: 1,
        explain:
          'A minute of idling would add 60 tokens, but the bucket is capped at its capacity of 10. So 10 succeed instantly and the other 5 get 429s. Capacity is literally "maximum burst".' },
      { kind: 'predict', lang: 'python',
        code: md`
          def fixed_window(times, limit, window):
              counts = {}
              allowed = 0
              for t in times:
                  w = t // window
                  if counts.get(w, 0) < limit:
                      counts[w] = counts.get(w, 0) + 1
                      allowed += 1
              return allowed

          print(fixed_window([58, 59, 60, 61], limit=2, window=60))
        `,
        options: ['2', '4', '3', '1'],
        answer: 1,
        explain:
          '58 and 59 fall in window 0, while 60 and 61 fall in window 1, so each window sees only 2 requests. All 4 pass within 4 seconds despite "2 per minute" - the boundary burst.' },
      { kind: 'fill', q: 'Which HTTP status code means "Too Many Requests"?',
        accept: ['429', '429 Too Many Requests'],
        explain: '429 tells the client it was rate limited (not that it sent something invalid). Pair it with a `Retry-After` header so well-behaved clients back off correctly.' },
      { kind: 'mcq', q: 'Which request is idempotent by design?',
        options: [
          'POST /payments {amount: 30}',
          'PUT /users/7/email {email: "a@b.com"}',
          'POST /orders',
          'POST /emails/send',
        ],
        answer: 1,
        explain:
          'Setting a value to X twice leaves it at X: PUT replaces state, so repeats are harmless. Each POST here creates something new, so a retry can double-charge or double-send - exactly where idempotency keys are needed.' },
      { kind: 'mcq', q: 'A worker sends a welcome email, then crashes before acknowledging the message. The queue redelivers it. What happens, and what is the fix?',
        options: [
          'Nothing; queues deliver exactly once',
          'The user gets two emails; record processed message ids (or an idempotency key) and skip repeats',
          'The message is lost forever; use a bigger queue',
          'The queue deadlocks; restart it',
        ],
        answer: 1,
        explain:
          'At-least-once delivery means duplicates WILL happen. The standard fix is idempotent consumers: check a "processed" table keyed by message id before acting. Messages that fail repeatedly go to a dead-letter queue for inspection.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from bisect import bisect_left

          def owner(ring, pos):
              points = [p for p, _ in ring]
              i = bisect_left(points, pos) % len(ring)
              return ring[i][1]

          ring = [(10, "A"), (40, "B"), (70, "C")]
          keys = [5, 25, 45, 80]
          before = [owner(ring, k) for k in keys]
          ring.remove((40, "B"))
          after = [owner(ring, k) for k in keys]
          print(before)
          print(after)
        `,
        options: [
          "['A', 'B', 'C', 'A']\n['A', 'C', 'C', 'A']",
          "['A', 'B', 'C', 'A']\n['A', 'A', 'C', 'A']",
          "['A', 'B', 'C', 'C']\n['A', 'C', 'C', 'C']",
          "['A', 'B', 'C', 'A']\n['C', 'C', 'A', 'A']",
        ],
        answer: 0,
        explain:
          'Only the key that B owned (25) moves - to the next server clockwise, C. Keys owned by A and C do not move at all. That is the whole point of consistent hashing: removing a node disturbs only its own keys.' },
      { kind: 'mcq', q: 'Codes are 7 base62 characters. Which is closest to the number of possible codes, 62^7?',
        options: ['3.5 million', '3.5 billion', '3.5 trillion', '434'],
        answer: 2,
        explain:
          '62^7 is about 3.52 x 10^12. At 100M links a month that lasts thousands of years, and random codes rarely collide. (434 is 62 x 7 - multiplying instead of raising to a power.)' },
      { kind: 'mcq', q: 'You make codes by base62-encoding an auto-increment ID. A security reviewer objects. Why?',
        options: [
          'Base62 is slower than base64',
          'Codes are sequential, so anyone can enumerate every link - including ones meant to be private',
          'Auto-increment IDs can collide',
          'The codes will be too long',
        ],
        answer: 1,
        explain:
          'If yours is "aB3", then "aB4" probably exists too, so a scraper can walk all links. Fixes: random codes with a uniqueness check, or scramble the ID with a reversible permutation before encoding.' },
    ],
    exercise: { kind: 'exercise', id: 'p7-design-blocks-test', lang: 'python',
      prompt: md`
        Build the cache cluster's **consistent hash ring** with virtual nodes. Keep the given
        \`stable_hash\` (it maps text to 0..2^32 - 1 and is the same on every run).

        \`HashRing(vnodes=100)\` (\`vnodes < 1\` raises \`ValueError\`):
        - \`add_node(node)\`: place the node at \`stable_hash(f"{node}#{i}")\` for \`i\` in \`range(vnodes)\`.
          Adding an existing node raises \`ValueError\`.
        - \`remove_node(node)\`: remove all its points. Unknown node raises \`KeyError\`.
        - \`get_node(key)\`: the node owning the first point **>=** \`stable_hash(key)\`, wrapping to the
          smallest point. Empty ring raises \`LookupError\`.
        - \`nodes()\`: sorted list of node names.
      `,
      starter: md`
        import hashlib
        from bisect import bisect_left, insort

        def stable_hash(text):
            digest = hashlib.md5(text.encode()).hexdigest()
            return int(digest[:8], 16)

        class HashRing:
            def __init__(self, vnodes=100):
                self.vnodes = vnodes

            def add_node(self, node):
                pass

            def remove_node(self, node):
                pass

            def get_node(self, key):
                return None

            def nodes(self):
                return []
      `,
      solution: md`
        import hashlib
        from bisect import bisect_left, insort

        def stable_hash(text):
            digest = hashlib.md5(text.encode()).hexdigest()
            return int(digest[:8], 16)

        class HashRing:
            def __init__(self, vnodes=100):
                if vnodes < 1:
                    raise ValueError("vnodes must be >= 1")
                self.vnodes = vnodes
                self._points = []    # sorted ring positions
                self._owner = {}     # position -> node
                self._names = set()

            def _positions(self, node):
                return [stable_hash(f"{node}#{i}")
                        for i in range(self.vnodes)]

            def add_node(self, node):
                if node in self._names:
                    raise ValueError(f"{node} already on the ring")
                self._names.add(node)
                for pos in self._positions(node):
                    self._owner[pos] = node
                    insort(self._points, pos)

            def remove_node(self, node):
                if node not in self._names:
                    raise KeyError(node)
                self._names.remove(node)
                for pos in self._positions(node):
                    del self._owner[pos]
                    self._points.remove(pos)

            def get_node(self, key):
                if not self._points:
                    raise LookupError("ring is empty")
                i = bisect_left(self._points, stable_hash(key))
                return self._owner[self._points[i % len(self._points)]]

            def nodes(self):
                return sorted(self._names)
      `,
      tests: [
        { name: 'a single node owns every key', code: md`
          r = HashRing(vnodes=10)
          r.add_node("db-1")
          assert all(r.get_node(f"k{i}") == "db-1" for i in range(20))
        ` },
        { name: 'empty ring raises LookupError', code: md`
          try:
              HashRing().get_node("x")
          except LookupError:
              pass
          else:
              raise AssertionError("expected LookupError")
        ` },
        { name: 'follows the spec exactly (vnodes=1, incl. wrap-around)', code: md`
          r = HashRing(vnodes=1)
          for n in ["a", "b", "c"]:
              r.add_node(n)
          pts = sorted((stable_hash(f"{n}#0"), n) for n in ["a", "b", "c"])

          def ref(key):
              h = stable_hash(key)
              for p, n in pts:
                  if p >= h:
                      return n
              return pts[0][1]

          for i in range(60):
              k = f"k{i}"
              assert r.get_node(k) == ref(k), f"{k}: got {r.get_node(k)}, expected {ref(k)}"
        ` },
        { name: 'adding a node only moves keys TO the new node', code: md`
          r = HashRing(vnodes=50)
          for n in ["db-1", "db-2", "db-3"]:
              r.add_node(n)
          keys = [f"user:{i}" for i in range(500)]
          before = {k: r.get_node(k) for k in keys}
          r.add_node("db-4")
          moved = [k for k in keys if r.get_node(k) != before[k]]
          assert moved, "some keys should move to db-4"
          assert all(r.get_node(k) == "db-4" for k in moved)
        ` },
        { name: 'removing a node only moves ITS keys', code: md`
          r = HashRing(vnodes=50)
          for n in ["db-1", "db-2", "db-3"]:
              r.add_node(n)
          keys = [f"user:{i}" for i in range(500)]
          before = {k: r.get_node(k) for k in keys}
          r.remove_node("db-2")
          for k in keys:
              if before[k] != "db-2":
                  assert r.get_node(k) == before[k], f"{k} moved needlessly"
              else:
                  assert r.get_node(k) != "db-2"
        ` },
        { name: 'virtual nodes spread the load (each node 15-35%)', code: md`
          r = HashRing(vnodes=100)
          for n in ["db-1", "db-2", "db-3", "db-4"]:
              r.add_node(n)
          counts = {}
          for i in range(2000):
              n = r.get_node(f"user:{i}")
              counts[n] = counts.get(n, 0) + 1
          for n in ["db-1", "db-2", "db-3", "db-4"]:
              share = counts.get(n, 0) / 2000
              assert 0.15 <= share <= 0.35, f"{n} has {share:.0%}"
        ` },
        { name: 'duplicate add, unknown remove and bad vnodes raise', code: md`
          r = HashRing(vnodes=5)
          r.add_node("a")
          for action, err in [(lambda: r.add_node("a"), ValueError),
                              (lambda: r.remove_node("zzz"), KeyError),
                              (lambda: HashRing(vnodes=0), ValueError)]:
              try:
                  action()
              except err:
                  pass
              else:
                  raise AssertionError(f"expected {err.__name__}")
        ` },
        { name: 'nodes() is sorted and reflects removals', code: md`
          r = HashRing(vnodes=5)
          for n in ["c", "a", "b"]:
              r.add_node(n)
          r.remove_node("b")
          assert r.nodes() == ["a", "c"], r.nodes()
        ` },
      ],
      hints: [
        'Keep a sorted list of ring positions plus a dict position -> node. `insort` keeps the list sorted as you add points.',
        'Lookup: `i = bisect_left(points, stable_hash(key))` is the first position >= the key\'s hash; `i % len(points)` wraps past the end to index 0.',
        'Track node names in a set for the duplicate/unknown checks. To remove, recompute the node\'s positions with the same f"{node}#{i}" formula and delete each one from both structures.',
      ] },
  },
};

export default lesson;

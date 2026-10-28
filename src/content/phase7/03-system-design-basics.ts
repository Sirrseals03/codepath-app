import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p7-system-design',
  title: 'System design basics',
  minutes: 18,
  summary:
    'Run a system design interview step by step: requirements, quick estimates, API, data model, then scaling with load balancers, caches, replicas and shards.',
  blocks: [
    { kind: 'text', md: md`
      ## How the interview runs
      "Design a pastebin." No code, a whiteboard (or a diagram tool), 45-60 minutes. There is **no
      single right answer** - you're scored on structured thinking, sensible trade-offs and clear
      communication.

      For junior roles this round is often lighter (or replaced by "design the API and tables for
      feature X"), but the same skeleton works for both.
    ` },
    { kind: 'text', md: md`
      | Step | Time |
      |---|---|
      | 1. Requirements: functional + non-functional | 5-10 min |
      | 2. Back-of-the-envelope estimates | ~5 min |
      | 3. API | ~5 min |
      | 4. Data model | ~5 min |
      | 5. High-level design (boxes and arrows) | 10-15 min |
      | 6. Deep dive: bottlenecks, scaling, trade-offs | 10-15 min |

      > You drive. Interviewers expect you to steer through these steps and check in: "I'll start
      > with requirements - shout if you want me to focus somewhere specific."
    ` },
    { kind: 'mcq', q: 'The interviewer says "Design Instagram." What should you do first?',
      options: [
        'Draw load balancers, caches and a database right away',
        'Clarify scope: which features matter (upload, feed, follow?), how many users, what matters most',
        'Pick between SQL and NoSQL',
        'Start writing the upload endpoint in Python',
      ],
      answer: 1,
      explain:
        '"Instagram" is far too big for 45 minutes. Narrowing to 2-3 core features and agreeing on scale shapes every later decision. Jumping straight to boxes is the most common mistake, and it signals you would build before understanding the problem.' },
    { kind: 'text', md: md`
      ## Requirements
      **Functional**: what the system does. For a pastebin: create a paste, read it by id, pastes
      expire after a chosen time.

      **Non-functional**: how well it does it. Reads are fast (p99 < 200 ms), highly available,
      pastes are never lost, read-heavy (~10 reads per write). These drive the architecture far more
      than the features do.
    ` },
    { kind: 'mcq', q: 'Which requirement is non-functional?',
      options: [
        'Users can set an expiry time on a paste',
        'Users can read a paste by its id',
        '99% of reads complete in under 200 ms',
        'Users can delete their own pastes',
      ],
      answer: 2,
      explain:
        'Latency, availability, durability and scale are qualities of the system (non-functional). The others are features a user can see (functional). Interviewers listen for whether you ask about both.' },
    { kind: 'text', md: md`
      ## Back-of-the-envelope estimates
      Rough numbers decide whether you need one server or a hundred. Handy facts:
      - A day is 86,400 s - round to **~10^5**. So 1 million requests/day is about **12 per second**.
      - Peak traffic is often 2-3x the average.
      - Storage = items x size x time. 1M pastes/day x 10 KB = 10 GB/day, ~3.7 TB/year.

      Round aggressively and say your assumptions out loud; nobody wants long division.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        daily_writes = 1_000_000
        reads_per_write = 10
        seconds_per_day = 24 * 60 * 60
        write_qps = daily_writes / seconds_per_day
        read_qps = write_qps * reads_per_write
        print(round(write_qps), round(read_qps))
      `,
      options: ['12 116', '11 115', '1 10', '116 12'],
      answer: 0,
      explain:
        '1,000,000 / 86,400 is about 11.6, which rounds to 12 writes per second, and 10x that is about 116 reads per second. That is tiny: one decent server and database handle it. The conclusion ("this is small, peaks are maybe 3x") matters more than the decimals.' },
    { kind: 'text', md: md`
      ## API and data model
      Sketch the endpoints, then the tables:
      - \`POST /pastes\` with \`{content, expires_in}\` -> \`201 {id, url}\`
      - \`GET /pastes/{id}\` -> \`200 {content, created_at}\` or \`404\`

      Table \`pastes\`: \`id\` (primary key), \`content_key\`, \`created_at\`, \`expires_at\`,
      \`user_id\`. Large blobs (paste text, images) usually live in **object storage** (like S3), with
      the database holding metadata and a pointer.
    ` },
    { kind: 'text', md: md`
      ## Scaling: vertical vs horizontal
      **Vertical**: a bigger machine. Simple, but it has a ceiling and is a single point of failure.
      **Horizontal**: more machines behind a **load balancer**, which spreads requests and stops
      sending to unhealthy servers.

      Horizontal scaling needs **stateless** app servers: no user data kept in a server's memory
      between requests. Sessions, uploads and state go to a shared store (database, Redis, object
      storage), so *any* server can handle *any* request.
    ` },
    { kind: 'mcq', q: 'Your app keeps logged-in sessions in a Python dict in server memory. You add a second server behind a load balancer. What breaks?',
      options: [
        'Nothing - load balancers copy memory between servers',
        'Users randomly appear logged out when a request lands on the server that does not have their session',
        'The database runs out of connections',
        'HTTPS stops working',
      ],
      answer: 1,
      explain:
        'Each server has its own memory, so a session created on server A is unknown to server B. Move sessions to a shared store (Redis or the DB) or use signed tokens, making servers stateless. "Sticky sessions" are a workaround that hurts load spreading and failover.' },
    { kind: 'text', md: md`
      ## Caching
      A cache keeps hot data in fast memory (often Redis) so most reads skip the database. The most
      common pattern is **cache-aside**:

      1. Read: check the cache. **Hit** -> return it. **Miss** -> read the DB, store the value in the
         cache with a **TTL** (time to live), return it.
      2. Write: update the DB, then **delete** the cache key so the next read refreshes it.

      When the cache is full it **evicts** something - usually the least recently used item (LRU).
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        db = {"u1": "Ada"}
        cache = {}  # key -> (value, expires_at)
        db_reads = 0

        def get(key, now, ttl=60):
            global db_reads
            entry = cache.get(key)
            if entry and entry[1] > now:
                return entry[0]  # hit
            db_reads += 1  # miss: go to the database
            cache[key] = (db[key], now + ttl)
            return db[key]

        for t in [0, 10, 59, 60, 61]:
            get("u1", now=t)
        print(db_reads)
      `,
      options: ['1', '2', '3', '5'],
      answer: 1,
      explain:
        'The read at t=0 misses and caches the value until t=60. Reads at 10 and 59 are hits. At t=60 the entry has expired (60 > 60 is False), so it misses and caches again until 120, making 61 a hit. Note `now` is passed in - an injected clock makes TTL logic testable without waiting.' },
    { kind: 'text', md: md`
      ## Databases
      | | SQL (Postgres, MySQL) | NoSQL (DynamoDB, MongoDB) |
      |---|---|---|
      | Shape | Tables, joins, schema | Key-value / documents |
      | Strength | Transactions, flexible queries | Simple access at huge scale |
      | Default? | Yes, for most apps | When access is key-based and massive |

      **Replication**: copies of the database. Writes go to the **primary**; **read replicas**
      serve reads. Replicas lag slightly, so a read right after a write can be **stale**.

      **Sharding**: split rows across several databases by a key (e.g. \`user_id\`). It raises write
      capacity, but cross-shard queries get hard and one busy key can make a "hot" shard.

      > A good default answer: "One Postgres primary plus read replicas and a cache. I'd shard only
      > when writes or data size outgrow one machine." Interviewers like justified simplicity.
    ` },
    { kind: 'mcq', q: 'A user edits their profile, the page reloads, and they see the OLD name for a second. You use one primary and read replicas. Most likely cause?',
      options: [
        'The cache has unlimited TTL',
        'Replication lag: the reload read hit a replica that had not received the write yet',
        'Sharding put the user on two shards',
        'The load balancer is broken',
      ],
      answer: 1,
      explain:
        'Replicas copy changes asynchronously, so for a short window they lag. A common fix is "read-your-writes": send a user\'s reads to the primary for a few seconds after they write. (A cache that is not invalidated on write causes similar symptoms - which is why cache-aside deletes the key.)' },
    { kind: 'fill', q: 'Which eviction policy removes the item that has gone unused for the longest time? (three letters)',
      accept: ['LRU', 'lru', 'least recently used', 'Least recently used', 'Least Recently Used'],
      explain:
        'LRU (Least Recently Used) bets that recently used data will be used again soon. Others exist - LFU (least frequently used), FIFO - but LRU is the usual default and a favourite interview exercise (LeetCode 146. LRU Cache).' },
    { kind: 'exercise', id: 'p7-system-design-ex', lang: 'python',
      prompt: md`
        Build the cache from the lesson (in the spirit of LeetCode 146. LRU Cache), with stats you'd
        put on a dashboard.

        \`LRUCache(capacity)\`:
        - \`capacity < 1\` raises \`ValueError\`.
        - \`get(key)\`: return the value (and mark the key most recently used), or \`None\` if missing.
          Count a **hit** or **miss**. Values are never \`None\`.
        - \`put(key, value)\`: insert or update and mark the key most recently used. If that makes the
          cache exceed capacity, remove the **least recently used** key and count an **eviction**.
        - \`stats()\` returns \`{"hits", "misses", "evictions", "size", "hit_rate"}\` where
          \`hit_rate = round(hits / (hits + misses), 2)\`, or \`0.0\` before any \`get\`.

        Tip: \`collections.OrderedDict\` has \`move_to_end(key)\` and \`popitem(last=False)\`.
      `,
      starter: md`
        from collections import OrderedDict

        class LRUCache:
            def __init__(self, capacity):
                self.data = {}

            def get(self, key):
                return self.data.get(key)

            def put(self, key, value):
                self.data[key] = value

            def stats(self):
                return {}
      `,
      solution: md`
        from collections import OrderedDict

        class LRUCache:
            def __init__(self, capacity):
                if capacity < 1:
                    raise ValueError("capacity must be >= 1")
                self.capacity = capacity
                self._data = OrderedDict()  # oldest first
                self.hits = self.misses = self.evictions = 0

            def get(self, key):
                if key not in self._data:
                    self.misses += 1
                    return None
                self._data.move_to_end(key)
                self.hits += 1
                return self._data[key]

            def put(self, key, value):
                if key in self._data:
                    self._data.move_to_end(key)
                self._data[key] = value
                if len(self._data) > self.capacity:
                    self._data.popitem(last=False)
                    self.evictions += 1

            def stats(self):
                lookups = self.hits + self.misses
                rate = round(self.hits / lookups, 2) if lookups else 0.0
                return {
                    "hits": self.hits,
                    "misses": self.misses,
                    "evictions": self.evictions,
                    "size": len(self._data),
                    "hit_rate": rate,
                }
      `,
      tests: [
        { name: 'get returns stored values, None when missing', code: md`
          c = LRUCache(2)
          c.put("a", 1)
          assert c.get("a") == 1
          assert c.get("zzz") is None
        ` },
        { name: 'evicts the least recently used key', code: md`
          c = LRUCache(2)
          c.put("a", 1)
          c.put("b", 2)
          c.put("c", 3)
          assert c.get("a") is None, "a was oldest and should be evicted"
          assert c.get("b") == 2 and c.get("c") == 3
        ` },
        { name: 'get refreshes recency', code: md`
          c = LRUCache(2)
          c.put("a", 1)
          c.put("b", 2)
          c.get("a")          # a is now most recent
          c.put("c", 3)       # so b is evicted
          assert c.get("b") is None, "b should be evicted"
          assert c.get("a") == 1
        ` },
        { name: 'updating a key refreshes it and does not evict', code: md`
          c = LRUCache(2)
          c.put("a", 1)
          c.put("b", 2)
          c.put("a", 10)      # update, a is now most recent
          assert c.stats()["evictions"] == 0
          c.put("c", 3)       # evicts b
          assert c.get("a") == 10
          assert c.get("b") is None
        ` },
        { name: 'capacity 1 keeps only the latest key', code: md`
          c = LRUCache(1)
          c.put("a", 1)
          c.put("b", 2)
          assert c.get("a") is None and c.get("b") == 2
        ` },
        { name: 'stats count hits, misses, evictions and size', code: md`
          c = LRUCache(2)
          c.put("a", 1)
          c.put("b", 2)
          c.put("c", 3)
          c.get("c")
          c.get("a")
          c.get("b")
          s = c.stats()
          expected = {"hits": 2, "misses": 1, "evictions": 1, "size": 2}
          for k, v in expected.items():
              assert s.get(k) == v, f"{k}: got {s.get(k)}, expected {v}"
        ` },
        { name: 'hit_rate is rounded, and 0.0 before any get', code: md`
          c = LRUCache(3)
          assert c.stats()["hit_rate"] == 0.0
          c.put("a", 1)
          c.get("a")
          c.get("a")
          c.get("x")
          assert c.stats()["hit_rate"] == 0.67, c.stats()
        ` },
        { name: 'capacity below 1 raises ValueError', code: md`
          for bad in (0, -1):
              try:
                  LRUCache(bad)
              except ValueError:
                  pass
              else:
                  raise AssertionError(f"LRUCache({bad}) should raise")
        ` },
      ],
      hints: [
        'You need two things at once: O(1) lookup by key AND an ordering from least to most recently used. An OrderedDict gives both - keep the oldest at the front.',
        'On a hit, `move_to_end(key)` makes it most recent. In `put`, move an existing key to the end before assigning; after inserting, if `len > capacity`, `popitem(last=False)` removes the oldest.',
        'Keep three counters as attributes. In `stats()`, guard the division: `round(hits / lookups, 2) if lookups else 0.0`.',
      ] },
  ],
  cards: [
    { front: 'The 6 steps of a system design interview?', back: 'Requirements, estimates, API, data model, high-level design, deep dive on bottlenecks and trade-offs.' },
    { front: 'Functional vs non-functional requirements?', back: 'Functional: what it does (create/read a paste). Non-functional: how well (latency, availability, durability, scale).' },
    { front: '1 million requests per day is about how many per second?', back: 'About 12 (a day is ~86,400 s, round to 10^5). Peak is often 2-3x.' },
    { front: 'Why make app servers stateless?', back: 'So any server can handle any request: you can add servers behind a load balancer and lose one without losing user data.' },
    { front: 'Cache-aside read and write paths?', back: 'Read: cache hit -> return; miss -> read DB, cache with TTL. Write: update DB, then delete the cache key.' },
    { front: 'Replication vs sharding?', back: 'Replication copies all data (read replicas scale reads, may be stale). Sharding splits data by key (scales writes/size, makes cross-shard queries hard).' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'Estimate storage: 2 million new items/day at 5 KB each, kept for 1 year. Closest?',
        options: ['~3.6 GB', '~36 GB', '~3.6 TB', '~360 TB'],
        answer: 2,
        explain:
          '2M x 5 KB = 10 GB per day. x 365 = 3,650 GB, about 3.6 TB. That fits on a single database server with room to spare - a useful conclusion to say out loud before reaching for sharding.' },
      { kind: 'predict', lang: 'python',
        code: md`
          cache = {"price:1": 100}
          db = {"price:1": 100}

          def save_to_db(key, value):
              raise ConnectionError("db timeout")

          def update_price(key, value):
              cache[key] = value      # 1. cache first...
              save_to_db(key, value)  # 2. ...then the DB fails

          try:
              update_price("price:1", 120)
          except ConnectionError:
              pass
          print(cache["price:1"], db["price:1"])
        `,
        options: ['120 100', '100 100', '120 120', '100 120'],
        answer: 0,
        explain:
          'Writing the cache first and then failing on the DB leaves the cache serving a price the database never stored (120 vs 100). That is why cache-aside updates the DB first and then deletes the key: a failure leaves at worst a stale-but-real value with a TTL.' },
      { kind: 'mcq', q: 'A celebrity\'s profile is read 50,000 times per second. Which helps MOST?',
        options: [
          'Shard the users table by user_id',
          'Cache the profile (app cache and/or CDN) with a short TTL',
          'Add an index on the users table',
          'Switch from SQL to NoSQL',
        ],
        answer: 1,
        explain:
          'This is a hot key: sharding still sends every read for that one user to the same shard. Caching the same small object close to readers absorbs the load, and a short TTL keeps it fresh enough. An index helps find rows, not serve 50k identical reads.' },
      { kind: 'mcq', q: 'Which statement about read replicas is TRUE?',
        options: [
          'They increase write capacity',
          'They let you scale reads and survive a primary failure (by promoting one), but reads can be slightly stale',
          'They guarantee every read sees the latest write',
          'They split rows across machines',
        ],
        answer: 1,
        explain:
          'All writes still go to one primary, so replicas do not add write capacity - that is sharding\'s job. Asynchronous replication means a lag window where replica reads can be stale.' },
      { kind: 'mcq', q: 'When does a NoSQL key-value store fit better than Postgres?',
        options: [
          'You need multi-table transactions and ad-hoc reporting queries',
          'Access is almost always "get/put by key", at very large scale, with few relationships',
          'Your app has 1,000 users',
          'You want to avoid designing a schema at all',
        ],
        answer: 1,
        explain:
          'Key-value stores shine for simple key-based access at huge scale (sessions, carts, counters). Relational databases win on joins, transactions and flexible queries - the default for most apps. "No schema" usually just moves the schema into your code.' },
      { kind: 'mcq', q: 'You are 35 minutes in and have only discussed requirements and estimates. Best move?',
        options: [
          'Keep refining the estimates for accuracy',
          'Say you will move on, quickly sketch API, data model and the high-level design, then pick one bottleneck to deep-dive',
          'Ask the interviewer to extend the time',
          'Skip to sharding because it sounds impressive',
        ],
        answer: 1,
        explain:
          'Time management is part of the score. A complete, simple design with one thoughtful deep dive beats perfect estimates and no architecture. Narrating "I\'ll move on to keep time" shows you are driving.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from collections import OrderedDict

          c = OrderedDict()
          for k in ["a", "b", "c"]:
              c[k] = True
          c.move_to_end("a")
          c["b"] = False
          c.popitem(last=False)
          print(list(c))
        `,
        options: ["['c', 'a']", "['a', 'b']", "['b', 'c']", "['c', 'a', 'b']"],
        answer: 0,
        explain:
          'After the inserts the order is a, b, c. `move_to_end("a")` gives b, c, a. Assigning to an EXISTING key keeps its position, so b stays first - and `popitem(last=False)` removes it. That is why an LRU `put` must call `move_to_end` on updates too.' },
    ],
    exercise: { kind: 'exercise', id: 'p7-system-design-test', lang: 'python',
      prompt: md`
        Real caches combine LRU with expiry. Write \`TTLCache(capacity, ttl, clock)\`, where \`clock()\`
        returns the current time in seconds (injected, so tests never sleep).

        - \`capacity < 1\` or \`ttl <= 0\` raises \`ValueError\`.
        - An entry written at time \`t\` **expires at** \`t + ttl\`: at that moment or later it is gone.
        - \`get(key)\`: a live entry is a **hit** (refreshes recency, but **not** its expiry). Missing is a
          **miss**; expired counts as a **miss** and an **expired** (and is removed). Returns \`None\` when
          not a hit.
        - \`put(key, value)\`: updating an existing key resets its expiry and makes it most recent. A
          **new** key when full: first remove all expired entries (count each), and only if still full
          evict the least recently used (count an **eviction**).
        - \`stats()\`: removes expired entries (counting them), then returns
          \`{"hits", "misses", "evictions", "expired", "size"}\`.
      `,
      starter: md`
        from collections import OrderedDict

        class TTLCache:
            def __init__(self, capacity, ttl, clock):
                self.clock = clock
                self.data = OrderedDict()

            def get(self, key):
                return self.data.get(key)

            def put(self, key, value):
                self.data[key] = value

            def stats(self):
                return {}
      `,
      solution: md`
        from collections import OrderedDict

        class TTLCache:
            def __init__(self, capacity, ttl, clock):
                if capacity < 1 or ttl <= 0:
                    raise ValueError("capacity and ttl must be positive")
                self.capacity, self.ttl = capacity, ttl
                self.clock = clock
                self._data = OrderedDict()  # key -> (value, expires_at)
                self.counts = {"hits": 0, "misses": 0,
                               "evictions": 0, "expired": 0}

            def _purge_expired(self):
                now = self.clock()
                dead = [k for k, (_, exp) in self._data.items()
                        if exp <= now]
                for k in dead:
                    del self._data[k]
                self.counts["expired"] += len(dead)

            def get(self, key):
                entry = self._data.get(key)
                if entry is None:
                    self.counts["misses"] += 1
                    return None
                value, expires_at = entry
                if expires_at <= self.clock():
                    del self._data[key]
                    self.counts["expired"] += 1
                    self.counts["misses"] += 1
                    return None
                self._data.move_to_end(key)
                self.counts["hits"] += 1
                return value

            def put(self, key, value):
                if key in self._data:
                    self._data.move_to_end(key)
                elif len(self._data) >= self.capacity:
                    self._purge_expired()
                    if len(self._data) >= self.capacity:
                        self._data.popitem(last=False)
                        self.counts["evictions"] += 1
                self._data[key] = (value, self.clock() + self.ttl)

            def stats(self):
                self._purge_expired()
                return {**self.counts, "size": len(self._data)}
      `,
      tests: [
        { name: 'a fresh value is a hit', code: md`
          now = [0]
          c = TTLCache(2, 10, lambda: now[0])
          c.put("a", 1)
          now[0] = 5
          assert c.get("a") == 1
          assert c.stats()["hits"] == 1
        ` },
        { name: 'a value expires exactly at ttl', code: md`
          now = [0]
          c = TTLCache(2, 10, lambda: now[0])
          c.put("a", 1)
          now[0] = 10
          assert c.get("a") is None, "expired at t = 0 + 10"
          s = c.stats()
          assert s["misses"] == 1 and s["expired"] == 1, s
        ` },
        { name: 'get refreshes recency but not expiry', code: md`
          now = [0]
          c = TTLCache(2, 10, lambda: now[0])
          c.put("a", 1)
          now[0] = 1
          c.put("b", 2)
          now[0] = 5
          assert c.get("a") == 1      # a is now most recent
          now[0] = 6
          c.put("c", 3)               # evicts b, the LRU
          assert c.stats()["evictions"] == 1
          assert c.get("b") is None
          now[0] = 10
          assert c.get("a") is None, "a still expires at 10"
        ` },
        { name: 'expired entries are cleared before evicting a live one', code: md`
          now = [0]
          c = TTLCache(2, 10, lambda: now[0])
          c.put("a", 1)          # expires at 10
          now[0] = 8
          c.put("b", 2)          # expires at 18
          now[0] = 12
          c.put("c", 3)          # a is expired: no eviction needed
          s = c.stats()
          assert s["evictions"] == 0 and s["expired"] == 1, s
          assert c.get("b") == 2, "live b must survive"
        ` },
        { name: 'updating a key resets its expiry', code: md`
          now = [0]
          c = TTLCache(2, 10, lambda: now[0])
          c.put("a", 1)
          now[0] = 8
          c.put("a", 2)          # now expires at 18
          now[0] = 15
          assert c.get("a") == 2
        ` },
        { name: 'updating at capacity does not evict', code: md`
          now = [0]
          c = TTLCache(2, 10, lambda: now[0])
          c.put("a", 1)
          c.put("b", 2)
          c.put("a", 3)
          s = c.stats()
          assert s["evictions"] == 0 and s["size"] == 2, s
        ` },
        { name: 'stats purges expired entries and reports size', code: md`
          now = [0]
          c = TTLCache(3, 10, lambda: now[0])
          c.put("a", 1)
          c.put("b", 2)
          now[0] = 25
          s = c.stats()
          assert s["size"] == 0 and s["expired"] == 2, s
        ` },
        { name: 'invalid arguments raise ValueError', code: md`
          for cap, ttl in [(0, 10), (2, 0), (2, -5)]:
              try:
                  TTLCache(cap, ttl, lambda: 0)
              except ValueError:
                  pass
              else:
                  raise AssertionError(f"TTLCache({cap}, {ttl}) should raise")
        ` },
      ],
      hints: [
        'Store `(value, expires_at)` per key in an OrderedDict (oldest first). "Expired" means `expires_at <= clock()`.',
        'Write a `_purge_expired()` helper that collects expired keys in a list first, then deletes them (never delete from a dict while iterating it) and adds to the "expired" count. Call it from `stats()` and from `put` when a NEW key arrives at capacity.',
        'In `get`, an expired entry is deleted and counted as both expired and a miss. On a hit, `move_to_end` but keep the old `expires_at`. In `put`, always store a fresh `clock() + ttl`.',
      ] },
  },
};

export default lesson;

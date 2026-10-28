import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p6-logging-config',
  title: 'Logging and configuration',
  minutes: 17,
  summary:
    'Replace print with the logging module, emit structured JSON logs with correlation ids, and configure apps through environment variables without leaking secrets.',
  blocks: [
    { kind: 'text', md: md`
      ## Why not print?
      At 3 a.m. the only window into a production app is its logs. \`print\` gives you text with no
      severity, no timestamp, no idea which module wrote it, and no way to turn detail up or down
      without editing code. The \`logging\` module gives you all of that, configured in one place.
    ` },
    { kind: 'text', md: md`
      ## The four pieces
      - **Logger** - what your code calls. Named and hierarchical: \`taskapi.db\` is a child of \`taskapi\`.
      - **Level** - \`DEBUG\` < \`INFO\` < \`WARNING\` < \`ERROR\` < \`CRITICAL\`. Below the threshold is dropped.
      - **Handler** - *where* records go: stdout, a file, a log service.
      - **Formatter** - *how* a record becomes text (or JSON).

      Each module does \`log = logging.getLogger(__name__)\`; the app's entry point configures
      handlers once, e.g. \`logging.basicConfig(level=logging.INFO)\`. The setup below is what
      basicConfig does for you.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import logging, sys

        log = logging.getLogger("shop.orders")
        log.handlers.clear()                  # safe to re-run
        h = logging.StreamHandler(sys.stdout)
        h.setFormatter(logging.Formatter(
            "%(levelname)s:%(name)s:%(message)s"))
        log.addHandler(h)
        log.propagate = False
        log.setLevel(logging.WARNING)

        log.debug("cart loaded")
        log.info("order %s placed", 42)
        log.warning("stock low: %d left", 2)
        log.error("payment failed")
      `,
      options: [
        'WARNING:shop.orders:stock low: 2 left\nERROR:shop.orders:payment failed',
        'DEBUG:shop.orders:cart loaded\nINFO:shop.orders:order 42 placed\nWARNING:shop.orders:stock low: 2 left\nERROR:shop.orders:payment failed',
        'ERROR:shop.orders:payment failed',
        'WARNING:shop.orders:stock low: %d left\nERROR:shop.orders:payment failed',
      ],
      answer: 0,
      explain:
        'With the level at WARNING, debug and info calls are dropped cheaply. The rest are formatted: `%(name)s` is the logger name, and the `%d` placeholder is filled from the extra argument. In production you run at INFO; when debugging you flip one setting to DEBUG - no code change.' },
    { kind: 'mcq',
      q: 'Why do style guides prefer `log.debug("loaded %s rows", n)` over `log.debug(f"loaded {n} rows")`?',
      options: [
        'f-strings are deprecated',
        'The message is only formatted if the record is actually emitted, and log tools can group all events with the same template',
        'logging cannot print f-strings',
        'There is no difference at all',
      ],
      answer: 1,
      explain:
        'With `%s` args, logging skips formatting when DEBUG is off - cheap in hot loops. The constant template ("loaded %s rows") also lets log platforms count identical events. f-strings work, but you lose both benefits (ruff\'s `G004` rule flags them).' },
    { kind: 'text', md: md`
      ## Logging well
      - **DEBUG** details for developers, **INFO** normal business events ("task created"),
        **WARNING** something odd but handled, **ERROR** an operation failed, **CRITICAL** the app cannot continue.
      - In an \`except\` block, \`log.exception("payment failed")\` logs at ERROR **with the traceback**.
      - **Never log secrets or personal data**: passwords, tokens, API keys, full card numbers.
        Logs are copied to many systems and kept for months.
      - Libraries never configure logging; only the application's entry point does.
    ` },
    { kind: 'text', md: md`
      ## Structured (JSON) logs
      Log platforms (Datadog, Grafana Loki, Google Cloud Logging) can index JSON fields, so you can
      search \`level=ERROR AND task_id=7\` instead of grepping text. Pass fields with \`extra=\`;
      they become attributes of the log record.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import json, logging, sys

        class JsonFormatter(logging.Formatter):
            def format(self, record):
                data = {"level": record.levelname,
                        "msg": record.getMessage()}
                if hasattr(record, "task_id"):
                    data["task_id"] = record.task_id
                return json.dumps(data)

        log = logging.getLogger("api.json")
        log.handlers.clear()
        h = logging.StreamHandler(sys.stdout)
        h.setFormatter(JsonFormatter())
        log.addHandler(h)
        log.propagate = False
        log.setLevel(logging.INFO)

        log.info("task %s overdue", 7, extra={"task_id": 7})
      `,
      options: [
        '{"level": "INFO", "msg": "task 7 overdue", "task_id": 7}',
        '{"level": "INFO", "msg": "task %s overdue", "task_id": 7}',
        '{"level": "INFO", "msg": "task 7 overdue"}',
        "{'level': 'INFO', 'msg': 'task 7 overdue', 'task_id': 7}",
      ],
      answer: 0,
      explain:
        '`record.getMessage()` merges the template with its args. `extra={"task_id": 7}` sets `record.task_id`, so the formatter adds it as a field. `json.dumps` writes JSON with double quotes - one JSON object per line is what log shippers expect. (Real formatters also add a timestamp; it is left out here so the output is predictable.)' },
    { kind: 'text', md: md`
      ## Correlation ids
      One request can produce twenty log lines, mixed with lines from other requests. Give each
      request an id (reuse an incoming \`X-Request-ID\` header or generate one), put it on **every**
      log line, and return it in the response header. Then "search request_id=r-7f3a" shows one
      request's whole story - across services too, if you pass the header along.
    ` },
    { kind: 'code', lang: 'python', code: md`
      import contextvars, logging, sys

      request_id = contextvars.ContextVar("request_id", default="-")

      class RequestIdFilter(logging.Filter):
          def filter(self, record):
              record.request_id = request_id.get()
              return True               # keep the record

      log = logging.getLogger("api.req")
      log.handlers.clear()
      h = logging.StreamHandler(sys.stdout)
      h.addFilter(RequestIdFilter())
      fmt = "[%(request_id)s] %(message)s"
      h.setFormatter(logging.Formatter(fmt))
      log.addHandler(h)
      log.setLevel(logging.INFO)
      log.propagate = False

      log.info("startup")
      request_id.set("r-7f3a")          # middleware does this
      log.info("task created")
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      # FastAPI middleware: one id per request
      @app.middleware("http")
      async def add_request_id(request, call_next):
          rid = request.headers.get("X-Request-ID") or uuid4().hex
          token = request_id.set(rid)
          try:
              response = await call_next(request)
          finally:
              request_id.reset(token)
          response.headers["X-Request-ID"] = rid
          return response
    ` },
    { kind: 'mcq',
      q: 'Why store the request id in a `ContextVar` instead of a module-level global variable?',
      options: [
        'Globals are slower',
        'An async server handles many requests at once; a global would be overwritten by whichever request ran last, while a ContextVar holds a separate value per request task',
        'ContextVars are written to disk',
        'logging cannot read globals',
      ],
      answer: 1,
      explain:
        'Concurrency turns a global into shared mutable state: request A logs with request B\'s id. `contextvars` gives each asyncio task (and thread) its own value, and `reset(token)` restores the previous one when the request ends.' },
    { kind: 'text', md: md`
      ## Configuration: the 12-factor way
      **Config** is everything that differs between deploys: database URL, credentials, log level,
      feature flags. The Twelve-Factor App rule: keep it in **environment variables**, not code.
      Then the *same* image runs on your Mac, in CI, in staging and in production.
      One catch: environment variables are **always strings**.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        import os

        os.environ["APP_DEBUG"] = "false"
        os.environ["APP_WORKERS"] = "4"

        print(bool(os.environ["APP_DEBUG"]))
        print(os.environ["APP_WORKERS"] * 2)
      `,
      options: ['False\n8', 'True\n44', 'True\n8', 'False\n44'],
      answer: 1,
      explain:
        '`bool()` of any non-empty string is True - including "false". And "4" * 2 is string repetition: "44". Convert explicitly (`int(...)`, a proper boolean parser) and validate at startup; that is exactly what pydantic-settings does for you.' },
    { kind: 'text', md: md`
      ## Secrets and .env files
      Secrets (DB passwords, API keys, signing keys) **never** go in code or Git - not even in a
      private repo. Locally, keep them in a \`.env\` file listed in \`.gitignore\`, and commit a
      \`.env.example\` with the names but no real values. In production, the platform injects them
      (GitHub Actions secrets, Fly/Render secrets, Google Secret Manager).
    ` },
    { kind: 'code', lang: 'bash', code: md`
      # .env  (gitignored, never committed)
      DATABASE_URL=postgresql://app:app@localhost:5432/tasks
      LOG_LEVEL=DEBUG

      # .env.example  (committed: names only)
      DATABASE_URL=
      LOG_LEVEL=INFO

      # in zsh
      export LOG_LEVEL=DEBUG              # whole session
      LOG_LEVEL=DEBUG python -m taskapi   # one command
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      from pydantic_settings import BaseSettings, SettingsConfigDict

      class Settings(BaseSettings):
          model_config = SettingsConfigDict(env_file=".env")

          database_url: str          # required: fails fast
          log_level: str = "INFO"
          debug: bool = False        # "false" -> False
          port: int = 8000

      settings = Settings()  # env vars + .env, validated
    ` },
    { kind: 'mcq',
      q: 'You pushed a commit containing a real API key to GitHub, then deleted the file in the next commit. What must you do first?',
      options: [
        'Nothing; the file is deleted',
        'Make the repo private',
        'Revoke/rotate the key at the provider immediately, then clean up history and turn on secret scanning',
        'Rewrite Git history with a force push and keep using the key',
      ],
      answer: 2,
      explain:
        'The key is still in Git history, and bots scrape GitHub for keys within minutes. Assume it is compromised: rotate it first. History rewriting and push protection prevent the next leak but cannot un-leak this one.' },
    { kind: 'fill',
      q: 'In zsh, type the command that sets `LOG_LEVEL` to `DEBUG` for this terminal session and every program started from it:',
      accept: ['export LOG_LEVEL=DEBUG', 'export LOG_LEVEL="DEBUG"', "export LOG_LEVEL='DEBUG'"],
      placeholder: 'export ...',
      explain:
        '`export` marks the variable to be copied into the environment of child processes. Without it (`LOG_LEVEL=DEBUG` alone) it is just a shell variable that `python` would not see. No spaces around `=` in shell.' },
    { kind: 'exercise', id: 'p6-logging-config-ex', lang: 'python',
      prompt: md`
        Write \`load_settings(env)\` that builds the frozen \`Settings\` dataclass from an env dict
        (in production you would pass \`os.environ\`; tests pass plain dicts).

        | variable | field | rule |
        |---|---|---|
        | \`DATABASE_URL\` | database_url | required, non-empty |
        | \`PORT\` | port | int 1-65535, default 8000 |
        | \`DEBUG\` | debug | true/1/yes/on or false/0/no/off (any case, spaces ok), default False |
        | \`LOG_LEVEL\` | log_level | DEBUG/INFO/WARNING/ERROR/CRITICAL (any case, stored upper), default INFO |
        | \`ALLOWED_ORIGINS\` | allowed_origins | comma-separated, stripped, empties dropped, as a tuple; default () |

        **Helpful errors:** check everything, then raise **one** \`ConfigError\` listing every problem
        (joined with \`"; "\`), each naming the variable and the bad value, e.g.
        \`PORT must be an integer, got 'abc'\`. Never let a raw \`ValueError\` escape.
      `,
      starter: md`
        from dataclasses import dataclass


        class ConfigError(Exception):
            pass


        @dataclass(frozen=True)
        class Settings:
            database_url: str
            port: int = 8000
            debug: bool = False
            log_level: str = "INFO"
            allowed_origins: tuple = ()


        def load_settings(env):
            return Settings(
                database_url=env["DATABASE_URL"],
                port=env.get("PORT", 8000),
                debug=bool(env.get("DEBUG", False)),
                log_level=env.get("LOG_LEVEL", "INFO"),
                allowed_origins=tuple(env.get("ALLOWED_ORIGINS", "").split(",")),
            )
      `,
      solution: md`
        from dataclasses import dataclass


        class ConfigError(Exception):
            pass


        @dataclass(frozen=True)
        class Settings:
            database_url: str
            port: int = 8000
            debug: bool = False
            log_level: str = "INFO"
            allowed_origins: tuple = ()


        TRUE = {"true", "1", "yes", "on"}
        FALSE = {"false", "0", "no", "off"}
        LEVELS = ["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]


        def load_settings(env):
            errors = []
            values = {}

            url = env.get("DATABASE_URL", "").strip()
            if url:
                values["database_url"] = url
            else:
                errors.append("DATABASE_URL is required")

            if "PORT" in env:
                raw = env["PORT"]
                try:
                    port = int(raw)
                except ValueError:
                    errors.append(f"PORT must be an integer, got {raw!r}")
                else:
                    if 1 <= port <= 65535:
                        values["port"] = port
                    else:
                        errors.append(f"PORT must be 1-65535, got {raw!r}")

            if "DEBUG" in env:
                raw = env["DEBUG"]
                flag = raw.strip().lower()
                if flag in TRUE:
                    values["debug"] = True
                elif flag in FALSE:
                    values["debug"] = False
                else:
                    errors.append(f"DEBUG must be true or false, got {raw!r}")

            if "LOG_LEVEL" in env:
                raw = env["LOG_LEVEL"]
                level = raw.strip().upper()
                if level in LEVELS:
                    values["log_level"] = level
                else:
                    allowed = ", ".join(LEVELS)
                    errors.append(f"LOG_LEVEL must be one of {allowed}, got {raw!r}")

            if "ALLOWED_ORIGINS" in env:
                parts = env["ALLOWED_ORIGINS"].split(",")
                values["allowed_origins"] = tuple(p.strip() for p in parts if p.strip())

            if errors:
                raise ConfigError("; ".join(errors))
            return Settings(**values)
      `,
      tests: [
        { name: 'defaults with only DATABASE_URL', code: md`
          s = load_settings({"DATABASE_URL": "sqlite:///tasks.db"})
          assert s == Settings("sqlite:///tasks.db", 8000, False, "INFO", ()), s
        ` },
        { name: 'converts types', code: md`
          s = load_settings({
              "DATABASE_URL": "postgresql://db/tasks",
              "PORT": "9000",
              "DEBUG": " Yes ",
              "LOG_LEVEL": "debug",
              "ALLOWED_ORIGINS": "https://a.com, https://b.com,",
          })
          assert s.port == 9000 and isinstance(s.port, int), repr(s.port)
          assert s.debug is True, repr(s.debug)
          assert s.log_level == "DEBUG", s.log_level
          assert s.allowed_origins == ("https://a.com", "https://b.com"), s.allowed_origins
        ` },
        { name: '"false" really means False', code: md`
          for raw in ["false", "0", " OFF ", "No"]:
              s = load_settings({"DATABASE_URL": "x", "DEBUG": raw})
              assert s.debug is False, f"DEBUG={raw!r} gave {s.debug!r}"
        ` },
        { name: 'missing or empty DATABASE_URL', code: md`
          for env in [{}, {"DATABASE_URL": ""}]:
              try:
                  load_settings(env)
              except ConfigError as e:
                  assert "DATABASE_URL" in str(e), str(e)
              else:
                  raise AssertionError(f"{env} should raise ConfigError")
        ` },
        { name: 'bad values name the variable and the value', code: md`
          cases = {"PORT": "abc", "DEBUG": "maybe", "LOG_LEVEL": "LOUD"}
          for var, bad in cases.items():
              try:
                  load_settings({"DATABASE_URL": "x", var: bad})
              except ConfigError as e:
                  assert var in str(e) and bad in str(e), str(e)
              else:
                  raise AssertionError(f"{var}={bad!r} should raise ConfigError")
          try:
              load_settings({"DATABASE_URL": "x", "PORT": "70000"})
          except ConfigError as e:
              assert "PORT" in str(e), str(e)
          else:
              raise AssertionError("PORT=70000 is out of range")
        ` },
        { name: 'reports every problem at once', code: md`
          try:
              load_settings({"PORT": "x", "DEBUG": "maybe"})
          except ConfigError as e:
              msg = str(e)
              for var in ["DATABASE_URL", "PORT", "DEBUG"]:
                  assert var in msg, f"{var} missing from: {msg}"
          else:
              raise AssertionError("should raise ConfigError")
        ` },
        { name: 'reads only the dict it is given', code: md`
          import os
          os.environ["DATABASE_URL"] = "postgresql://from-real-env"
          try:
              load_settings({})
          except ConfigError:
              pass
          else:
              raise AssertionError("use the env argument, not os.environ")
          finally:
              del os.environ["DATABASE_URL"]
        ` },
      ],
      hints: [
        'Keep two collections: an `errors` list and a `values` dict of fields that parsed. Only pass the fields that were present to `Settings(**values)`, so defaults apply to the rest.',
        'Wrap `int(raw)` in try/except ValueError and append a message instead of letting it escape. For booleans, compare `raw.strip().lower()` against two sets of words.',
        'After checking every variable: `if errors: raise ConfigError("; ".join(errors))`. Use `{raw!r}` in messages so the bad value appears quoted.',
      ] },
  ],
  cards: [
    { front: 'Logger, handler, formatter: who does what?', back: 'Logger: what code calls (named, has a level). Handler: where records go. Formatter: how a record is rendered (text or JSON).' },
    { front: 'Log levels in order?', back: 'DEBUG < INFO < WARNING < ERROR < CRITICAL. Records below the effective level are dropped.' },
    { front: 'How to log an error with its traceback?', back: '`log.exception("msg")` inside an `except` block (logs at ERROR level).' },
    { front: 'What is a correlation (request) id for?', back: 'One id on every log line of a request (and in X-Request-ID) so you can follow one request through all logs and services.' },
    { front: 'Twelve-factor config rule?', back: 'Config that varies between deploys lives in environment variables, so one image runs everywhere. Remember: env values are strings.' },
    { front: 'A secret was pushed to Git. First step?', back: 'Rotate/revoke it immediately. Then clean history and enable secret scanning.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          import logging, sys

          app = logging.getLogger("shopapp")
          app.handlers.clear()
          h = logging.StreamHandler(sys.stdout)
          h.setFormatter(logging.Formatter("%(levelname)s %(name)s %(message)s"))
          app.addHandler(h)
          app.setLevel(logging.INFO)
          app.propagate = False

          db = logging.getLogger("shopapp.db")
          db.setLevel(logging.NOTSET)       # safe to re-run
          db.info("connected")
          db.debug("SELECT 1")
          db.setLevel(logging.DEBUG)
          db.debug("SELECT 2")
        `,
        options: [
          'INFO shopapp.db connected',
          'INFO shopapp.db connected\nDEBUG shopapp.db SELECT 2',
          'INFO shopapp connected\nDEBUG shopapp SELECT 2',
          'INFO shopapp.db connected\nDEBUG shopapp.db SELECT 1\nDEBUG shopapp.db SELECT 2',
        ],
        answer: 1,
        explain:
          '`shopapp.db` has no handler and no level of its own, so its effective level is the parent\'s INFO: "SELECT 1" is dropped. After `setLevel(DEBUG)` the record passes the child\'s check, then *propagates* to the parent\'s handlers - and propagation does not re-check the parent logger\'s level, only handler levels. `%(name)s` stays the originating logger.' },
      { kind: 'predict', lang: 'python',
        code: md`
          env = {"PORT": "8080"}
          print(repr(env.get("PORT", 8000)), repr({}.get("PORT", 8000)))
        `,
        options: ["8080 8000", "'8080' '8000'", "'8080' 8000", "8080 '8000'"],
        answer: 2,
        explain:
          'A value from the environment is a string, but the default you wrote is an int, so the type depends on whether the variable was set - a bug waiting for production. Convert in one place: `int(env.get("PORT", "8000"))`, or let a settings class do it.' },
      { kind: 'mcq',
        q: 'You maintain a small library used by many apps. How should it handle logging?',
        options: [
          'Call `logging.basicConfig(level=logging.DEBUG)` at import so users see everything',
          'Use `logging.getLogger(__name__)` and never configure handlers or levels; the application decides what to show',
          'Use print instead, it is simpler',
          'Write to its own log file in the current directory',
        ],
        answer: 1,
        explain:
          'Configuring logging is the application\'s job. A library that calls basicConfig hijacks the app\'s output (and makes the app\'s own basicConfig a no-op). Libraries just log to named loggers; at most they add a `NullHandler`.' },
      { kind: 'mcq',
        q: '`main.py` calls `logging.basicConfig(level=logging.DEBUG)`, but debug logs never appear. An imported module already called `logging.basicConfig()` at import time. Why?',
        options: [
          'DEBUG is disabled in Python 3.12',
          'basicConfig does nothing if the root logger already has handlers, so the second call (with your level) is ignored',
          'basicConfig can only be called from __main__',
          'Logging requires a restart',
        ],
        answer: 1,
        explain:
          'basicConfig is a "configure once" helper: if root already has handlers, it silently returns (unless you pass `force=True`). One more reason modules must not configure logging at import time.' },
      { kind: 'mcq',
        q: 'Your app runs in a container on a cloud platform. Where should it write logs?',
        options: [
          'To /var/log/app.log inside the container',
          'To stdout/stderr, one event per line; the platform collects, stores and indexes them',
          'Into the database',
          'Nowhere in production, to save space',
        ],
        answer: 1,
        explain:
          'Containers are disposable: files inside vanish on restart and nobody can see them across 10 instances. The twelve-factor rule is "treat logs as event streams" - write to stdout and let the platform route them (and set `PYTHONUNBUFFERED=1` so lines appear immediately).' },
      { kind: 'mcq',
        q: 'Which `except` block gives the on-call engineer the most useful log?',
        code: md`
          # A
          except Exception:
              print("error")
          # B
          except Exception as e:
              log.error("charge failed: %s", e)
          # C
          except Exception:
              log.exception("charge failed order_id=%s", order.id)
              raise
        `,
        lang: 'python',
        options: ['A', 'B', 'C', 'All equal'],
        answer: 2,
        explain:
          'C logs at ERROR with the full traceback, includes the context needed to investigate (the order id), and re-raises so the failure is not silently swallowed. B loses the traceback; A loses everything.' },
      { kind: 'mcq',
        q: 'Your repo is private. A `.env` with the production DB password was committed three months ago. Is rotating the password really necessary?',
        options: [
          'No, the repo is private',
          'Yes: everyone who ever had access (including former staff, CI logs, forks, laptops with clones) may have it; treat it as leaked and rotate',
          'No, just delete the file now',
          'Only if the repo becomes public',
        ],
        answer: 1,
        explain:
          'Private is not secret: clones, forks, CI caches and backups all contain the history. Rotate, remove from history, and add `.env` to `.gitignore` plus secret scanning so it cannot happen again.' },
      { kind: 'fill',
        q: 'Type a Python expression that reads the env var `LOG_LEVEL`, falling back to `"INFO"` if it is not set (os is imported):',
        accept: [
          'os.getenv("LOG_LEVEL", "INFO")',
          "os.getenv('LOG_LEVEL', 'INFO')",
          'os.environ.get("LOG_LEVEL", "INFO")',
          "os.environ.get('LOG_LEVEL', 'INFO')",
          'os.getenv("LOG_LEVEL", default="INFO")',
          "os.getenv('LOG_LEVEL', default='INFO')",
        ],
        placeholder: 'os....',
        explain:
          '`os.getenv(name, default)` and `os.environ.get(name, default)` are equivalent. `os.environ["LOG_LEVEL"]` would raise KeyError when it is missing - the right choice only for required settings, where failing fast at startup is a feature.' },
    ],
    exercise: { kind: 'exercise', id: 'p6-logging-config-test', lang: 'python',
      prompt: md`
        Build a mini pydantic-settings. Write **\`load(cls, env, prefix="")\`** that creates an instance
        of the dataclass \`cls\` from \`env\`, reading each field from the variable
        \`prefix + FIELD_NAME_UPPERCASED\` (\`db_url\` with prefix \`"APP_"\` -> \`APP_DB_URL\`).

        - Convert by the field's type: \`str\`, \`int\`, \`float\`, \`bool\` (true/1/yes/on, false/0/no/off,
          any case, spaces ok) and \`list[str]\` (comma-separated, stripped, empties dropped).
          Any other field type raises \`TypeError\` (even if the variable is absent).
        - Absent variable: use the field's default or \`default_factory\`; with neither it is required.
        - Collect all problems and raise one \`ConfigError\` (defined in the starter), naming each variable
          (and the bad value, for conversion errors).

        Also write **\`describe(obj)\`** that returns a dict of field name -> value for startup logs,
        with \`"***"\` in place of the value for any field whose name contains \`password\`, \`secret\`,
        \`token\` or \`key\`.

        Tip: \`dataclasses.fields(cls)\` gives each field's \`name\`, \`type\`, \`default\` and
        \`default_factory\` (missing ones are \`dataclasses.MISSING\`).
      `,
      starter: md`
        import dataclasses


        class ConfigError(Exception):
            pass


        def load(cls, env, prefix=""):
            values = {}
            for f in dataclasses.fields(cls):
                name = prefix + f.name.upper()
                if name in env:
                    values[f.name] = f.type(env[name])
            return cls(**values)


        def describe(obj):
            return dataclasses.asdict(obj)
      `,
      solution: md`
        import dataclasses


        class ConfigError(Exception):
            pass


        TRUE = {"true", "1", "yes", "on"}
        FALSE = {"false", "0", "no", "off"}
        SUPPORTED = (str, int, float, bool, list[str])
        SECRET_WORDS = ("password", "secret", "token", "key")


        def to_bool(raw):
            flag = raw.strip().lower()
            if flag in TRUE:
                return True
            if flag in FALSE:
                return False
            raise ValueError(raw)


        def convert(raw, typ):
            if typ is bool:
                return to_bool(raw)
            if typ == list[str]:
                return [p.strip() for p in raw.split(",") if p.strip()]
            return typ(raw)   # str, int, float


        def load(cls, env, prefix=""):
            values, errors = {}, []
            for f in dataclasses.fields(cls):
                if f.type not in SUPPORTED:
                    raise TypeError(f"unsupported type for {f.name}: {f.type!r}")
                name = prefix + f.name.upper()
                if name in env:
                    raw = env[name]
                    try:
                        values[f.name] = convert(raw, f.type)
                    except ValueError:
                        errors.append(f"{name}: cannot read {raw!r} as {f.type}")
                elif (f.default is dataclasses.MISSING
                      and f.default_factory is dataclasses.MISSING):
                    errors.append(f"{name} is required")
            if errors:
                raise ConfigError("; ".join(errors))
            return cls(**values)


        def describe(obj):
            out = {}
            for f in dataclasses.fields(obj):
                value = getattr(obj, f.name)
                if any(w in f.name.lower() for w in SECRET_WORDS):
                    value = "***"
                out[f.name] = value
            return out
      `,
      tests: [
        { name: 'reads, converts and applies the prefix', code: md`
          from dataclasses import dataclass, field

          @dataclass
          class AppConfig:
              db_url: str
              port: int = 8000
              debug: bool = False
              ratio: float = 0.5
              origins: list[str] = field(default_factory=list)
              api_key: str = ""

          env = {"APP_DB_URL": "postgresql://db/x", "APP_PORT": "9000",
                 "APP_DEBUG": " On ", "APP_ORIGINS": "a.com, b.com,",
                 "APP_RATIO": "0.25", "OTHER": "ignored"}
          c = load(AppConfig, env, prefix="APP_")
          assert c == AppConfig("postgresql://db/x", 9000, True, 0.25,
                                ["a.com", "b.com"], ""), c
        ` },
        { name: 'defaults and default_factory', code: md`
          c1 = load(AppConfig, {"DB_URL": "x"})
          assert c1 == AppConfig("x"), c1
          c2 = load(AppConfig, {"DB_URL": "y"})
          assert c1.origins is not c2.origins, "each instance needs its own list"
        ` },
        { name: '"false" means False', code: md`
          c = load(AppConfig, {"DB_URL": "x", "DEBUG": "false"})
          assert c.debug is False, repr(c.debug)
        ` },
        { name: 'all problems in one ConfigError', code: md`
          try:
              load(AppConfig, {"APP_PORT": "abc", "APP_DEBUG": "maybe"}, prefix="APP_")
          except ConfigError as e:
              msg = str(e)
              for part in ["APP_DB_URL", "APP_PORT", "abc", "APP_DEBUG", "maybe"]:
                  assert part in msg, f"{part!r} missing from: {msg}"
          else:
              raise AssertionError("should raise ConfigError")
        ` },
        { name: 'unsupported field type raises TypeError', code: md`
          @dataclass
          class Weird:
              tags: dict = field(default_factory=dict)

          try:
              load(Weird, {})
          except TypeError:
              pass
          else:
              raise AssertionError("dict fields are not supported")
        ` },
        { name: 'describe masks secrets', code: md`
          @dataclass
          class Creds:
              user: str
              db_password: str
              API_TOKEN: str
              retries: int = 3

          d = describe(Creds("ana", "hunter2", "t0k"))
          assert d == {"user": "ana", "db_password": "***",
                       "API_TOKEN": "***", "retries": 3}, d
          d = describe(load(AppConfig, {"DB_URL": "x", "API_KEY": "s3cr3t"}))
          assert d["api_key"] == "***" and d["db_url"] == "x", d
        ` },
      ],
      hints: [
        'Loop over dataclasses.fields(cls). For each field build the variable name, then: present -> convert, absent with no default and no default_factory -> required error, otherwise leave it out so the dataclass uses its default.',
        'Write convert(raw, typ): bool needs a word check (bool("false") is True!), `typ == list[str]` splits on commas, and str/int/float can simply be called on the string. Catch ValueError and record an error.',
        'describe: getattr(obj, f.name) for each field; compare against the secret words with f.name.lower() so API_TOKEN is caught too.',
      ] },
  },
};

export default lesson;

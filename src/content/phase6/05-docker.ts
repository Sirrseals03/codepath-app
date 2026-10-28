import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p6-docker',
  title: 'Docker for Python apps',
  minutes: 18,
  summary:
    'Containers vs VMs, images vs containers, a production Dockerfile for FastAPI, layer caching, the everyday docker commands and docker compose for local development.',
  blocks: [
    { kind: 'text', md: md`
      ## Ship the machine, not just the code
      Your app needs a specific Python, system libraries, your locked packages and the right
      settings. A **container image** bundles all of that into one artifact that runs the same on
      your Mac, in CI and on a cloud server. "Works on my machine" becomes "works in this image".
    ` },
    { kind: 'text', md: md`
      ## Containers vs virtual machines
      - A **VM** emulates a whole computer and boots its own operating system kernel:
        gigabytes, starts in tens of seconds or minutes.
      - A **container** is a normal process on the host's Linux kernel, fenced off with
        *namespaces* (its own filesystem, network, process list) and *cgroups* (CPU/memory limits):
        megabytes, starts in about a second.

      Containers need a Linux kernel, so on macOS Docker Desktop (or OrbStack, colima) quietly runs
      one small Linux VM and puts your containers inside it.
    ` },
    { kind: 'mcq',
      q: 'Why does a container start so much faster than a VM?',
      options: [
        'Containers are written in a faster language',
        'A container is an isolated process sharing the host\'s kernel; there is no guest OS to boot',
        'Containers skip loading the application',
        'Containers run without memory limits',
      ],
      answer: 1,
      explain:
        'Starting a container is roughly "start a process with some isolation settings". A VM must boot a full kernel and OS first. The trade-off: VMs isolate more strongly, containers share the host kernel.' },
    { kind: 'text', md: md`
      ## Images vs containers
      An **image** is a read-only template made of stacked **layers** - think *class*. A **container**
      is a running instance of an image with its own thin writable layer - think *object*. You can
      start many containers from one image. Images live in a **registry** (Docker Hub, GitHub
      Container Registry) under a name and tag, like \`python:3.12-slim\`.
    ` },
    { kind: 'code', lang: 'dockerfile', code: md`
      FROM python:3.12-slim

      ENV PYTHONDONTWRITEBYTECODE=1 \
          PYTHONUNBUFFERED=1 \
          PIP_NO_CACHE_DIR=1
      WORKDIR /app

      # 1. dependencies: cached until the lock changes
      COPY requirements.lock .
      RUN pip install -r requirements.lock

      # 2. your code: changes on every commit
      COPY pyproject.toml README.md ./
      COPY src/ src/
      RUN pip install --no-deps .

      # 3. never run as root
      RUN useradd --create-home --uid 10001 app
      USER app

      EXPOSE 8000
      CMD ["uvicorn", "taskapi.main:app", \
           "--host", "0.0.0.0", "--port", "8000"]
    ` },
    { kind: 'text', md: md`
      Line by line:
      - \`-slim\`: Debian with just enough to run Python, about 150 MB instead of 1 GB.
      - \`PYTHONUNBUFFERED=1\`: logs reach \`docker logs\` immediately instead of sitting in a buffer.
      - **Dependencies before code**: each instruction is a cached layer. Code changes daily, the lock
        rarely, so the slow \`pip install\` layer is reused on almost every build.
      - **Non-root user**: if someone exploits the app, they are not root inside the container.
      - **Exec-form \`CMD\`** (a JSON list): uvicorn runs as PID 1 and receives the platform's
        stop signal (SIGTERM) to shut down gracefully.
    ` },
    { kind: 'mcq',
      q: 'Why copy `requirements.lock` and run `pip install` BEFORE copying `src/`?',
      options: [
        'pip refuses to run if source code is present',
        'Docker caches each layer; when only code changes, every layer up to `COPY src/` is reused, so dependencies are not reinstalled',
        'It makes the final image smaller',
        'Docker requires COPY instructions in alphabetical order',
      ],
      answer: 1,
      explain:
        'A changed file invalidates the layer that copies it *and every layer after it*. With `COPY . .` first, any code edit would invalidate the pip install - a 2-minute install on every build. Order layers from least to most frequently changing.' },
    { kind: 'mcq',
      q: 'Why `--host 0.0.0.0` instead of uvicorn\'s default `127.0.0.1`?',
      options: [
        '0.0.0.0 is faster',
        'Inside a container, 127.0.0.1 is the container\'s own loopback; traffic forwarded from outside arrives on the container\'s network interface, so the server must listen on all interfaces',
        'Docker forbids 127.0.0.1',
        'It enables HTTPS',
      ],
      answer: 1,
      explain:
        'A server bound to 127.0.0.1 only accepts connections from inside the same container. The classic symptom: the container is running, `docker logs` looks fine, but the browser gets "connection reset".' },
    { kind: 'text', md: md`
      ## .dockerignore
      \`docker build .\` sends the whole folder (the **build context**) to the builder. A
      \`.dockerignore\` keeps out junk that slows builds and secrets that must never be baked in.
    ` },
    { kind: 'code', lang: 'text', code: md`
      # .dockerignore
      .git
      .venv
      __pycache__/
      **/*.pyc
      .pytest_cache/
      .mypy_cache/
      .ruff_cache/
      .env
      tests/
    ` },
    { kind: 'text', md: md`
      ## Everyday commands
      \`-p HOST:CONTAINER\` publishes a port; \`-e\` sets an environment variable.
    ` },
    { kind: 'code', lang: 'bash', code: md`
      docker build -t taskapi:dev .
      docker run --rm -p 8000:8000 -e LOG_LEVEL=DEBUG taskapi:dev

      docker run -d --name api -p 8000:8000 \
        --env-file .env taskapi:dev   # detached
      docker ps                       # running containers
      docker logs -f api              # follow logs
      docker exec -it api sh          # shell inside it
      docker stop api && docker rm api
      docker images                   # local images
    ` },
    { kind: 'fill',
      q: 'Type the command that builds an image from the Dockerfile in the current folder and tags it `taskapi:1.0`:',
      accept: [
        'docker build -t taskapi:1.0 .',
        'docker build --tag taskapi:1.0 .',
        'docker build . -t taskapi:1.0',
        'docker build . --tag taskapi:1.0',
        'docker buildx build -t taskapi:1.0 .',
        'docker image build -t taskapi:1.0 .',
      ],
      placeholder: 'docker ...',
      explain:
        '`-t name:tag` names the image, and the final `.` is the build context (the folder sent to the builder, where the Dockerfile is found by default). Forgetting the `.` is the most common mistake.' },
    { kind: 'mcq',
      q: 'You run `docker run -p 8080:8000 taskapi:dev`. Which URL reaches the app from your Mac\'s browser?',
      options: [
        'http://localhost:8000',
        'http://localhost:8080',
        'http://0.0.0.0:8000 only',
        'None; you need EXPOSE 8080',
      ],
      answer: 1,
      explain:
        'The left side is the host port, the right side the container port: Mac 8080 -> container 8000. EXPOSE is only documentation; `-p` is what actually publishes a port.' },
    { kind: 'text', md: md`
      Environment values come from several places. Later sources win: the image's \`ENV\`, then
      \`--env-file\`, then each \`-e\` flag - just like merging dicts.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        image_env = {"LOG_LEVEL": "INFO", "PORT": "8000"}  # ENV
        env_file = {"LOG_LEVEL": "DEBUG", "DB": "sqlite"}  # --env-file
        flags = {"PORT": "9000"}                           # -e
        final = {**image_env, **env_file, **flags}
        print(final["LOG_LEVEL"], final["PORT"], len(final))
      `,
      options: ['INFO 8000 3', 'DEBUG 9000 3', 'DEBUG 9000 5', 'INFO 9000 3'],
      answer: 1,
      explain:
        'When dicts are merged with `**`, later keys overwrite earlier ones and the result has one entry per distinct key: LOG_LEVEL from the env file, PORT from the flag, DB added = 3 keys. Image defaults are the fallback; runtime settings override them - the twelve-factor idea again.' },
    { kind: 'text', md: md`
      ## Smaller images: multi-stage builds
      Build tools (compilers, pip caches) are not needed at runtime. A **multi-stage** build installs
      into a venv in one stage and copies only that venv into a fresh slim image.
    ` },
    { kind: 'code', lang: 'dockerfile', code: md`
      FROM python:3.12-slim AS build
      RUN python -m venv /venv
      COPY requirements.lock .
      RUN /venv/bin/pip install -r requirements.lock
      COPY pyproject.toml README.md ./
      COPY src/ src/
      RUN /venv/bin/pip install --no-deps .

      FROM python:3.12-slim
      COPY --from=build /venv /venv
      RUN useradd --create-home --uid 10001 app
      USER app
      ENV PATH="/venv/bin:$PATH" PYTHONUNBUFFERED=1
      CMD ["uvicorn", "taskapi.main:app", \
           "--host", "0.0.0.0", "--port", "8000"]
    ` },
    { kind: 'text', md: md`
      ## docker compose for local development
      Real apps need a database too. **Compose** describes several containers in one YAML file and
      starts them together on a private network where each **service name is a hostname**.
    ` },
    { kind: 'code', lang: 'yaml', code: md`
      # compose.yaml
      services:
        api:
          build: .
          ports:
            - "8000:8000"
          environment:
            DATABASE_URL: postgresql://app:app@db:5432/tasks
            LOG_LEVEL: DEBUG
          depends_on:
            db:
              condition: service_healthy
        db:
          image: postgres:16
          environment:
            POSTGRES_USER: app
            POSTGRES_PASSWORD: app
            POSTGRES_DB: tasks
          volumes:
            - pgdata:/var/lib/postgresql/data
          healthcheck:
            test: ["CMD-SHELL", "pg_isready -U app"]
            interval: 2s
            retries: 15
      volumes:
        pgdata:
    ` },
    { kind: 'code', lang: 'bash', code: md`
      docker compose up --build    # build + start all
      docker compose logs -f api
      docker compose exec db psql -U app tasks
      docker compose down          # stop (data kept)
      docker compose down -v       # also delete volumes
    ` },
    { kind: 'mcq',
      q: 'Inside the `api` container, the app connects to `postgresql://app:app@localhost:5432/tasks` and gets "connection refused". Why?',
      options: [
        'Postgres needs a password',
        '`localhost` inside a container means that container itself; the database is reachable at the service name `db`',
        'Port 5432 is blocked on macOS',
        'Compose does not support Postgres',
      ],
      answer: 1,
      explain:
        'Each container has its own network namespace, so `localhost` is the api container, where nothing listens on 5432. Compose\'s network resolves service names: use `db:5432`. (From your Mac, you would use localhost plus a published port.)' },
    { kind: 'exercise', id: 'p6-docker-ex', lang: 'python',
      prompt: md`
        Predict cache behaviour like Docker does. Write \`rebuilt_steps(instructions, changed_files)\` that
        returns the 0-based indexes of the Dockerfile steps that must be **rebuilt**.

        - \`instructions\` are Dockerfile lines such as \`"COPY src/ src/"\`; \`changed_files\` is a set of
          paths (relative to the build context) changed since the last build, e.g. \`{"src/taskapi/main.py"}\`.
        - A \`COPY\` or \`ADD\` step misses the cache if a changed file is one of its **sources**: all
          arguments except the last (the destination), skipping flags such as \`--chown=app:app\`.
        - A source covers a file if it is the same path, a folder containing it (\`src/\` or \`src\` covers
          \`src/a/b.py\` but not \`srcs/x.py\`), or \`.\` (everything). Ignore a leading \`./\`.
        - Once one step misses, **every later step** is rebuilt too. Other instructions never miss on their own.
        - Instruction names are case-insensitive.
      `,
      starter: md`
        def rebuilt_steps(instructions, changed_files):
            rebuilt = []
            for i, line in enumerate(instructions):
                if line.startswith("COPY"):
                    for f in changed_files:
                        if f in line:
                            rebuilt.append(i)
            return rebuilt
      `,
      solution: md`
        def covers(source, path):
            if source.startswith("./"):
                source = source[2:]
            source = source.rstrip("/")
            if source in ("", "."):
                return True
            return path == source or path.startswith(source + "/")


        def rebuilt_steps(instructions, changed_files):
            rebuilt = []
            miss = False
            for i, line in enumerate(instructions):
                parts = line.split()
                if not miss and parts[0].upper() in ("COPY", "ADD"):
                    args = [p for p in parts[1:] if not p.startswith("--")]
                    sources = args[:-1]
                    miss = any(covers(s, f) for s in sources for f in changed_files)
                if miss:
                    rebuilt.append(i)
            return rebuilt
      `,
      tests: [
        { name: 'code change rebuilds from COPY src/ onwards', code: md`
          DF = [
              "FROM python:3.12-slim",                   # 0
              "WORKDIR /app",                            # 1
              "COPY requirements.lock .",                # 2
              "RUN pip install -r requirements.lock",    # 3
              "COPY pyproject.toml README.md ./",        # 4
              "COPY src/ src/",                          # 5
              "RUN pip install --no-deps .",             # 6
              "USER app",                                # 7
              'CMD ["uvicorn", "taskapi.main:app"]',     # 8
          ]
          r = rebuilt_steps(DF, {"src/taskapi/main.py"})
          assert r == [5, 6, 7, 8], r
        ` },
        { name: 'lock change reinstalls dependencies', code: md`
          r = rebuilt_steps(DF, {"requirements.lock"})
          assert r == [2, 3, 4, 5, 6, 7, 8], r
        ` },
        { name: 'nothing changed / file not copied', code: md`
          assert rebuilt_steps(DF, set()) == []
          r = rebuilt_steps(DF, {"tests/test_api.py", "notes.md"})
          assert r == [], f"those files are never copied: {r}"
        ` },
        { name: 'one of several sources changed', code: md`
          r = rebuilt_steps(DF, {"README.md"})
          assert r == [4, 5, 6, 7, 8], r
        ` },
        { name: 'COPY . . invalidates the pip install', code: md`
          bad = ["FROM python:3.12-slim", "WORKDIR /app", "COPY . .",
                 "RUN pip install -r requirements.lock"]
          r = rebuilt_steps(bad, {"src/taskapi/main.py"})
          assert r == [2, 3], r
        ` },
        { name: 'folder prefix must be a whole folder name', code: md`
          df = ["FROM python:3.12-slim", "COPY src src", "RUN echo hi"]
          assert rebuilt_steps(df, {"srcs/x.py"}) == []
          assert rebuilt_steps(df, {"src/x.py"}) == [1, 2]
        ` },
        { name: 'flags, ./ prefix and lowercase instructions', code: md`
          df = ["FROM python:3.12-slim",
                "copy --chown=app:app ./config/ /app/config/",
                "ADD ./static /app/static",
                "CMD ['run']"]
          assert rebuilt_steps(df, {"config/app.toml"}) == [1, 2, 3]
          assert rebuilt_steps(df, {"static/logo.png"}) == [2, 3]
        ` },
      ],
      hints: [
        'Keep a boolean `miss` that becomes True at the first cache miss; from then on, append every index.',
        'For COPY/ADD: split the line, drop tokens starting with "--", and treat everything except the last remaining token as a source.',
        'A helper covers(source, path): strip a leading "./" and trailing "/", then return True for "." or "", for an exact match, or when path starts with source + "/" (the "/" stops "src" matching "srcs").',
      ] },
  ],
  cards: [
    { front: 'Container vs VM?', back: 'VM: emulated machine with its own kernel (heavy, slow to boot). Container: isolated process on the host kernel via namespaces + cgroups (light, fast).' },
    { front: 'Image vs container?', back: 'Image: read-only layered template (like a class). Container: a running instance with a writable layer (like an object).' },
    { front: 'Why copy the lock file before the source code?', back: 'Layer caching: a change invalidates its layer and all later ones, so slow dependency installs stay cached when only code changes.' },
    { front: '`docker run -p 8080:8000` means?', back: 'Host port 8080 forwards to container port 8000 (HOST:CONTAINER).' },
    { front: 'Why `--host 0.0.0.0` in a container?', back: '127.0.0.1 would only accept connections from inside the container itself.' },
    { front: 'How do compose services reach each other?', back: 'By service name as hostname on the compose network, e.g. `db:5432`, not localhost.' },
  ],
  test: {
    questions: [
      { kind: 'predict', lang: 'python',
        code: md`
          steps = ["FROM", "COPY lock", "RUN pip",
                   "COPY src", "RUN useradd", "CMD"]
          dirty = {"COPY src"}
          miss = False
          for s in steps:
              miss = miss or s in dirty
              if miss:
                  print(s)
        `,
        options: ['COPY src', 'COPY src\nRUN useradd\nCMD', 'COPY lock\nCOPY src', 'FROM\nCOPY src\nCMD'],
        answer: 1,
        explain:
          'Once a layer misses the cache, every later layer is rebuilt, because each layer is built on top of the one before it. That is why `RUN useradd` belongs *above* the code copy if you care about every second.' },
      { kind: 'mcq',
        q: 'A Dockerfile starts with `COPY . .` and then `RUN pip install -r requirements.lock`. Builds take 3 minutes even for a one-line code change. Best fix?',
        options: [
          'Use a bigger CI runner',
          'Copy only the lock file, install dependencies, then copy the rest of the code',
          'Add `--no-cache` to docker build',
          'Switch to an alpine base image',
        ],
        answer: 1,
        explain:
          'With `COPY . .` first, every code change invalidates the install layer. Splitting the copy keeps the install cached until the lock changes. `--no-cache` would make every build slow on purpose.' },
      { kind: 'mcq',
        q: 'A Dockerfile ends with `CMD uvicorn taskapi.main:app --host 0.0.0.0` (no brackets). `docker stop` always takes 10 seconds and in-flight requests are cut off. Why?',
        options: [
          'uvicorn is slow to stop',
          'Shell form runs `/bin/sh -c "..."` as PID 1; sh does not forward SIGTERM to uvicorn, so Docker waits 10 s and then kills everything with SIGKILL',
          'The port is wrong',
          'docker stop always takes 10 seconds',
        ],
        answer: 1,
        explain:
          'Use exec form, `CMD ["uvicorn", ...]`, so uvicorn itself is PID 1, receives SIGTERM, stops accepting connections and finishes in-flight requests. Rolling deploys depend on this graceful shutdown.' },
      { kind: 'mcq',
        q: 'An image built on your M-series MacBook starts on a cloud server with `exec format error`. What happened?',
        options: [
          'The image is corrupted',
          'You built an arm64 image and the server is amd64; build for the server\'s platform, e.g. `docker build --platform linux/amd64`, or build in CI on amd64',
          'The server needs Docker Desktop',
          'Python 3.12 does not support servers',
        ],
        answer: 1,
        explain:
          'Images contain CPU-specific binaries. Apple Silicon is arm64; most cloud VMs are x86-64 (amd64). Building in CI (a Linux amd64 runner) or with `--platform`/buildx multi-arch avoids the mismatch.' },
      { kind: 'mcq',
        q: 'To build, a Dockerfile does `COPY .env .`, runs a script, then `RUN rm .env`. Is the secret safe in the final image?',
        options: [
          'Yes, it was deleted',
          'No: the COPY layer still contains .env, and anyone who pulls the image can extract it from that layer (e.g. via `docker history` / saving the image)',
          'Yes, if the image is pushed to a private registry',
          'Only if USER is non-root',
        ],
        answer: 1,
        explain:
          'Layers are immutable; a later `rm` only hides the file in a newer layer. Pass secrets at runtime (env vars from the platform) or use BuildKit build secrets (`RUN --mount=type=secret`), and keep `.env` in `.dockerignore`.' },
      { kind: 'fill',
        q: 'Type the command that opens an interactive shell (`sh`) inside the running container named `api`:',
        accept: [
          'docker exec -it api sh',
          'docker exec -ti api sh',
          'docker exec -it api /bin/sh',
          'docker exec -it api bash',
          'docker exec -it api /bin/bash',
          'docker exec -i -t api sh',
          'docker container exec -it api sh',
        ],
        placeholder: 'docker ...',
        explain:
          '`exec` runs a new process in an existing container; `-i` keeps stdin open and `-t` gives it a terminal. `docker run` would start a *new* container instead.' },
      { kind: 'fill',
        q: 'Type the command that follows (streams) the logs of the container named `api`:',
        accept: ['docker logs -f api', 'docker logs --follow api', 'docker container logs -f api', 'docker container logs --follow api'],
        placeholder: 'docker ...',
        explain:
          '`docker logs` shows what the container wrote to stdout/stderr - which is why apps in containers should log there. `-f` keeps streaming new lines, like `tail -f`.' },
      { kind: 'mcq',
        q: 'In compose, `api` has `depends_on: [db]` (no condition) and crashes on startup with "connection refused" about half the time. Why, and what fixes it?',
        options: [
          'depends_on is ignored by compose',
          'depends_on only waits for the db container to *start*, not for Postgres to accept connections; add a healthcheck and `condition: service_healthy` (and retry DB connections in the app)',
          'The db service must be listed first in the file',
          'Use `links:` instead',
        ],
        answer: 1,
        explain:
          'A started container is not a ready service: Postgres needs a few seconds to initialize. A healthcheck (`pg_isready`) plus `service_healthy` makes compose wait. Apps should also retry on startup, because in production dependencies restart too.' },
    ],
    exercise: { kind: 'exercise', id: 'p6-docker-test', lang: 'python',
      prompt: md`
        Write \`parse_env_file(text)\` for the \`.env\` format used by docker compose and python-dotenv.
        Return a dict of strings.

        - One \`KEY=VALUE\` per line. Skip blank lines and lines whose first non-space character is \`#\`.
          An optional \`export \` prefix is allowed. Spaces around the key and value are stripped.
        - Keys match \`[A-Za-z_][A-Za-z0-9_]*\`. Later lines override earlier ones. \`KEY=\` gives \`""\`.
        - **Unquoted** values: a \`#\` preceded by whitespace starts a comment; a \`#\` inside a word
          (\`abc#123\`) is kept.
        - **Single quotes**: everything up to the closing \`'\` is literal (no escapes, no comments).
        - **Double quotes**: like single, but \`\n\`, \`\t\`, \`\"\` and \`\\\` are escapes.
        - After a closing quote only whitespace or a \`# comment\` may follow.
        - Bad lines (no \`=\`, invalid key, unterminated quote, junk after a quote) raise \`ValueError\`
          whose message contains \`line N\` (1-based).
      `,
      starter: md`
        def parse_env_file(text):
            env = {}
            for line in text.splitlines():
                if line and not line.startswith("#"):
                    key, value = line.split("=")
                    env[key] = value
            return env
      `,
      solution: md`
        import re

        KEY = re.compile(r"[A-Za-z_][A-Za-z0-9_]*")
        ESCAPES = {"n": "\n", "t": "\t", '"': '"', "\\": "\\"}


        def parse_value(raw, n):
            rest = raw.strip()
            if rest[:1] == "'":
                end = rest.find("'", 1)
                if end == -1:
                    raise ValueError(f"line {n}: unterminated quote")
                value, tail = rest[1:end], rest[end + 1:]
            elif rest[:1] == '"':
                out, i = [], 1
                while i < len(rest):
                    c = rest[i]
                    if c == "\\" and i + 1 < len(rest):
                        nxt = rest[i + 1]
                        out.append(ESCAPES.get(nxt, "\\" + nxt))
                        i += 2
                    elif c == '"':
                        break
                    else:
                        out.append(c)
                        i += 1
                else:
                    raise ValueError(f"line {n}: unterminated quote")
                value, tail = "".join(out), rest[i + 1:]
            else:
                m = re.search(r"\s#", raw)
                return (raw[:m.start()] if m else raw).strip()
            tail = tail.strip()
            if tail and not tail.startswith("#"):
                raise ValueError(f"line {n}: unexpected text after quote")
            return value


        def parse_env_file(text):
            env = {}
            for n, line in enumerate(text.split("\n"), start=1):
                line = line.strip()
                if not line or line.startswith("#"):
                    continue
                if line.startswith("export "):
                    line = line[len("export "):]
                if "=" not in line:
                    raise ValueError(f"line {n}: expected KEY=VALUE")
                key, raw = line.split("=", 1)
                key = key.strip()
                if not KEY.fullmatch(key):
                    raise ValueError(f"line {n}: invalid key {key!r}")
                env[key] = parse_value(raw, n)
            return env
      `,
      tests: [
        { name: 'simple pairs', code: md`
          r = parse_env_file("A=1\nB=hello world\n")
          assert r == {"A": "1", "B": "hello world"}, r
        ` },
        { name: 'comments, blank lines and export', code: md`
          text = "# database\n\nexport DB_URL=postgres://db/x\n   # indented\n"
          r = parse_env_file(text)
          assert r == {"DB_URL": "postgres://db/x"}, r
        ` },
        { name: 'inline comments vs # inside a value', code: md`
          text = "PORT=8000 # web\nPASS=abc#123\nEMPTY=\nE2=   # nothing\n"
          r = parse_env_file(text)
          assert r == {"PORT": "8000", "PASS": "abc#123", "EMPTY": "", "E2": ""}, r
        ` },
        { name: 'spaces around key and value, later lines win', code: md`
          r = parse_env_file("  KEY =  value  \nKEY2=a\nKEY2=b")
          assert r == {"KEY": "value", "KEY2": "b"}, r
        ` },
        { name: 'single quotes are literal', code: md`
          r = parse_env_file("RAW='a\\nb # not a comment'  # comment")
          assert r == {"RAW": "a\\nb # not a comment"}, r
        ` },
        { name: 'double quotes support escapes', code: md`
          text = 'MSG="hello\\nworld"\nQ="say \\"hi\\""\nD="x # y" # real comment'
          r = parse_env_file(text)
          assert r == {"MSG": "hello\nworld", "Q": 'say "hi"', "D": "x # y"}, r
        ` },
        { name: 'bad lines raise ValueError with the line number', code: md`
          cases = {
              "NOEQUALS": "line 1",
              "1BAD=x": "line 1",
              'OK=1\nU="open': "line 2",
              "\n\nA='x' junk": "line 3",
              "A=1\nMY KEY=2": "line 2",
          }
          for text, where in cases.items():
              try:
                  parse_env_file(text)
              except ValueError as e:
                  assert where in str(e), f"{text!r}: {e}"
              else:
                  raise AssertionError(f"{text!r} should raise ValueError")
        ` },
      ],
      hints: [
        'Handle each line in stages: strip, skip blanks/comments, remove "export ", split once on "=", validate the key with a regex, then parse the value.',
        'Branch on the first character of the stripped value: \' (find the next \'), " (walk characters, handling backslash escapes until an unescaped "), or unquoted (cut at the first whitespace followed by #, using re.search(r"\\s#", raw)).',
        'For quoted values keep the text after the closing quote: after stripping it must be empty or start with "#". Use enumerate(text.split("\\n"), start=1) so every error can say f"line {n}".',
      ] },
  },
};

export default lesson;

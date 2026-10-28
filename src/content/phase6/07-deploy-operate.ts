import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p6-deploy-operate',
  title: 'Deploying and operating in production',
  minutes: 18,
  summary:
    'Deploy a container to Render, Fly.io or Cloud Run, add health checks, roll out without downtime, roll back fast, monitor with metrics, logs and alerts, and learn from incidents.',
  blocks: [
    { kind: 'text', md: md`
      ## Deployed is not done
      Shipping means two jobs: **deploy** (get a new version running without hurting users) and
      **operate** (know it is healthy, notice fast when it is not, recover quickly). Teams that do
      this well deploy many times a day, because each deploy is small, boring and reversible.

      ## Where containers run
      Managed container platforms take your image, run it behind HTTPS, restart it when it crashes,
      collect its logs and scale it. Three popular ones (free tiers change often - check current pricing):

      | platform | you give it | notes |
      |---|---|---|
      | Render | a GitHub repo with a Dockerfile | dashboard or render.yaml; free instances sleep when idle |
      | Fly.io | a Dockerfile, via the \`fly\` CLI | fly.toml config; machines in many regions |
      | Google Cloud Run | source or an image, via \`gcloud\` | scales to zero; pay per request |
    ` },
    { kind: 'code', lang: 'bash', code: md`
      # Google Cloud Run (needs the gcloud CLI)
      gcloud auth login
      gcloud config set project my-taskapi
      gcloud run deploy taskapi \
        --source . \
        --region europe-west1 \
        --allow-unauthenticated \
        --set-env-vars LOG_LEVEL=INFO \
        --set-secrets DATABASE_URL=taskapi-db-url:latest
    ` },
    { kind: 'text', md: md`
      ## The port contract
      Cloud Run and Render tell your container which port to listen on through the \`PORT\`
      environment variable (Cloud Run uses 8080 by default). Read it in your settings - e.g. start with
      \`python -m taskapi\`, which calls \`uvicorn.run(app, host="0.0.0.0", port=settings.port)\`.
      Fly.io instead sets \`internal_port\` in \`fly.toml\` to match your app.
    ` },
    { kind: 'mcq',
      q: 'Cloud Run reports: "The container failed to start and listen on the port defined by the PORT=8080 environment variable." The image works locally. Most likely cause?',
      options: [
        'Cloud Run does not support FastAPI',
        'The CMD hard-codes `--port 8000`, so the app listens on the wrong port; read the port from the `PORT` env var',
        'The image is too large',
        'You forgot EXPOSE 8080',
      ],
      answer: 1,
      explain:
        'The platform routes traffic to $PORT and waits for something to listen there. Locally you mapped 8000 yourself, so it worked. EXPOSE is documentation only and would not help. Twelve-factor again: the environment configures the app.' },
    { kind: 'code', lang: 'bash', code: md`
      # Fly.io
      brew install flyctl
      fly auth login
      fly launch --no-deploy        # writes fly.toml
      fly secrets set DATABASE_URL=postgres://...
      fly deploy                    # build + rolling deploy
      fly status
      fly logs
    ` },
    { kind: 'code', lang: 'toml', code: md`
      # fly.toml
      app = "taskapi"
      primary_region = "ams"

      [http_service]
        internal_port = 8000
        force_https = true

        [[http_service.checks]]
          path = "/health"
          interval = "15s"
          timeout = "2s"
          grace_period = "10s"
          method = "GET"
    ` },
    { kind: 'code', lang: 'yaml', code: md`
      # render.yaml (Render "Blueprint")
      services:
        - type: web
          name: taskapi
          runtime: docker
          plan: free
          healthCheckPath: /health
          envVars:
            - key: LOG_LEVEL
              value: INFO
            - key: DATABASE_URL
              sync: false   # secret: set in the dashboard
    ` },
    { kind: 'text', md: md`
      ## Health checks: liveness vs readiness
      Platforms poll an endpoint to decide what to do with each instance:
      - **Liveness** (\`/health\`): "is the process alive?" If not, **restart** it. Keep it trivial.
      - **Readiness** (\`/ready\`): "can it serve traffic right now?" (DB reachable, warmed up). If not,
        **stop sending it requests**, but do not kill it.
    ` },
    { kind: 'code', lang: 'python', run: false, code: md`
      @app.get("/health")
      def health() -> dict[str, str]:
          return {"status": "ok"}             # liveness

      @app.get("/ready")
      def ready(response: Response) -> dict[str, str]:
          if not db_is_reachable():           # readiness
              response.status_code = 503
              return {"status": "unavailable"}
          return {"status": "ready"}
    ` },
    { kind: 'mcq',
      q: 'Your liveness check queries the database. The DB has a 30-second hiccup. What happens?',
      options: [
        'Nothing; health checks are only informational',
        'Every instance fails liveness and is restarted, possibly in a loop - turning a short DB blip into a full outage with cold starts',
        'The database restarts itself',
        'Requests are queued until the DB returns',
      ],
      answer: 1,
      explain:
        'Restarting the app cannot fix the database. Dependency checks belong in readiness (stop routing traffic, keep the process), and liveness should only prove the process itself is responsive.' },
    { kind: 'text', md: md`
      ## Zero-downtime rolling deploys
      A rolling deploy replaces instances **one at a time**: start a new instance, wait until its
      health check passes, shift traffic to it, then drain and stop an old one (on SIGTERM it stops
      accepting requests and finishes in-flight ones). If a new instance never gets healthy, the rollout
      stops and the old version keeps serving. Variants: **blue-green** (start a full new set, switch all
      traffic at once) and **canary** (send 5% of traffic to the new version, watch, then increase).
    ` },
    { kind: 'mcq',
      q: 'During a rolling deploy, old and new versions serve traffic side by side. The new release also drops the `due_date` column that the old code still reads. What happens and what is the safe approach?',
      options: [
        'Nothing; the old instances stop instantly',
        'Old instances error until the rollout finishes; use expand/contract: ship code that stops using the column first, drop the column in a later release',
        'Rolling deploys run migrations after all instances are replaced, so it is safe',
        'Use a bigger database',
      ],
      answer: 1,
      explain:
        'Every migration must be compatible with both the old and the new code, because both run at once (and you may need to roll back). Expand (add new things), migrate code, then contract (remove old things) in a separate deploy.' },
    { kind: 'text', md: md`
      ## Rollbacks
      When a deploy goes wrong, the fastest fix is usually to **go back** to the last good version, then
      investigate calmly. Immutable images tagged with the git SHA make that a one-liner:
    ` },
    { kind: 'code', lang: 'bash', code: md`
      # Cloud Run: send all traffic to an earlier revision
      gcloud run revisions list --service taskapi \
        --region europe-west1
      gcloud run services update-traffic taskapi \
        --region europe-west1 \
        --to-revisions taskapi-00041-abc=100

      # Fly.io: redeploy the previous image
      fly releases --image
      fly deploy --image registry.fly.io/taskapi:<previous>

      # Render: "Rollback" on a previous deploy in the dashboard

      # smoke test after any deploy or rollback
      curl -fsS https://taskapi.example.com/health
    ` },
    { kind: 'fill',
      q: 'Type a curl command that requests `http://localhost:8000/health` and exits with an error if the response is HTTP 4xx/5xx (useful in scripts and CI smoke tests):',
      accept: [
        'curl -f http://localhost:8000/health',
        'curl --fail http://localhost:8000/health',
        'curl -fs http://localhost:8000/health',
        'curl -sf http://localhost:8000/health',
        'curl -fsS http://localhost:8000/health',
        'curl -sSf http://localhost:8000/health',
        'curl -fSs http://localhost:8000/health',
        'curl -sS -f http://localhost:8000/health',
        'curl -f -s http://localhost:8000/health',
      ],
      placeholder: 'curl ...',
      explain:
        'By default curl exits 0 even for a 500 page. `-f` (`--fail`) makes HTTP errors return a non-zero exit code, so `&&` chains and CI steps stop. `-s` hides the progress bar and `-S` still shows errors.' },
    { kind: 'text', md: md`
      ## Monitoring: metrics, logs, traces
      - **Metrics** - numbers over time, cheap to keep. For every service watch **RED**: request
        **R**ate, **E**rror rate, **D**uration (latency), plus saturation (CPU, memory).
      - **Logs** - one structured event per line, searchable by request id (previous lessons).
      - **Traces** - one request's path through every service and DB call (OpenTelemetry).

      Measure latency with **percentiles**, not averages:
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        lat = sorted([20] * 95 + [900] * 5)  # ms, 100 requests
        print(sum(lat) / len(lat))
        print(lat[49], lat[98])              # ~p50, ~p99
      `,
      options: ['64.0\n20 900', '64.0\n20 20', '20.0\n20 900', '64\n64 900'],
      answer: 0,
      explain:
        'The average (64 ms) looks great, yet 1 in 20 users waits almost a second. p50 shows the typical request, p99 the painful tail. Dashboards and alerts use p95/p99 for exactly this reason.' },
    { kind: 'text', md: md`
      ## SLOs, error budgets and alerts
      A **Service Level Objective** states what "good enough" means, e.g. "99.9% of requests succeed
      over 30 days". The remaining 0.1% is the **error budget**: spend it on risky changes; when it is
      gone, slow down and fix reliability. Alert on **symptoms users feel** (error rate, latency vs the
      SLO), make every alert actionable, and link each one to a runbook.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        slo = 0.999                   # 99.9% availability
        minutes = 30 * 24 * 60        # 30-day window
        budget = minutes * (1 - slo)
        print(round(budget, 1))
      `,
      options: ['43.2', '4.3', '432.0', '0.1'],
      answer: 0,
      explain:
        '30 days = 43,200 minutes, and 0.1% of that is 43.2 minutes of allowed downtime per month. Each extra nine divides it by ten: 99.99% leaves about 4.3 minutes - which is why "five nines" is so expensive.' },
    { kind: 'mcq',
      q: 'Which alert should page the on-call engineer at 3 a.m.?',
      options: [
        'CPU above 70% on one instance for 1 minute',
        'More than 2% of requests failing for 5 minutes (burning the error budget fast)',
        'A single 500 error in the logs',
        'Disk usage grew 1% today',
      ],
      answer: 1,
      explain:
        'Page on user-visible symptoms that need action now. High CPU may be fine (the app is just busy); a single error is noise. Lesser signals go to a dashboard or a ticket, not someone\'s phone - alert fatigue makes people ignore the alerts that matter.' },
    { kind: 'text', md: md`
      ## Incidents
      When users are hurt: **detect** (alert or report), **triage** (how bad? declare severity),
      **mitigate** (stop the bleeding: roll back, disable a feature flag, scale up), **communicate**
      (incident channel, status page; one person coordinates), then **resolve** the root cause.
      Mitigate first, diagnose second.
    ` },
    { kind: 'mcq',
      q: 'Errors jump to 30% five minutes after a deploy. What should the on-call engineer do first?',
      options: [
        'Read the diff line by line to find the bug',
        'Roll back to the previous version, confirm errors drop, then investigate',
        'Wait to see whether it recovers by itself',
        'Restart the database',
      ],
      answer: 1,
      explain:
        'The timing points at the deploy, and a rollback is fast, safe and well-practised. Debugging while users suffer is the slow path. Once stable, you can find the root cause without time pressure.' },
    { kind: 'text', md: md`
      ## Blameless post-mortems
      After an incident, write it up: **summary and impact**, **timeline**, **root cause(s)** (ask "why?"
      until you reach a process or system gap), **what went well**, and **action items** with owners to
      prevent it or detect it faster. Blameless means you fix the system, not punish the person -
      otherwise people hide mistakes and the same incident happens again.
    ` },
    { kind: 'exercise', id: 'p6-deploy-operate-ex', lang: 'python',
      prompt: md`
        Simulate a rolling deploy. Write \`rolling_deploy(current, new, is_healthy, max_checks=3)\`.

        - \`current\` lists the version running in each instance slot, e.g. \`["v1", "v1", "v1"]\`.
        - Go through the slots in order. Skip slots that already run \`new\` (no health checks for them).
        - For each other slot: switch it to \`new\`, then call \`is_healthy(slot_index, new)\` up to
          \`max_checks\` times, stopping at the first \`True\`.
        - If a slot never becomes healthy, **roll back**: stop immediately (later slots are untouched and
          never checked) and return every slot to its original version.
        - Return \`{"status": "deployed" | "rolled_back", "versions": [...], "failed_slot": index or None}\`.
        - Do not modify \`current\`.
      `,
      starter: md`
        def rolling_deploy(current, new, is_healthy, max_checks=3):
            for i in range(len(current)):
                current[i] = new
                is_healthy(i, new)
            return {"status": "deployed", "versions": current, "failed_slot": None}
      `,
      solution: md`
        def rolling_deploy(current, new, is_healthy, max_checks=3):
            versions = list(current)
            for slot, old in enumerate(current):
                if old == new:
                    continue
                versions[slot] = new
                for _ in range(max_checks):
                    if is_healthy(slot, new):
                        break
                else:   # no break: never healthy
                    return {"status": "rolled_back",
                            "versions": list(current),
                            "failed_slot": slot}
            return {"status": "deployed", "versions": versions,
                    "failed_slot": None}
      `,
      tests: [
        { name: 'all healthy: every slot updated, one check each', code: md`
          calls = []
          def healthy(slot, version):
              calls.append((slot, version))
              return True
          r = rolling_deploy(["v1", "v1", "v1"], "v2", healthy)
          assert r == {"status": "deployed", "versions": ["v2", "v2", "v2"],
                       "failed_slot": None}, r
          assert calls == [(0, "v2"), (1, "v2"), (2, "v2")], calls
        ` },
        { name: 'slow starter becomes healthy on a later check', code: md`
          answers = {1: [False, False, True]}
          calls = []
          def warming(slot, version):
              calls.append(slot)
              return answers.get(slot, [True]).pop(0)
          r = rolling_deploy(["v1", "v1"], "v2", warming)
          assert r["status"] == "deployed" and r["versions"] == ["v2", "v2"], r
          assert calls == [0, 1, 1, 1], calls
        ` },
        { name: 'never healthy: roll back and stop', code: md`
          calls = []
          def slot1_broken(slot, version):
              calls.append(slot)
              return slot != 1
          r = rolling_deploy(["v1", "v1", "v1"], "v2", slot1_broken, max_checks=2)
          assert r == {"status": "rolled_back", "versions": ["v1", "v1", "v1"],
                       "failed_slot": 1}, r
          assert calls == [0, 1, 1], f"slot 1 checked twice, slot 2 never: {calls}"
        ` },
        { name: 'rollback restores each original version', code: md`
          r = rolling_deploy(["v1", "v1.1", "v1"], "v2",
                             lambda slot, v: slot != 2)
          assert r["versions"] == ["v1", "v1.1", "v1"] and r["failed_slot"] == 2, r
        ` },
        { name: 'slots already on the new version are skipped', code: md`
          calls = []
          def record(slot, version):
              calls.append(slot)
              return True
          r = rolling_deploy(["v2", "v1", "v2"], "v2", record)
          assert r["versions"] == ["v2", "v2", "v2"] and calls == [1], (r, calls)
        ` },
        { name: 'input untouched, empty fleet', code: md`
          fleet = ["v1", "v1"]
          rolling_deploy(fleet, "v2", lambda s, v: True)
          assert fleet == ["v1", "v1"], f"input was modified: {fleet}"
          r = rolling_deploy([], "v2", lambda s, v: True)
          assert r == {"status": "deployed", "versions": [], "failed_slot": None}, r
        ` },
      ],
      hints: [
        'Work on a copy: versions = list(current). Loop with enumerate so you have the slot index and its original version.',
        'Inside, loop up to max_checks times and break on the first True. Python\'s for/else runs the else only when the loop did NOT break - exactly "never became healthy".',
        'On failure return immediately with list(current) as the versions, so later slots are never touched; after the loop, return the "deployed" result.',
      ] },
  ],
  cards: [
    { front: 'Liveness vs readiness?', back: 'Liveness: is the process alive (else restart). Readiness: can it serve traffic now (else stop routing to it). Dependency checks go in readiness.' },
    { front: 'How does a rolling deploy avoid downtime?', back: 'Replace instances one by one; shift traffic only after the new one passes its health check; drain old ones gracefully on SIGTERM.' },
    { front: 'Expand/contract migrations?', back: 'Add new schema first, ship code that uses it, remove old schema in a later deploy - every step works with both old and new code.' },
    { front: 'RED metrics?', back: 'Rate, Errors, Duration (latency percentiles) for every service; plus saturation (CPU, memory).' },
    { front: '99.9% monthly SLO = how much error budget?', back: 'About 43 minutes of failure per 30 days (0.1% of 43,200 minutes).' },
    { front: 'First move in an incident right after a deploy?', back: 'Mitigate: roll back, confirm recovery, then investigate. Afterwards, a blameless post-mortem with owned action items.' },
  ],
  test: {
    questions: [
      { kind: 'mcq',
        q: 'On a free Render instance (or Cloud Run with min instances 0), the first request after a quiet hour takes 30 seconds; later ones are fast. Why?',
        options: [
          'The database is slow in the morning',
          'The service scaled to zero / went to sleep; the first request waits for a cold start (container boot + app startup)',
          'HTTPS certificates are renewed every hour',
          'Python caches expire',
        ],
        answer: 1,
        explain:
          'Scale-to-zero saves money by stopping idle instances, and the price is a cold start. Fixes: keep at least one instance running (min instances 1, a paid plan) and make startup fast (no heavy work at import time).' },
      { kind: 'mcq',
        q: 'You want to rename column `title` to `name` with zero downtime. Which sequence is safe?',
        options: [
          'One deploy: rename the column and update the code',
          '1) add `name` and write to both, 2) backfill and switch reads to `name`, 3) stop writing `title`, 4) later drop `title`',
          'Stop the app, rename, start it again',
          'Drop `title`, then add `name`',
        ],
        answer: 1,
        explain:
          'Expand/contract: at every step both the currently running version and the previous one (for rollbacks) work against the schema. It takes several small deploys, but none of them breaks users.' },
      { kind: 'mcq',
        q: 'During a rolling deploy the platform sends SIGTERM to an old instance. What should a well-behaved web app do?',
        options: [
          'Exit immediately',
          'Ignore it; the platform will retry',
          'Stop accepting new connections, finish in-flight requests, close DB connections, then exit before the grace period ends',
          'Restart itself',
        ],
        answer: 2,
        explain:
          'That is graceful shutdown. uvicorn does it for you if it is PID 1 and receives the signal (exec-form CMD). If the app takes longer than the grace period, the platform sends SIGKILL and requests are cut off.' },
      { kind: 'predict', lang: 'python',
        code: md`
          budget = 43.2                 # minutes this month
          incidents = [12, 5.5, 20]     # minutes of downtime
          left = budget - sum(incidents)
          print(f"{left:.1f} min left")
          print("FREEZE" if left < 10 else "SHIP")
        `,
        options: ['5.7 min left\nFREEZE', '5.7 min left\nSHIP', '37.5 min left\nSHIP', '5.70 min left\nFREEZE'],
        answer: 0,
        explain:
          '43.2 - 37.5 = 5.7 minutes left. Many teams agree in advance that a nearly spent budget means a release freeze: only reliability fixes ship until the budget recovers. The SLO turns "move fast vs be stable" into a number.' },
      { kind: 'mcq',
        q: 'What is a canary deployment?',
        options: [
          'Deploying only on Fridays',
          'Routing a small share of real traffic (e.g. 5%) to the new version, comparing its error rate and latency with the old one, and increasing the share only if it looks healthy',
          'Running tests in production',
          'Deploying to a staging environment first',
        ],
        answer: 1,
        explain:
          'Like the canary in a coal mine, a small exposure reveals problems while most users stay on the known-good version. Rolling back a 5% canary is cheap.' },
      { kind: 'mcq',
        q: 'Which post-mortem action item is the strongest?',
        options: [
          '"Engineers should be more careful with migrations"',
          '"Add a CI job that applies migrations to a copy of the production schema and runs the old app version\'s tests against it" (owner: Ana, due in 2 weeks)',
          '"Remind the team about the incident in the next standup"',
          '"Blame the author of the migration"',
        ],
        answer: 1,
        explain:
          'Good action items change the system so the mistake is caught automatically, and have an owner and a date. "Be more careful" changes nothing, and blame makes the next incident harder to investigate.' },
      { kind: 'mcq',
        q: 'Your dashboard shows average latency is flat at 80 ms, but support reports "the app is sometimes really slow". What should you look at?',
        options: [
          'The average over a longer window',
          'p95/p99 latency (and per-endpoint breakdowns): the tail can be terrible while the average looks fine',
          'Total number of users',
          'CPU of the database host only',
        ],
        answer: 1,
        explain:
          'Averages blend a fast majority with a slow minority. Percentiles show what the unlucky users experience; then traces and request-id logs show *why* those requests were slow.' },
      { kind: 'fill',
        q: 'Which HTTP status code should a readiness endpoint return when the database is unreachable? (just the number)',
        accept: ['503'],
        placeholder: '5xx',
        explain:
          '503 Service Unavailable says "temporarily cannot handle requests", so load balancers stop routing to this instance until it reports 200 again. A 500 would suggest a bug in the endpoint itself.' },
    ],
    exercise: { kind: 'exercise', id: 'p6-deploy-operate-test', lang: 'python',
      prompt: md`
        Build the logic behind a \`/ready\` endpoint. Write \`check_health(checks, clock, timeout_ms=1000)\`.

        - \`checks\` is a list of \`(name, fn, critical)\`. Run every check once, in order.
          \`clock()\` returns seconds (like \`time.monotonic\`); measure each check's duration as
          \`ms = round((after - before) * 1000)\`.
        - A check **fails** if \`fn()\` raises (error \`"<ExceptionType>: <message>"\`), returns a falsy value
          (error \`"check failed"\`), or took longer than \`timeout_ms\` (error \`"timeout: <ms> ms"\`).
          Exceptions must never escape. A passing check has error \`None\`.
        - Overall \`status\`: \`"down"\` if any **critical** check failed, else \`"degraded"\` if any check
          failed, else \`"ok"\`. \`http_status\` is 503 when down, otherwise 200.
        - Return \`{"status": ..., "http_status": ..., "checks": {name: {"ok", "critical", "ms", "error"}}}\`.
      `,
      starter: md`
        def check_health(checks, clock, timeout_ms=1000):
            results = {}
            for name, fn, critical in checks:
                results[name] = {"ok": fn(), "critical": critical, "ms": 0, "error": None}
            ok = all(r["ok"] for r in results.values())
            return {"status": "ok" if ok else "down",
                    "http_status": 200 if ok else 503, "checks": results}
      `,
      solution: md`
        def run_check(fn, clock, timeout_ms):
            before = clock()
            error = None
            try:
                if not fn():
                    error = "check failed"
            except Exception as e:
                error = f"{type(e).__name__}: {e}"
            ms = round((clock() - before) * 1000)
            if error is None and ms > timeout_ms:
                error = f"timeout: {ms} ms"
            return ms, error


        def check_health(checks, clock, timeout_ms=1000):
            results = {}
            critical_failed = any_failed = False
            for name, fn, critical in checks:
                ms, error = run_check(fn, clock, timeout_ms)
                ok = error is None
                results[name] = {"ok": ok, "critical": critical,
                                 "ms": ms, "error": error}
                if not ok:
                    any_failed = True
                    critical_failed = critical_failed or critical
            if critical_failed:
                status = "down"
            elif any_failed:
                status = "degraded"
            else:
                status = "ok"
            return {"status": status,
                    "http_status": 503 if status == "down" else 200,
                    "checks": results}
      `,
      tests: [
        { name: 'all checks pass', code: md`
          class FakeClock:
              def __init__(self):
                  self.now = 100.0
              def __call__(self):
                  return self.now
              def takes(self, seconds, result=True, exc=None):
                  def fn():
                      self.now += seconds
                      if exc:
                          raise exc
                      return result
                  return fn

          clock = FakeClock()
          r = check_health([("db", clock.takes(0.25), True),
                            ("cache", clock.takes(0.125), False)], clock)
          assert r["status"] == "ok" and r["http_status"] == 200, r
          assert r["checks"]["db"] == {"ok": True, "critical": True, "ms": 250, "error": None}, r
          assert r["checks"]["cache"]["ms"] == 125, r["checks"]["cache"]
        ` },
        { name: 'non-critical failure means degraded, still 200', code: md`
          clock = FakeClock()
          r = check_health([("db", clock.takes(0.25), True),
                            ("cache", clock.takes(0.5, result=False), False)], clock)
          assert r["status"] == "degraded" and r["http_status"] == 200, r
          assert r["checks"]["cache"]["error"] == "check failed", r["checks"]["cache"]
        ` },
        { name: 'critical exception means down/503, error captured', code: md`
          clock = FakeClock()
          boom = ConnectionError("db unreachable")
          r = check_health([("db", clock.takes(0.5, exc=boom), True),
                            ("cache", clock.takes(0.25), False)], clock)
          assert r["status"] == "down" and r["http_status"] == 503, r
          assert r["checks"]["db"]["error"] == "ConnectionError: db unreachable", r["checks"]["db"]
          assert r["checks"]["db"]["ms"] == 500, r["checks"]["db"]
          assert r["checks"]["cache"]["ok"] is True, "keep running the other checks"
        ` },
        { name: 'slow checks time out, exactly at the limit is fine', code: md`
          clock = FakeClock()
          r = check_health([("slow", clock.takes(1.5), True),
                            ("edge", clock.takes(1.0), False)], clock, timeout_ms=1000)
          assert r["checks"]["slow"]["error"] == "timeout: 1500 ms", r["checks"]["slow"]
          assert r["checks"]["edge"]["ok"] is True, r["checks"]["edge"]
          assert r["status"] == "down", r
        ` },
        { name: 'falsy results and custom timeout', code: md`
          clock = FakeClock()
          r = check_health([("q", clock.takes(0.25, result=0), False),
                            ("w", clock.takes(0.25, result="yes"), False)], clock,
                           timeout_ms=200)
          assert r["checks"]["q"]["error"] == "check failed", r["checks"]["q"]
          assert r["checks"]["w"]["error"] == "timeout: 250 ms", r["checks"]["w"]
          assert r["status"] == "degraded", r
        ` },
        { name: 'no checks is healthy', code: md`
          r = check_health([], FakeClock())
          assert r == {"status": "ok", "http_status": 200, "checks": {}}, r
        ` },
      ],
      hints: [
        'Write a helper that runs one check: read the clock, call fn inside try/except Exception, read the clock again, and return (ms, error).',
        'Decide the error in order: exception message, then falsy result, then timeout (only if nothing else went wrong). ok is simply `error is None`.',
        'Track two flags while looping - any failure, and any critical failure - then pick "down", "degraded" or "ok" after the loop.',
      ] },
  },
};

export default lesson;

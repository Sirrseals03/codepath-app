import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p6-ci-cd',
  title: 'CI/CD with GitHub Actions',
  minutes: 18,
  summary:
    'Run lint, type checks and tests on every push, build matrices and job graphs, protect main with required checks, handle secrets, and deploy automatically from main.',
  blocks: [
    { kind: 'text', md: md`
      ## Continuous integration and delivery
      **Continuous integration (CI)**: every push and pull request is built and checked
      automatically on a clean machine, within minutes. Nobody merges red code, so \`main\` is always
      healthy. **Continuous delivery** keeps main always releasable; **continuous deployment** goes
      one step further and ships every green commit on main to production automatically.

      ## GitHub Actions vocabulary
      - A **workflow** is a YAML file in \`.github/workflows/\`.
      - \`on:\` lists the **triggers** (push, pull_request, a schedule, a manual button).
      - A workflow has **jobs**; each runs on a fresh **runner** VM (e.g. \`ubuntu-latest\`), in parallel by default.
      - A job is a list of **steps**: \`run:\` executes shell commands, \`uses:\` runs a reusable **action**.
    ` },
    { kind: 'code', lang: 'yaml', code: md`
      # .github/workflows/ci.yml
      name: CI
      on:
        push:
          branches: [main]
        pull_request:

      jobs:
        test:
          runs-on: ubuntu-latest
          steps:
            - uses: actions/checkout@v5
            - uses: actions/setup-python@v6
              with:
                python-version: "3.12"
                cache: pip
                cache-dependency-path: requirements-dev.lock
            - name: Install
              run: |
                pip install -r requirements-dev.lock
                pip install --no-deps -e .
            - name: Lint
              run: |
                ruff check .
                ruff format --check .
            - name: Type check
              run: mypy src
            - name: Test
              run: pytest --cov=taskapi --cov-fail-under=85
    ` },
    { kind: 'text', md: md`
      Each step must succeed (exit code 0) for the next one to run. \`checkout\` comes first because a
      fresh runner has no code at all. \`--cov-fail-under=85\` turns coverage into a **gate**: below
      85% the step exits non-zero and the job fails.
      > Pin actions to a major version (\`@v5\`) and check each action's README for the current one.
    ` },
    { kind: 'mcq',
      q: 'Why do the ruff and mypy steps run before pytest?',
      options: [
        'pytest cannot run until mypy has compiled the code',
        'Fail fast: the cheapest checks run first, so a typo or formatting slip fails in seconds instead of after the full test suite',
        'GitHub requires linting first',
        'Order does not matter at all',
      ],
      answer: 1,
      explain:
        'The job stops at the first failing step. Putting quick checks first gives faster feedback and saves runner minutes. Nothing technical forces the order - it is a feedback-speed choice.' },
    { kind: 'text', md: md`
      ## A YAML trap
      Why is \`"3.12"\` quoted? YAML reads unquoted \`3.10\` as a **number**, and the number
      3.10 is 3.1 - the workflow would ask for Python 3.1. Python does the same:
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        versions = [3.10, 3.11, "3.10"]
        print(versions)
      `,
      options: ["[3.10, 3.11, '3.10']", "[3.1, 3.11, '3.10']", "[3.1, 3.11, 3.1]", "['3.10', '3.11', '3.10']"],
      answer: 1,
      explain:
        'A float has no memory of trailing zeros: 3.10 == 3.1. Only the string keeps "3.10". Always quote version numbers in YAML.' },
    { kind: 'text', md: md`
      ## Caching and matrices
      \`cache: pip\` saves pip's download folder between runs, keyed on a hash of
      \`requirements-dev.lock\` - same idea as Docker layer caching: unchanged lock, warm cache.

      A **matrix** runs the same job for every combination of values: several Python versions or
      operating systems. \`include\` / \`exclude\` tweak the combinations.
    ` },
    { kind: 'code', lang: 'yaml', code: md`
      test:
        runs-on: \${{ matrix.os }}
        strategy:
          fail-fast: false
          matrix:
            os: [ubuntu-latest, macos-latest]
            python-version: ["3.12", "3.13"]
            exclude:
              - os: macos-latest
                python-version: "3.12"
        steps:
          - uses: actions/setup-python@v6
            with:
              python-version: \${{ matrix.python-version }}
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        from itertools import product

        oses = ["ubuntu-latest", "macos-latest"]
        pythons = ["3.12", "3.13"]
        exclude = {("macos-latest", "3.12")}
        jobs = [j for j in product(oses, pythons)
                if j not in exclude]
        print(len(jobs))
        print(jobs[-1])
      `,
      options: [
        "4\n('macos-latest', '3.13')",
        "3\n('macos-latest', '3.13')",
        "3\n('ubuntu-latest', '3.13')",
        "2\n('macos-latest', '3.13')",
      ],
      answer: 1,
      explain:
        'A matrix is a Cartesian product: 2 OSes x 2 versions = 4 combinations, minus 1 excluded = 3 jobs. `product` varies the last list fastest, so the final combination is macOS with 3.13.' },
    { kind: 'text', md: md`
      ## Jobs, needs and the pipeline graph
      Jobs run in parallel unless \`needs:\` says otherwise. \`needs\` turns jobs into a dependency
      graph: build the image only after lint and tests pass, deploy only after the build.
      If a needed job fails, the dependent jobs are **skipped**.
    ` },
    { kind: 'code', lang: 'yaml', code: md`
      jobs:
        lint:     { runs-on: ubuntu-latest, steps: [...] }
        test:     { runs-on: ubuntu-latest, steps: [...] }
        build:
          needs: [lint, test]
          # build the Docker image ...
        deploy:
          needs: build
          if: github.ref == 'refs/heads/main' && github.event_name == 'push'
          environment: production
          # deploy ...
    ` },
    { kind: 'mcq',
      q: 'In the graph above, `test` fails on a push to main. What happens to `build` and `deploy`?',
      options: [
        'Both run anyway',
        'Both are skipped: `build` needs `test`, and `deploy` needs `build`',
        '`build` runs, `deploy` is skipped',
        'The whole workflow restarts',
      ],
      answer: 1,
      explain:
        'A job only runs when everything it `needs` succeeded (unless it uses `if: always()`). Skips cascade down the graph, which is exactly what you want: no image and no deploy from a broken commit.' },
    { kind: 'text', md: md`
      ## Required checks and branch protection
      CI only protects main if merging *depends* on it. In the repo's **Settings > Rules > Rulesets**
      (or the older *Branch protection rules*) target \`main\` and turn on:
      - **Require a pull request before merging** (no direct pushes, optional required approvals),
      - **Require status checks to pass** and select your CI jobs (e.g. \`test\`, \`lint\`),
      - **Block force pushes**.
    ` },
    { kind: 'mcq',
      q: 'A teammate opens a PR while CI is red. With "Require status checks to pass" enabled for `test`, what happens?',
      options: [
        'GitHub fixes the failing tests automatically',
        'The merge button is blocked until a new commit makes the `test` check pass',
        'The PR is deleted',
        'The PR can be merged, but with a warning',
      ],
      answer: 1,
      explain:
        'Required checks turn "please run the tests" into a rule. (Admins can be allowed to bypass, but that should be a rare, deliberate exception.)' },
    { kind: 'text', md: md`
      ## Secrets and deployment
      Store credentials in **Settings > Secrets and variables > Actions** and read them as
      \`\${{ secrets.NAME }}\`. They are masked in logs and are **not** given to workflows triggered by
      pull requests from forks. Grant the built-in \`GITHUB_TOKEN\` only the \`permissions\` a job needs,
      and use an \`environment\` (optionally with required reviewers) for production.
    ` },
    { kind: 'code', lang: 'yaml', code: md`
      build:
        needs: [lint, test]
        runs-on: ubuntu-latest
        permissions:
          contents: read
          packages: write
        steps:
          - uses: actions/checkout@v5
          - uses: docker/login-action@v3
            if: github.ref == 'refs/heads/main'
            with:
              registry: ghcr.io
              username: \${{ github.actor }}
              password: \${{ secrets.GITHUB_TOKEN }}
          - uses: docker/build-push-action@v6
            with:
              context: .
              push: \${{ github.ref == 'refs/heads/main' }}
              # image names must be lowercase
              tags: ghcr.io/\${{ github.repository }}:\${{ github.sha }}

      deploy:
        needs: build
        if: github.ref == 'refs/heads/main' && github.event_name == 'push'
        runs-on: ubuntu-latest
        environment: production
        steps:
          - name: Trigger Render deploy
            run: curl -fsS -X POST "$DEPLOY_HOOK"
            env:
              DEPLOY_HOOK: \${{ secrets.RENDER_DEPLOY_HOOK }}
    ` },
    { kind: 'mcq',
      q: 'Why does `deploy` check `github.event_name == \'push\'` and the main ref, instead of also running on pull requests?',
      options: [
        'Pull requests cannot run Docker',
        'PR code is unreviewed and unmerged; deploying it (with production secrets) would ship code that has not passed review, and could leak secrets to whoever wrote the PR',
        'It saves disk space',
        'GitHub forbids deploying from PRs',
      ],
      answer: 1,
      explain:
        'Production should only receive what was reviewed and merged. PR workflows build and test; the push to main (after merge) is the one that ships. Each image is tagged with the commit SHA, so you always know exactly what is running.' },
    { kind: 'fill',
      q: 'Type the folder (relative to the repo root) where GitHub looks for workflow files:',
      accept: ['.github/workflows', '.github/workflows/', './.github/workflows', './.github/workflows/'],
      placeholder: '.github/...',
      explain:
        'Every `.yml`/`.yaml` file in `.github/workflows/` on the branch is a workflow. Put one there, push, and the Actions tab shows it running.' },
    { kind: 'exercise', id: 'p6-ci-cd-ex', lang: 'python',
      prompt: md`
        CI systems turn \`needs\` into an execution order. Write \`job_order(needs)\` where \`needs\` maps
        each job to the list of jobs it needs, e.g. \`{"lint": [], "test": [], "build": ["lint", "test"]}\`.

        - Return a list of all jobs where every job comes **after** all of its needs.
        - Whenever several jobs are ready, take the **alphabetically first** one (so the result is deterministic).
        - A job needing a job that does not exist: raise \`ValueError\` naming the missing job.
        - A cycle (including a job needing itself): raise \`ValueError\` whose message contains \`cycle\`.
        - Do not modify the input.
      `,
      starter: md`
        def job_order(needs):
            return sorted(needs)
      `,
      solution: md`
        import heapq


        def job_order(needs):
            for job, deps in needs.items():
                for d in deps:
                    if d not in needs:
                        raise ValueError(f"{job!r} needs unknown job {d!r}")
            waiting = {job: set(deps) for job, deps in needs.items()}
            dependents = {job: [] for job in needs}
            for job, deps in waiting.items():
                for d in deps:
                    dependents[d].append(job)
            ready = [job for job, deps in waiting.items() if not deps]
            heapq.heapify(ready)
            order = []
            while ready:
                job = heapq.heappop(ready)     # alphabetically first
                order.append(job)
                for nxt in dependents[job]:
                    waiting[nxt].discard(job)
                    if not waiting[nxt]:
                        heapq.heappush(ready, nxt)
            if len(order) < len(needs):
                stuck = sorted(set(needs) - set(order))
                raise ValueError(f"cycle detected among: {', '.join(stuck)}")
            return order
      `,
      tests: [
        { name: 'a simple chain', code: md`
          r = job_order({"deploy": ["build"], "build": ["test"], "test": []})
          assert r == ["test", "build", "deploy"], r
        ` },
        { name: 'fan-in pipeline', code: md`
          needs = {"lint": [], "test": [], "typecheck": [],
                   "build": ["lint", "test", "typecheck"], "deploy": ["build"]}
          r = job_order(needs)
          assert r == ["lint", "test", "typecheck", "build", "deploy"], r
        ` },
        { name: 'ties use only jobs that are ready', code: md`
          r = job_order({"b": [], "a": ["c"], "c": []})
          assert r == ["b", "c", "a"], f"'a' is not ready until 'c' ran: {r}"
        ` },
        { name: 'empty pipeline', code: 'assert job_order({}) == []' },
        { name: 'unknown dependency', code: md`
          try:
              job_order({"build": ["tset"]})
          except ValueError as e:
              assert "tset" in str(e), str(e)
          else:
              raise AssertionError("should raise ValueError")
        ` },
        { name: 'cycles are detected', code: md`
          for needs in [{"a": ["b"], "b": ["a"]}, {"a": ["a"]},
                        {"x": [], "a": ["c"], "b": ["a"], "c": ["b"]}]:
              try:
                  job_order(needs)
              except ValueError as e:
                  assert "cycle" in str(e), str(e)
              else:
                  raise AssertionError(f"{needs} has a cycle")
        ` },
        { name: 'input is not modified', code: md`
          needs = {"build": ["test"], "test": []}
          job_order(needs)
          assert needs == {"build": ["test"], "test": []}, needs
        ` },
      ],
      hints: [
        'Kahn\'s algorithm: count what each job is still waiting for, start with jobs waiting for nothing, and each time you finish a job, release the jobs that were waiting for it.',
        'Keep the ready jobs in a heap (heapq) or re-sort a list each round, so you always take the alphabetically smallest ready job.',
        'If the loop ends before every job was scheduled, the leftovers are stuck waiting on each other: that is a cycle. Copy the deps into sets so the input dict is untouched.',
      ] },
  ],
  cards: [
    { front: 'CI vs continuous delivery vs continuous deployment?', back: 'CI: every change is built and tested automatically. Delivery: main is always releasable. Deployment: every green commit on main ships automatically.' },
    { front: 'Workflow, job, step, runner?', back: 'Workflow: YAML in .github/workflows. Jobs: run in parallel on fresh runners unless `needs`. Steps: `run:` commands or `uses:` actions.' },
    { front: 'Why quote `python-version: "3.10"`?', back: 'Unquoted, YAML parses 3.10 as the float 3.1.' },
    { front: 'What does `needs` do when a needed job fails?', back: 'The dependent job is skipped (and so are its dependents), unless it uses `if: always()`.' },
    { front: 'How do you make CI mandatory before merging?', back: 'Branch protection / ruleset on main: require a PR and require the CI status checks to pass.' },
    { front: 'Secrets in GitHub Actions?', back: 'Repo/environment secrets via `${{ secrets.NAME }}`, masked in logs, not exposed to fork PRs. Least-privilege `permissions`; prefer OIDC over long-lived cloud keys.' },
  ],
  test: {
    questions: [
      { kind: 'mcq',
        q: 'A workflow uses `python-version: [3.9, 3.10, 3.11]` and the 3.10 job fails with "Version 3.1 was not found". Fix?',
        options: [
          'Python 3.10 is not supported on GitHub',
          'Quote the versions: `["3.9", "3.10", "3.11"]`, because YAML parsed 3.10 as the number 3.1',
          'Use `python-version: latest`',
          'Add `cache: pip`',
        ],
        answer: 1,
        explain:
          'YAML turns unquoted 3.10 into a float, which loses the trailing zero. Quoting makes it a string. 3.9 and 3.11 only work by luck.' },
      { kind: 'mcq',
        q: 'A matrix of 6 jobs: the macOS 3.12 job fails after 1 minute and the other 5 jobs show "cancelled". Why, and how do you see every result?',
        options: [
          'macOS runners crash other runners',
          '`strategy.fail-fast` defaults to true and cancels the rest of the matrix on the first failure; set `fail-fast: false`',
          'GitHub only allows one failing job',
          'Add `needs` between the matrix jobs',
        ],
        answer: 1,
        explain:
          'fail-fast saves minutes when one failure is enough to know. When you want to know *which* combinations break (only macOS? only 3.13?), turn it off.' },
      { kind: 'mcq',
        q: 'A first-time contributor opens a PR from a fork. Your test job reads `${{ secrets.TEST_API_KEY }}` and fails because the value is empty. Why?',
        options: [
          'The secret expired',
          'Secrets are not passed to workflows triggered by PRs from forks; otherwise anyone could open a PR that prints or exfiltrates them',
          'Secrets only work on Linux runners',
          'The contributor must add the secret to their fork',
        ],
        answer: 1,
        explain:
          'Fork PRs run untrusted code. Design CI so the default test suite needs no secrets (fakes, local containers); run secret-requiring jobs only on trusted events such as pushes to main.' },
      { kind: 'mcq',
        q: 'Which key gives the best pip cache: reused when nothing changed, refreshed when dependencies change?',
        options: [
          'A fixed string like `pip-cache`',
          'The commit SHA',
          'OS + Python version + a hash of the lock file',
          'The current date',
        ],
        answer: 2,
        explain:
          'A fixed key never refreshes (stale packages forever); a SHA or date key never hits. Hash the file that defines the dependencies, plus anything that changes the binaries (OS, Python version). `setup-python`\'s `cache: pip` does exactly that.' },
      { kind: 'mcq',
        q: 'You renamed the CI job from `test` to `tests`. Now every PR shows "Expected - Waiting for status to be reported" and cannot be merged. Why?',
        options: [
          'GitHub Actions is down',
          'Branch protection still requires a check named `test`, which no longer runs; update the required check to `tests`',
          'Renaming jobs is not allowed',
          'The PR needs another approval',
        ],
        answer: 1,
        explain:
          'Required checks are matched by name. A renamed job leaves the old required name pending forever. Update the ruleset whenever you rename jobs.' },
      { kind: 'fill',
        q: 'Type the `if:` expression (without `${{ }}`) that makes a job run only for the `main` branch:',
        accept: [
          "github.ref == 'refs/heads/main'",
          "'refs/heads/main' == github.ref",
          "github.ref_name == 'main'",
          "${{ github.ref == 'refs/heads/main' }}",
        ],
        placeholder: 'github.ref == ...',
        explain:
          '`github.ref` is the full ref, `refs/heads/main` for the main branch (`github.ref_name` is just `main`). String literals in Actions expressions use single quotes - double quotes are a syntax error.' },
      { kind: 'predict', lang: 'python',
        code: md`
          from graphlib import TopologicalSorter, CycleError

          ts = TopologicalSorter({"deploy": {"build"},
                                  "build": {"test"}})
          print(list(ts.static_order()))
          try:
              graph = {"a": {"b"}, "b": {"a"}}
              list(TopologicalSorter(graph).static_order())
          except CycleError:
              print("cycle")
        `,
        options: [
          "['deploy', 'build', 'test']\ncycle",
          "['test', 'build', 'deploy']\ncycle",
          "['test', 'build', 'deploy']\n['a', 'b']",
          "['build', 'test', 'deploy']\ncycle",
        ],
        answer: 1,
        explain:
          'The stdlib `graphlib` maps each node to its *predecessors*, like `needs`, and yields dependencies first. A cycle has no valid order, so it raises CycleError - the same check CI systems run before starting a pipeline.' },
      { kind: 'mcq',
        q: 'Your deploy job authenticates to Google Cloud with a service-account JSON key stored as a GitHub secret. What do security-minded teams prefer?',
        options: [
          'Commit the key to the repo so it is versioned',
          'OpenID Connect (OIDC): the workflow exchanges a short-lived GitHub token for short-lived cloud credentials, so no long-lived key exists to leak',
          'Print the key in the logs to debug it',
          'Share one key across all repositories',
        ],
        answer: 1,
        explain:
          'Long-lived keys leak (logs, forks, laptops) and stay valid until someone notices. With OIDC (Workload Identity Federation on Google Cloud), the cloud trusts GitHub\'s signed token for a specific repo and branch, and credentials expire within the hour.' },
    ],
    exercise: { kind: 'exercise', id: 'p6-ci-cd-test', lang: 'python',
      prompt: md`
        Simulate a pipeline run. Write \`plan_pipeline(needs, run_job, always=())\`.

        - \`needs\` maps job -> list of needed jobs. Unknown jobs or cycles raise \`ValueError\`.
        - **Waves**: a job's wave is 0 if it needs nothing, else 1 + the highest wave among its needs.
          Return waves as lists of job names, sorted alphabetically within each wave.
        - Process waves in order, jobs alphabetically within a wave. A job **runs** if every job it needs
          has status \`"success"\`, or if it is in \`always\` (like \`if: always()\`). Running means calling
          \`run_job(name)\`, which returns \`"success"\` or \`"failure"\`. Jobs that do not run get \`"skipped"\`
          and \`run_job\` is **never** called for them.
        - Return \`{"waves": [...], "status": {job: status}, "result": r}\` where \`r\` is \`"failure"\` if any
          job failed, else \`"success"\`.
      `,
      starter: md`
        def plan_pipeline(needs, run_job, always=()):
            status = {job: run_job(job) for job in sorted(needs)}
            return {"waves": [sorted(needs)], "status": status, "result": "success"}
      `,
      solution: md`
        import heapq


        def topo_order(needs):
            for job, deps in needs.items():
                for d in deps:
                    if d not in needs:
                        raise ValueError(f"{job!r} needs unknown job {d!r}")
            waiting = {job: set(deps) for job, deps in needs.items()}
            dependents = {job: [] for job in needs}
            for job, deps in waiting.items():
                for d in deps:
                    dependents[d].append(job)
            ready = [job for job, deps in waiting.items() if not deps]
            heapq.heapify(ready)
            order = []
            while ready:
                job = heapq.heappop(ready)
                order.append(job)
                for nxt in dependents[job]:
                    waiting[nxt].discard(job)
                    if not waiting[nxt]:
                        heapq.heappush(ready, nxt)
            if len(order) < len(needs):
                stuck = sorted(set(needs) - set(order))
                raise ValueError(f"cycle detected among: {', '.join(stuck)}")
            return order


        def plan_pipeline(needs, run_job, always=()):
            wave_of = {}
            for job in topo_order(needs):
                wave_of[job] = max((wave_of[d] + 1 for d in needs[job]), default=0)
            count = max(wave_of.values(), default=-1) + 1
            waves = [[] for _ in range(count)]
            for job in sorted(wave_of):
                waves[wave_of[job]].append(job)

            status = {}
            for wave in waves:
                for job in wave:
                    deps_ok = all(status[d] == "success" for d in needs[job])
                    if deps_ok or job in always:
                        status[job] = run_job(job)
                    else:
                        status[job] = "skipped"
            failed = "failure" in status.values()
            return {"waves": waves, "status": status,
                    "result": "failure" if failed else "success"}
      `,
      tests: [
        { name: 'all green', code: md`
          NEEDS = {"lint": [], "test": [], "build": ["lint", "test"],
                   "deploy": ["build"], "notify": ["deploy"]}
          calls = []
          def ok(job):
              calls.append(job)
              return "success"
          r = plan_pipeline(NEEDS, ok)
          assert r["waves"] == [["lint", "test"], ["build"], ["deploy"], ["notify"]], r["waves"]
          assert calls == ["lint", "test", "build", "deploy", "notify"], calls
          assert set(r["status"].values()) == {"success"} and r["result"] == "success", r
        ` },
        { name: 'a failure skips everything downstream', code: md`
          calls = []
          def tests_fail(job):
              calls.append(job)
              return "failure" if job == "test" else "success"
          r = plan_pipeline(NEEDS, tests_fail)
          assert r["status"] == {"lint": "success", "test": "failure", "build": "skipped",
                                 "deploy": "skipped", "notify": "skipped"}, r["status"]
          assert calls == ["lint", "test"], f"skipped jobs must not run: {calls}"
          assert r["result"] == "failure"
        ` },
        { name: 'always() jobs still run', code: md`
          calls = []
          def tests_fail2(job):
              calls.append(job)
              return "failure" if job == "test" else "success"
          r = plan_pipeline(NEEDS, tests_fail2, always={"notify"})
          assert r["status"]["deploy"] == "skipped", r["status"]
          assert r["status"]["notify"] == "success", r["status"]
          assert calls == ["lint", "test", "notify"], calls
        ` },
        { name: 'wave = 1 + deepest need', code: md`
          needs = {"a": [], "b": ["a"], "c": ["a", "b"], "d": []}
          r = plan_pipeline(needs, lambda j: "success")
          assert r["waves"] == [["a", "d"], ["b"], ["c"]], r["waves"]
        ` },
        { name: 'empty pipeline', code: md`
          r = plan_pipeline({}, lambda j: "success")
          assert r == {"waves": [], "status": {}, "result": "success"}, r
        ` },
        { name: 'cycles and unknown jobs raise before anything runs', code: md`
          for needs in [{"a": ["b"], "b": ["a"]}, {"build": ["tset"], "test": []}]:
              calls = []
              try:
                  plan_pipeline(needs, lambda j: calls.append(j) or "success")
              except ValueError:
                  assert calls == [], "validate before running jobs"
              else:
                  raise AssertionError(f"{needs} should raise ValueError")
        ` },
      ],
      hints: [
        'First get a valid topological order (reuse your lesson solution) - it validates the graph before anything runs, and lets you compute each wave after all its needs have one.',
        'wave[job] = max(wave[d] + 1 for d in needs[job]), default 0. Build the wave lists by iterating over sorted job names.',
        'Then walk the waves keeping a status dict: run the job only if all needs have "success" or the job is in `always`; otherwise record "skipped" without calling run_job.',
      ] },
  },
};

export default lesson;

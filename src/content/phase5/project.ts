import { md } from '../md';
import type { ProjectBrief } from '../types';

const project: ProjectBrief = {
  id: 'p5-project',
  title: 'Route Planner',
  tagline: 'A tested Python CLI that finds fewest-stop and fastest routes through a transit network - BFS, Dijkstra and real benchmarks.',
  description: md`
    Build \`routeplanner\`, a command-line journey planner for a metro or road network. It loads stations
    and weighted connections from a JSON file, then answers the questions a real routing service answers:
    the route with the **fewest stops** (BFS), the **fastest** route (Dijkstra with a heap), routes that
    avoid **closed stations or lines**, and **every station reachable within N minutes**.

    \`\`\`bash
    $ python -m routeplanner data/metro.json stops CEN AIR
    CEN -> MKT -> AIR   2 stops, 19 min
    $ python -m routeplanner data/metro.json fastest CEN AIR
    CEN -> PRK -> UNI -> AIR   3 stops, 14 min
    $ python -m routeplanner data/metro.json fastest CEN AIR --closed-station UNI
    CEN -> MKT -> AIR   2 stops, 19 min
    $ python -m routeplanner data/metro.json reachable CEN --within 10
    CEN 0 | PRK 3 | MKT 4 | UNI 8
    \`\`\`

    The data format (connections are two-way unless \`"oneway": true\`):

    \`\`\`json
    {
      "stations": [
        {"id": "CEN", "name": "Central", "x": 0, "y": 0},
        {"id": "MKT", "name": "Market", "x": 3, "y": 1}
      ],
      "connections": [
        {"from": "CEN", "to": "MKT", "minutes": 4, "line": "Red"},
        {"from": "MKT", "to": "AIR", "minutes": 15, "line": "Red",
         "oneway": true}
      ]
    }
    \`\`\`

    This is the phase's algorithms made real: graph modelling, BFS and Dijkstra with path
    reconstruction, careful edge cases, a serious test suite, and a benchmark that shows the Big-O
    you've been reasoning about. It's also a strong interview story: "I built a route planner, here's
    how it scales and how I tested it."

    > Suggested layout: \`routeplanner/network.py\` (loading, validation, the graph),
    > \`routeplanner/search.py\` (BFS, Dijkstra, reachability), \`routeplanner/cli.py\`,
    > \`routeplanner/__main__.py\`, \`tests/\`, \`bench/benchmark.py\`, \`data/metro.json\`.
  `,
  stack: ['Python 3.11+', 'argparse', 'json + dataclasses', 'collections.deque', 'heapq', 'pytest', 'time.perf_counter', 'Git + GitHub', 'matplotlib (stretch)'],
  skills: [
    'Modelling a real-world network as a weighted, possibly directed graph (adjacency lists)',
    'BFS for fewest-edge paths and Dijkstra for weighted shortest paths, with path reconstruction',
    'Handling constraints (closed stations and lines) without mutating shared data',
    'Validating input files and reporting errors a user can act on',
    'Designing tests with small hand-made graphs, edge cases and a brute-force cross-check',
    'Benchmarking with generated data and explaining results with Big-O',
    'Writing a technical README that explains algorithms and trade-offs',
  ],
  milestones: [
    { id: 'p5-m1', title: 'Set up the repo and a sample network', detail: md`
      - Create a GitHub repo \`route-planner\`, a virtual environment, a \`.gitignore\` (venv, \`__pycache__\`,
        benchmark output) and \`requirements-dev.txt\` with \`pytest\`.
      - Create the package skeleton from the suggested layout, plus a stub \`README.md\`.
      - Hand-write \`data/metro.json\`: 8-12 stations on 2-3 lines, with at least one interchange station,
        one loop (so there are two different routes between some pair), one one-way connection, and one
        pair where **fewest stops and fastest disagree** (that's your best demo).
      - Sketch the network on paper and write down the answers you expect for 3-4 journeys - these become
        your first tests.
      - Commit: "Set up project skeleton and sample network".
    ` },
    { id: 'p5-m2', title: 'Load and validate the network', detail: md`
      In \`network.py\`, define frozen dataclasses \`Station(id, name, x, y)\` and
      \`Connection(src, dst, minutes, line)\`, and a \`Network\` class built by \`load_network(path)\`.

      - Store an **adjacency list**: \`dict[str, list[Connection]]\`. A two-way connection adds an entry in
        both directions; a one-way connection adds one. Every station gets a key, even with no connections.
      - Validate and raise a custom \`NetworkError\` with a precise message for: missing or malformed JSON,
        duplicate station ids, a connection that names an unknown station, and minutes that aren't a
        positive number. Example: \`connection 7: unknown station "MKX" (did you mean "MKT"?)\` -
        \`difflib.get_close_matches\` makes the hint a one-liner.
      - Add \`stations()\`, \`neighbours(station_id)\` and \`lines()\` helpers so the search code never touches
        the raw dicts.
      - Tests: a valid file round-trips; each validation error raises \`NetworkError\` (use pytest's
        \`tmp_path\` to write small JSON files).
    ` },
    { id: 'p5-m3', title: 'Fewest stops with BFS', detail: md`
      In \`search.py\`, write \`fewest_stops(network, start, goal) -> Route | None\`, where \`Route\` holds the
      list of station ids, the number of stops and the total minutes along that path.

      - BFS with \`collections.deque\`; mark stations visited when you **enqueue** them; record \`prev\` to
        rebuild the path.
      - Make results **deterministic**: visit neighbours in a fixed order (e.g. sorted by station id), so
        ties always resolve the same way and tests don't flicker.
      - Edge cases: \`start == goal\` (a 0-stop route), unknown station ids (raise a clear error),
        unreachable goal (return \`None\`), one-way connections.
      - Complexity target: O(V + E). Write it in the docstring.
    ` },
    { id: 'p5-m4', title: 'Fastest route with Dijkstra', detail: md`
      Write \`fastest(network, start, goal) -> Route | None\` using \`heapq\`.

      - Heap entries \`(minutes_so_far, station_id)\`; skip **stale** entries whose distance is worse than
        the best known; stop as soon as you pop the goal.
      - Record \`prev\` when you improve a distance, and rebuild the path.
      - Test the trap from the lessons: a route with more stops that is faster than the fewest-stops route.
      - Cross-check: on a network where every connection takes the same time, \`fastest\` and
        \`fewest_stops\` must give the same number of stops.
      - Add a **property test**: generate 50 small random networks (seeded \`random.Random\`) and compare
        \`fastest\` with a brute-force search over all simple paths. This catches subtle bugs that
        hand-written cases miss.
      - Complexity target: O((V + E) log V).
    ` },
    { id: 'p5-m5', title: 'Closures and "reachable within N minutes"', detail: md`
      - Add optional \`closed_stations\` and \`closed_lines\` parameters (sets) to both searches. Skip closed
        stations and connections on closed lines **while iterating neighbours** - never mutate or copy the
        loaded network, so one \`Network\` can answer many queries.
      - Decide and document what happens when the start or goal itself is closed (a clear error is
        friendlier than "no route").
      - Write \`reachable_within(network, start, max_minutes, ...)\` returning \`{station: minutes}\` for every
        station whose fastest time is <= the limit. It's Dijkstra that simply stops expanding once the
        popped distance exceeds the limit - say why that cutoff is safe in a comment.
      - Tests: a closure that forces a detour, a closure that makes the goal unreachable, closing a whole
        line, and the exact boundary (a station at exactly N minutes is included).
    ` },
    { id: 'p5-m6', title: 'CLI and a 20+ test suite', detail: md`
      In \`cli.py\`, build an \`argparse\` parser with subcommands \`stops\`, \`fastest\` and \`reachable\`.

      - \`--closed-station ID\` and \`--closed-line NAME\` can be repeated (\`action="append"\`).
      - Output one readable line per route (\`CEN -> MKT -> AIR   2 stops, 19 min\`); \`reachable\` sorts by
        minutes, then by id.
      - Catch \`NetworkError\` and "no route" cases **in the CLI layer only**: print a helpful message to
        stderr and exit with status 1. \`main(argv)\` takes a list so tests can call it directly.
      - Reach **at least 20 tests** across loading, BFS, Dijkstra, closures, reachability and the CLI
        (capture output with pytest's \`capsys\`). Use small hand-made graphs in fixtures - a triangle, a
        line, a diamond with a fast long way round, a disconnected pair - with expected answers you
        worked out by hand.
    ` },
    { id: 'p5-m7', title: 'Benchmark and README', detail: md`
      - Write \`bench/benchmark.py\` that generates a seeded large network - e.g. a 250 x 250 grid of
        stations (62,500 nodes) with random travel times plus some random long-distance "express" links -
        and times 100 random queries for \`fewest_stops\` and \`fastest\` with \`time.perf_counter\`.
        Report the median and the worst query.
      - For contrast, implement the naive O(V²) Dijkstra (scan for the closest unvisited station instead of
        using a heap) and time both on 1,000 / 5,000 / 20,000 stations. Show how the gap grows.
      - README: what it does, setup, usage for every command, the JSON format, **how each algorithm works
        and its Big-O**, why BFS is enough for stops but not for minutes, the benchmark table, and known
        limitations (no timetables, no transfer penalties).
      - Clean up: type hints, docstrings, formatter (\`ruff format\` or \`black\`), no dead code. Push and
        check the README renders well on GitHub.
    ` },
  ],
  acceptance: [
    '`python -m routeplanner FILE stops|fastest|reachable ...` work as documented, and `--help` describes every subcommand and option.',
    'The loader builds an adjacency-list graph, honours one-way connections, and rejects invalid files (bad JSON, duplicate ids, unknown stations, non-positive minutes) with a specific message and a non-zero exit - no raw tracebacks for user mistakes.',
    '`stops` uses BFS with a deque and returns a route with the minimum number of connections in O(V + E); results are deterministic.',
    '`fastest` uses Dijkstra with `heapq`, skips stale heap entries, reconstructs the path and total minutes, and matches a brute-force search on at least 50 random small networks.',
    'Closed stations and lines are respected without mutating the loaded network; a closed or unknown start/goal and an unreachable goal each produce a clear message.',
    '`reachable --within N` lists exactly the stations whose fastest time is <= N (boundary included), sorted by time then id, and stops expanding beyond N.',
    'A pytest suite of at least 20 tests on small hand-made graphs covers happy paths, start == goal, unreachable goals, one-way links, ties, cycles, closures and invalid input, and passes with `pytest` from a fresh clone.',
    'A benchmark script generates a seeded network of at least 50,000 stations, times both searches, compares heap vs naive O(V²) Dijkstra, and its results appear in the README.',
    'The README explains setup, usage, the data format, each algorithm with its time and space complexity, and the benchmark results.',
    'Code is split into network / search / CLI modules with type hints and docstrings, formatted consistently, and pushed with a history of small, descriptive commits.',
  ],
  stretch: [
    'A* search using straight-line distance between station coordinates as the heuristic (scaled by the fastest possible speed so it never overestimates). Show in the benchmark how many fewer stations it expands than Dijkstra, and test that it returns the same travel times.',
    'A `--plot route.png` option that draws the network with matplotlib (stations at their x/y, one colour per line) and highlights the chosen route.',
    'Transfer penalties: add N minutes whenever a route changes line. Hint: make the search state `(station, line)` instead of just `station`.',
    '`isolated` command: list stations that become unreachable from a given hub when a station or line is closed - a nice use of BFS or union-find.',
    'Run the tests on every push with a GitHub Actions workflow, and add a coverage badge to the README.',
  ],
};

export default project;

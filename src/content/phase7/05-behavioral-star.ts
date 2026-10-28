import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p7-behavioral',
  title: 'Behavioral interviews and STAR',
  minutes: 15,
  summary:
    'Learn what behavioral rounds assess, answer with STAR, build a reusable story bank with numbers, and nail "tell me about yourself", "why us" and your own questions.',
  blocks: [
    { kind: 'text', md: md`
      ## What behavioral rounds assess
      "Tell me about a time you..." questions assume that **past behaviour predicts future behaviour**.
      The interviewer wants evidence that you work well with people, own problems, learn fast,
      handle failure and conflict, and communicate clearly.

      Don't treat this round as a warm-up. At many companies a weak behavioral can sink strong
      coding rounds - and for junior hires, signs of **coachability and learning speed** carry a lot
      of weight.
    ` },
    { kind: 'mcq', q: '"Tell me about a time you disagreed with a teammate." What is the interviewer mainly assessing?',
      options: [
        'Whether you are usually right',
        'How you handle conflict: listening, using evidence, staying respectful, and reaching a decision',
        'Whether you have ever had a conflict',
        'Your technical knowledge',
      ],
      answer: 1,
      explain:
        'Disagreement is normal on every team. They want to see the *process*: you listened, argued with data, disagreed respectfully, and committed to the outcome. "I was right and they were wrong" stories score badly even when true.' },
    { kind: 'text', md: md`
      ## The STAR method
      - **Situation** - the context, in 1-2 sentences.
      - **Task** - your responsibility or goal.
      - **Action** - what **you** did, step by step. This is the core: about 60% of the answer.
      - **Result** - the outcome, with a **number** if possible, plus what you learned.

      Aim for **2 minutes** spoken - roughly 250-300 words. The interviewer will ask follow-ups if
      they want more; let them.
    ` },
    { kind: 'mcq', q: 'Which part of a STAR answer should take the most time?',
      options: ['Situation', 'Task', 'Action', 'Result'],
      answer: 2,
      explain:
        'Action is where your skills show: decisions, trade-offs, how you worked with people. Candidates often spend half their time on the Situation, then rush the part that gets scored.' },
    { kind: 'text', md: md`
      ### Weak vs strong
      **Weak:** "We had slow tests, so we fixed them and it was a lot better."

      **Strong:**
      - **S:** On my 3-person capstone team, CI took 14 minutes, so people skipped it and broke main twice in one week.
      - **T:** I volunteered to get CI under 5 minutes without dropping tests.
      - **A:** I profiled the run and found 80% of the time was database setup. I switched to one test
        database per run with each test rolled back, cached dependencies, and split the suite into two
        parallel jobs. Then I wrote a short guide so teammates followed the pattern.
      - **R:** CI dropped to 3.5 minutes and main stayed green for the rest of the project. I learned to
        measure before optimising.
    ` },
    { kind: 'mcq', q: 'What is the BIGGEST problem with the weak answer above?',
      options: [
        'It is too short to be polite',
        '"We" hides what YOU did, and there is no concrete action or measurable result',
        'It mentions tests, which is too technical',
        'It should start with the result',
      ],
      answer: 1,
      explain:
        'The interviewer is hiring you, not your team. Say "I" for your actions (and credit others honestly). "A lot better" is unverifiable; "14 minutes to 3.5" is evidence.' },
    { kind: 'text', md: md`
      ## Build a story bank
      Prepare **6-8 real stories** before interviews, then map each to the competencies it shows.
      One good story often covers two or three.

      | Competency | Example prompt |
      |---|---|
      | Conflict | "...disagreed with a teammate" |
      | Failure | "...made a mistake" / "...failed" |
      | Leadership | "...took initiative" / "...led something" |
      | Tight deadline | "...had too little time" |
      | Learning fast | "...had to learn something new quickly" |
      | Feedback | "...received tough feedback" |

      Career changer? Use CodePath projects, previous jobs, volunteering and study. The setting
      matters less than **ownership** and **reflection**.
    ` },
    { kind: 'text', md: md`
      ## Use numbers
      Numbers make results believable and memorable: time saved, errors reduced, users served, money,
      scale. "Cut report time from 2 hours to 10 minutes", "used by 40 classmates", "3 releases in 6 weeks".

      No exact number? Use a careful estimate ("roughly 30%") or scale and frequency ("every week for
      a team of 12"). Never invent figures - follow-up questions find them out.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        story = {
            "situation": "Our CI took 14 minutes.",
            "action": "I cached deps and split the tests.",
            "result": "Builds got much faster.",
        }
        for part in ["situation", "task", "action", "result"]:
            text = story.get(part, "")
            has_number = any(ch.isdigit() for ch in text)
            print(part, bool(text), has_number)
      `,
      options: [
        'situation True True\ntask False False\naction True False\nresult True False',
        'situation True True\naction True False\nresult True False',
        'situation True True\ntask False False\naction True False\nresult True True',
        'situation True False\ntask False False\naction True False\nresult True False',
      ],
      answer: 0,
      explain:
        '`story.get("task", "")` returns "" for the missing key, and `bool("")` is False - so the loop still prints a line for task. Only the situation contains a digit. The result has no number: a typical weak spot, and exactly what this lesson\'s exercise flags.' },
    { kind: 'text', md: md`
      ## "Tell me about yourself"
      Not your life story - a **60-90 second pitch**: present, past, future.

      > "I'm a Python backend developer. Recently I built and deployed a job-application tracker with
      > FastAPI and Postgres - auth, tests in CI, live on the web. Before that I spent four years in
      > logistics, where automating our weekly reports with Python pulled me into engineering. Now I
      > want a backend role on a team that cares about testing, which is why this role caught my eye."

      **"Why this company?"** Be specific: their product, a talk or engineering blog post, the
      tech stack, the problem space - and connect it to your skills. "Great culture" and perks are not answers.
    ` },
    { kind: 'mcq', q: 'Which is the strongest answer to "Why do you want to work here?"',
      options: [
        '"You are a well-known company with great benefits."',
        '"I need a job and you were hiring."',
        '"Your engineering blog post on moving billing to event-driven workers matched what I did on a smaller scale in my capstone with a job queue - I\'d love to work on that kind of system."',
        '"I\'ve always wanted to work in tech."',
      ],
      answer: 2,
      explain:
        'A specific detail proves you did research, and linking it to your own experience shows fit. Benefits and "always wanted tech" could be said to any company - so they say nothing about this one.' },
    { kind: 'text', md: md`
      ## Questions to ask them
      You will get "Any questions for me?" Always have 3-4 ready:
      - "What does success look like in this role after 90 days?"
      - "How does code get from a laptop to production here?"
      - "How do newer engineers get feedback and mentoring?"
      - "What's a recent technical challenge the team worked through?"

      Skip anything on the careers page, and save salary for the recruiter.

      > Failure questions: choose a real mistake with real stakes, own it without blaming anyone,
      > and spend most of the answer on what you changed afterwards.
    ` },
    { kind: 'fill', q: 'STAR stands for Situation, Task, Action and ...?',
      accept: ['Result', 'result', 'Results', 'results'],
      explain:
        'The Result closes the story: what happened (with numbers when you can) and what you learned. A story without a result sounds unfinished - and interviewers will ask "so what happened?"' },
    { kind: 'exercise', id: 'p7-behavioral-ex', lang: 'python',
      prompt: md`
        Build a tiny **story bank reviewer**. A story is a dict with \`"title"\`, \`"tags"\` (a list of
        competencies) and up to four text parts: \`"situation"\`, \`"task"\`, \`"action"\`, \`"result"\`.

        1. \`review_story(story, max_words=300)\` returns a list of issues **in this order**:
           - \`"missing:<part>"\` for each STAR part that is absent or only whitespace (in S, T, A, R order)
           - \`"too_long"\` if the four parts together have more than \`max_words\` words (\`text.split()\`)
           - \`"no_number"\` if the result is present but contains no digit
        2. \`best_story(stories, tag)\` returns the **title** of the story tagged \`tag\` with the fewest
           issues (ties: the earlier story), or \`None\` if no story has that tag.

        Don't modify the stories.
      `,
      starter: md`
        PARTS = ["situation", "task", "action", "result"]

        def review_story(story, max_words=300):
            return []

        def best_story(stories, tag):
            return None
      `,
      solution: md`
        PARTS = ["situation", "task", "action", "result"]

        def review_story(story, max_words=300):
            issues = []
            for part in PARTS:
                if not story.get(part, "").strip():
                    issues.append(f"missing:{part}")
            words = sum(len(story.get(p, "").split()) for p in PARTS)
            if words > max_words:
                issues.append("too_long")
            result = story.get("result", "")
            if result.strip() and not any(c.isdigit() for c in result):
                issues.append("no_number")
            return issues

        def best_story(stories, tag):
            best_title, best_count = None, None
            for story in stories:
                if tag not in story.get("tags", []):
                    continue
                count = len(review_story(story))
                if best_count is None or count < best_count:
                    best_title, best_count = story["title"], count
            return best_title
      `,
      tests: [
        { name: 'a complete story with a number has no issues', code: md`
          s = {"title": "CI", "tags": ["initiative"],
               "situation": "CI took 14 minutes.", "task": "Get it under 5.",
               "action": "I cached deps and split the suite.",
               "result": "CI now takes 3.5 minutes."}
          assert review_story(s) == [], review_story(s)
        ` },
        { name: 'flags missing and blank parts in STAR order', code: md`
          s = {"title": "x", "situation": "Context.", "action": "   ",
               "result": "Saved 2 hours."}
          got = review_story(s)
          assert got == ["missing:task", "missing:action"], got
        ` },
        { name: 'flags a result without a number', code: md`
          s = {"title": "x", "situation": "S.", "task": "T.", "action": "A.",
               "result": "It went really well."}
          assert review_story(s) == ["no_number"], review_story(s)
        ` },
        { name: 'a missing result is not also flagged no_number', code: md`
          s = {"title": "x", "situation": "S.", "task": "T.", "action": "A."}
          assert review_story(s) == ["missing:result"], review_story(s)
        ` },
        { name: 'too_long counts words across all four parts', code: md`
          s = {"title": "x", "situation": "one two three", "task": "four five",
               "action": "six seven eight", "result": "nine 10 eleven"}
          assert review_story(s, max_words=11) == [], review_story(s, max_words=11)
          assert review_story(s, max_words=10) == ["too_long"]
          long = dict(s, action="word " * 300)
          assert review_story(long) == ["too_long"], "default limit is 300"
        ` },
        { name: 'all three kinds of issue come out in order', code: md`
          s = {"title": "x", "situation": "word " * 200,
               "action": "word " * 200, "result": "great outcome"}
          got = review_story(s)
          assert got == ["missing:task", "too_long", "no_number"], got
        ` },
        { name: 'best_story picks the tagged story with fewest issues', code: md`
          weak = {"title": "Weak", "tags": ["conflict"], "situation": "S.",
                  "action": "A.", "result": "Fine."}
          strong = {"title": "Strong", "tags": ["conflict", "failure"],
                    "situation": "S.", "task": "T.", "action": "A.",
                    "result": "Fixed 3 bugs."}
          other = {"title": "Other", "tags": ["deadline"], "situation": "S.",
                   "task": "T.", "action": "A.", "result": "Shipped in 2 days."}
          assert best_story([weak, other, strong], "conflict") == "Strong"
          assert best_story([weak, other, strong], "deadline") == "Other"
        ` },
        { name: 'ties go to the earlier story; unknown tag gives None', code: md`
          a = {"title": "A", "tags": ["learning"], "situation": "S.",
               "task": "T.", "action": "A.", "result": "Done."}
          b = {"title": "B", "tags": ["learning"], "situation": "S.",
               "task": "T.", "action": "A.", "result": "Done."}
          assert best_story([a, b], "learning") == "A"
          assert best_story([a, b], "leadership") is None
          assert best_story([], "learning") is None
        ` },
        { name: 'does not modify the stories', code: md`
          s = {"title": "x", "tags": ["conflict"], "result": "ok"}
          before = dict(s)
          review_story(s)
          best_story([s], "conflict")
          assert s == before, s
        ` },
      ],
      hints: [
        'Use `story.get(part, "")` so absent parts behave like empty strings, and `.strip()` so whitespace-only counts as missing.',
        'Build the list in the required order: loop over PARTS for "missing:..." first, then sum `len(text.split())` over the four parts for "too_long", then check the result with `any(c.isdigit() for c in result)` - but only if the result is present.',
        'In `best_story`, skip stories whose tags do not include `tag`; track the best title and its issue count, replacing it only when the new count is strictly smaller (that keeps the earlier story on ties).',
      ] },
  ],
  cards: [
    { front: 'What does STAR stand for, and which part is longest?', back: 'Situation, Task, Action, Result. Action is the core - about 60% of the answer.' },
    { front: 'How long should a STAR answer be?', back: 'About 2 minutes spoken (~250-300 words). Let follow-up questions pull out more detail.' },
    { front: 'What goes in a story bank?', back: '6-8 real stories, each tagged with the competencies it shows: conflict, failure, leadership, deadline, learning fast, feedback.' },
    { front: '"Tell me about yourself" structure?', back: 'Present -> past -> future in 60-90 seconds: what you do now, how you got here, why this role.' },
    { front: 'A strong "why this company?" answer has...', back: 'A specific detail you researched (product, blog post, stack) connected to your own experience. Not perks or "great culture".' },
    { front: 'Good questions to ask the interviewer?', back: 'What success looks like at 90 days, how code reaches production, how new engineers get feedback, a recent technical challenge.' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: '"What is your biggest weakness?" Which answer works best?',
        options: [
          '"I\'m a perfectionist and work too hard."',
          '"I don\'t really have any."',
          '"I used to stay quiet when stuck for too long. Now I timebox: after 45 minutes I write up what I tried and ask. On my last project that cut a blocked task from two days to an afternoon."',
          '"I\'m bad at coding."',
        ],
        answer: 2,
        explain:
          'A real but fixable weakness, a concrete habit you changed, and evidence it worked. Humblebrags ("perfectionist") sound rehearsed, "none" sounds unaware, and a weakness central to the job is self-sabotage.' },
      { kind: 'mcq', q: 'How should a conflict story end?',
        options: [
          '"...and in the end they admitted I was right."',
          'With the resolution, how the working relationship held up, and what you would do the same or differently',
          'With a description of why the other person was difficult',
          'It should not have an ending; conflicts are ongoing',
        ],
        answer: 1,
        explain:
          'Interviewers listen for maturity: a decision was reached, the relationship survived, and you reflected. "I won" or "they were difficult" stories raise red flags about how you would treat future teammates.' },
      { kind: 'predict', lang: 'python',
        code: md`
          action = "We planned it. I wrote the tests, and we shipped; I demoed it."
          words = [w.strip(".,;").lower() for w in action.split()]
          print(words.count("i"), words.count("we"))
        `,
        options: ['2 2', '2 1', '1 2', '0 0'],
        answer: 0,
        explain:
          'After stripping punctuation and lowercasing, "We" and "we" both become "we", and both "I"s become "i". Without `.lower()`, "We" and "we" would be counted separately. In a real answer, this balance is a hint to say more about what YOU did.' },
      { kind: 'mcq', q: 'You have no professional software job yet. Which stories are fair to use?',
        options: [
          'Only paid software work counts',
          'Any real experience - projects, previous non-tech jobs, volunteering, study - told with clear ownership and results',
          'Made-up stories, as long as they sound realistic',
          'None; skip the behavioral round',
        ],
        answer: 1,
        explain:
          'The competencies (conflict, ownership, learning) transfer from any setting. Invented stories fall apart under follow-up questions like "What did your manager say?" - honesty is non-negotiable.' },
      { kind: 'mcq', q: 'You are asked "Tell me about a time you managed a team" and you never have. Best response?',
        options: [
          'Invent a management story',
          'Say "I haven\'t" and stop',
          'Be honest, then give the closest real example - e.g. coordinating a project or mentoring someone - and what you learned about leading',
          'Change the subject to a technical project',
        ],
        answer: 2,
        explain:
          'Honesty plus the nearest real evidence shows self-awareness and the underlying skill. Fabrication is risky and unethical; a flat "no" wastes the chance to show leadership in another form.' },
      { kind: 'mcq', q: 'After your story the interviewer asks: "What would you do differently?" What are they testing?',
        options: [
          'Whether the story was true',
          'Self-reflection: can you name a specific improvement, not "nothing"',
          'Your memory',
          'Whether you will criticise your old team',
        ],
        answer: 1,
        explain:
          'Growth mindset is a core junior signal. Name one concrete change ("I would have flagged the risk on day 2 instead of day 5") and why. "Nothing, it went perfectly" suggests you do not reflect.' },
      { kind: 'mcq', q: 'Which "tell me about yourself" opening is best for a backend role?',
        options: [
          '"I was born in Leeds, and in school I liked maths..."',
          '"Well, it\'s all on my resume."',
          '"I\'m a Python backend developer; I recently shipped a FastAPI app with auth, tests and CI that\'s live on the web..."',
          '"I\'m passionate and hardworking and a team player."',
        ],
        answer: 2,
        explain:
          'Lead with the present and the most relevant evidence, then past, then future. Childhood is too far back, "it\'s on my resume" wastes the pitch, and adjectives without evidence are forgettable.' },
      { kind: 'mcq', q: 'At the end the engineer asks "Any questions for me?" Which is the best question?',
        options: [
          '"What does the company do?"',
          '"How much vacation do I get?"',
          '"What does a typical code review look like on your team, and how fast do changes reach production?"',
          '"No, I think you covered everything."',
        ],
        answer: 2,
        explain:
          'It is specific, about the actual work, and shows you care about engineering practice. The first is on the website, vacation is for the recruiter, and "no questions" reads as low interest.' },
    ],
    exercise: { kind: 'exercise', id: 'p7-behavioral-test', lang: 'python',
      prompt: md`
        Plan an interview loop. Each competency you expect should get a **different** story,
        and a story can only cover a competency it is tagged with.

        Write \`plan_stories(stories, competencies)\`:
        - Only **complete** stories are usable: all four STAR parts present and not just whitespace.
        - Return a dict \`{competency: story title}\` using each story **at most once**.
        - Return \`None\` if no valid plan exists; return \`{}\` for no competencies.

        Careful: grabbing the first matching story for each competency (greedy) can paint you into a
        corner. Backtracking can undo a choice.
      `,
      starter: md`
        PARTS = ["situation", "task", "action", "result"]

        def plan_stories(stories, competencies):
            plan = {}
            for comp in competencies:
                for s in stories:
                    if comp in s["tags"]:
                        plan[comp] = s["title"]
                        break
            return plan
      `,
      solution: md`
        PARTS = ["situation", "task", "action", "result"]

        def is_complete(story):
            return all(story.get(p, "").strip() for p in PARTS)

        def plan_stories(stories, competencies):
            usable = [s for s in stories if is_complete(s)]
            plan, used = {}, set()

            def solve(i):
                if i == len(competencies):
                    return True
                comp = competencies[i]
                for s in usable:
                    title = s["title"]
                    if title in used or comp not in s["tags"]:
                        continue
                    plan[comp] = title          # choose
                    used.add(title)
                    if solve(i + 1):            # explore
                        return True
                    used.remove(title)          # un-choose
                    del plan[comp]
                return False

            return dict(plan) if solve(0) else None
      `,
      tests: [
        { name: 'easy case: one story per competency', code: md`
          def st(title, tags):
              return {"title": title, "tags": tags, "situation": "S",
                      "task": "T", "action": "A", "result": "R 1"}
          stories = [st("CI speedup", ["initiative"]),
                     st("API outage", ["failure"])]
          got = plan_stories(stories, ["failure", "initiative"])
          assert got == {"failure": "API outage", "initiative": "CI speedup"}, got
        ` },
        { name: 'needs backtracking: greedy would fail', code: md`
          def st(title, tags):
              return {"title": title, "tags": tags, "situation": "S",
                      "task": "T", "action": "A", "result": "R 1"}
          stories = [st("Big", ["conflict", "failure"]), st("Small", ["conflict"])]
          got = plan_stories(stories, ["conflict", "failure"])
          assert got == {"conflict": "Small", "failure": "Big"}, got
        ` },
        { name: 'never reuses a story', code: md`
          def st(title, tags):
              return {"title": title, "tags": tags, "situation": "S",
                      "task": "T", "action": "A", "result": "R 1"}
          stories = [st("Only", ["conflict", "failure"])]
          assert plan_stories(stories, ["conflict", "failure"]) is None
        ` },
        { name: 'skips incomplete stories', code: md`
          incomplete = {"title": "Draft", "tags": ["deadline"], "situation": "S",
                        "task": "  ", "action": "A", "result": "R 2"}
          assert plan_stories([incomplete], ["deadline"]) is None
          complete = dict(incomplete, title="Final", task="T")
          got = plan_stories([incomplete, complete], ["deadline"])
          assert got == {"deadline": "Final"}, got
        ` },
        { name: 'no competencies gives an empty plan', code: md`
          assert plan_stories([], []) == {}
        ` },
        { name: 'a larger loop is valid', code: md`
          def st(title, tags):
              return {"title": title, "tags": tags, "situation": "S",
                      "task": "T", "action": "A", "result": "R 1"}
          stories = [
              st("A", ["conflict", "leadership", "failure"]),
              st("B", ["conflict", "leadership"]),
              st("C", ["conflict"]),
              st("D", ["learning", "deadline"]),
              st("E", ["deadline"]),
          ]
          comps = ["leadership", "conflict", "failure", "deadline", "learning"]
          plan = plan_stories(stories, comps)
          assert plan is not None, "a valid plan exists"
          by_title = {s["title"]: s for s in stories}
          assert sorted(plan) == sorted(comps), plan
          assert len(set(plan.values())) == len(plan), f"story reused: {plan}"
          for comp, title in plan.items():
              assert comp in by_title[title]["tags"], (comp, title)
        ` },
        { name: 'does not modify the stories', code: md`
          s = {"title": "X", "tags": ["conflict"], "situation": "S",
               "task": "T", "action": "A", "result": "R 1"}
          before = {k: (list(v) if isinstance(v, list) else v) for k, v in s.items()}
          plan_stories([s], ["conflict"])
          assert s == before, s
        ` },
      ],
      hints: [
        'First filter to complete stories (all four parts non-blank). Then think of it as backtracking: assign competency 0, then 1, ... and undo when you get stuck.',
        'Write `solve(i)`: if `i == len(competencies)` you are done. Otherwise try each usable, unused story tagged with `competencies[i]`; record it, recurse on `i + 1`, and if that fails remove it again.',
        'Keep a `plan` dict and a `used` set of titles outside `solve`. Return `dict(plan)` if `solve(0)` succeeds, else `None`.',
      ] },
  },
};

export default lesson;

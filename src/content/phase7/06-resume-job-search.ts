import { md } from '../md';
import type { Lesson } from '../types';

const lesson: Lesson = {
  id: 'p7-job-search',
  title: 'Resume, portfolio and the job search',
  minutes: 16,
  summary:
    'Write a one-page resume with impact bullets, turn your CodePath projects into proof, polish GitHub, apply with a strategy, and handle offers and negotiation.',
  blocks: [
    { kind: 'text', md: md`
      ## What a resume is for
      Your resume has one job: **get you the first call**. A recruiter often skims it in under a
      minute, frequently after an **ATS** (applicant tracking system) has parsed it into fields and
      a keyword search has surfaced it. So it must be easy to scan and easy for software to read.

      For a self-taught or junior engineer, the resume's message is simple: *I build real, tested,
      deployed software - here's the proof.*
    ` },
    { kind: 'text', md: md`
      ## Structure (one page)
      1. **Header**: name, email, city or "Remote", GitHub, LinkedIn, portfolio link.
      2. **Skills**: grouped - Languages (Python, SQL, JavaScript), Frameworks (FastAPI, pytest),
         Tools (Git, Docker, GitHub Actions, Postgres).
      3. **Projects**: 2-3 strongest, each with links. For career changers this goes **above** experience.
      4. **Experience**: previous jobs, reframed around transferable impact (automation, ownership, scale).
      5. **Education / certifications**: short.

      Simple single-column layout, standard headings, saved as PDF. No photos, skill bars or graphics.
    ` },
    { kind: 'mcq', q: 'You are self-taught; your last job was in retail management. Which order is best after the header and skills?',
      options: [
        'Education, then hobbies',
        'Projects first (your strongest software evidence), then experience framed around transferable impact',
        'Experience only - projects look unprofessional',
        'A long objective statement, then everything else',
      ],
      answer: 1,
      explain:
        'Lead with whatever proves you can do the job. Your deployed projects do that better than retail work. Keep the experience - "managed 12 people" and "automated weekly stock reports" show real skills - but put it second.' },
    { kind: 'text', md: md`
      ## Impact bullets
      Formula: **action verb + what you built/did + how (tech) + measurable result**.

      - Weak: "Responsible for the backend of a job tracker app."
      - Strong: "Built a FastAPI + Postgres job tracker with 45 pytest tests and CI, deployed on Docker; used by 12 classmates."
      - Weak: "Worked on improving performance."
      - Strong: "Cut dashboard load time from 2.4 s to 300 ms by adding a Redis cache and fixing N+1 queries."

      Start with a strong past-tense verb (Built, Designed, Automated, Reduced, Shipped, Migrated).
      Leave out "I", "my" and "we" - the whole resume is about you.
    ` },
    { kind: 'mcq', q: 'Which bullet is strongest?',
      options: [
        '"I was responsible for testing on our team project."',
        '"Helped with various backend tasks using many technologies."',
        '"Automated deploys with GitHub Actions and Docker, cutting release time from 40 minutes to 6."',
        '"Passionate about clean code and learning new things."',
      ],
      answer: 2,
      explain:
        'It has a strong verb, concrete technologies (which also match ATS keywords) and a measurable result. "Responsible for" describes a duty, not an achievement; "various tasks" is vague; "passionate" is an unsupported adjective.' },
    { kind: 'predict', lang: 'python',
      code: md`
        VERBS = {"built", "reduced", "led", "automated"}
        bullets = [
            "Built a CLI used by 40 people",
            "Responsible for testing",
            "Automated deploys, saving 3 hours a week",
        ]
        for b in bullets:
            first = b.split()[0].lower()
            strong = first in VERBS
            metric = any(c.isdigit() for c in b)
            print(strong and metric)
      `,
      options: ['True\nFalse\nTrue', 'True\nFalse\nFalse', 'True\nTrue\nTrue', 'False\nFalse\nTrue'],
      answer: 0,
      explain:
        '"built" and "automated" are in the set after `.lower()`, and both bullets contain digits. "responsible" is not a strong verb and "Responsible for testing" has no number. You will build a fuller version of this checker in the exercise.' },
    { kind: 'text', md: md`
      ## Projects from your CodePath portfolio
      Pick 2-3: the **capstone job tracker** (this phase), your **FastAPI backend**, and one more that
      shows range. For each: name, **live demo link + repo link**, stack, and 2-3 impact bullets
      (tests, CI/CD, deployment, users, performance).

      ## GitHub polish
      - Pin your best 4-6 repos; unpin tutorial clones and forks.
      - Each pinned repo: a README with a screenshot, live link, setup steps, how to run tests, and
        a green CI badge.
      - A short profile README: who you are, what you build, how to reach you.
      - Clean history: small commits with clear messages.
    ` },
    { kind: 'mcq', q: 'A hiring manager clicks your GitHub link. What are they most likely to look at in the first minute?',
      options: [
        'Your contribution graph streak',
        'Your pinned repos: is the README clear, is there a live demo, are there tests, does it look like real software?',
        'How many followers you have',
        'Every commit you have ever made',
      ],
      answer: 1,
      explain:
        'Time is short, so they check pinned projects for signs of professional practice. Green squares and follower counts say little about whether you can build and ship working, tested software.' },
    { kind: 'text', md: md`
      ## Applying with a strategy
      - **Target**: titles like Software Engineer I, Junior / Associate / Graduate Engineer, Backend
        Engineer (Python). Apply early - within a few days of a posting.
      - **Tailor**: mirror the posting's key terms in your skills and bullets, *truthfully*.
      - **Referrals**: they convert far better than cold applications. Message engineers at the
        company with a short, specific note; go to meetups; ask former colleagues and classmates.
      - **Track everything**: company, role, date, source, stage, next step and date. (Your capstone
        app does exactly this.)

      Expect lots of silence and rejection at first. That's normal, not a verdict on you.
    ` },
    { kind: 'mcq', q: 'Which approach usually leads to the most interviews per application?',
      options: [
        'Applying to 300 jobs with one generic resume',
        'A referral from someone at the company plus a resume tailored to the posting',
        'Emailing the CEO your resume',
        'Only applying to jobs posted more than a month ago',
      ],
      answer: 1,
      explain:
        'A referral gets a human to actually read your resume, and tailoring helps it match the posting and pass keyword filters. Mass-applying generically has a very low hit rate. Fresh postings beat stale ones.' },
    { kind: 'text', md: md`
      ## The interview pipeline
      1. **Recruiter screen** (15-30 min): background, motivation, logistics.
      2. **Technical screen** or **online assessment**: 1-2 coding problems.
      3. **Onsite / virtual loop** (3-5 interviews): coding, often a light system design, behavioral.
      4. **Debrief / hiring committee**, then **offer** (or team matching).

      Typically 2-6 weeks start to finish. Measure your own funnel: the stage where you drop off
      tells you what to practise next.
    ` },
    { kind: 'predict', lang: 'python',
      code: md`
        funnel = {"applied": 120, "screen": 18,
                  "onsite": 6, "offer": 2}
        stages = list(funnel)
        for a, b in zip(stages, stages[1:]):
            rate = funnel[b] / funnel[a]
            print(f"{a}->{b}: {rate:.0%}")
      `,
      options: [
        'applied->screen: 15%\nscreen->onsite: 33%\nonsite->offer: 33%',
        'applied->screen: 0.15\nscreen->onsite: 0.33\nonsite->offer: 0.33',
        'applied->screen: 15%\nscreen->onsite: 6%\nonsite->offer: 2%',
        'applied->screen: 18%\nscreen->onsite: 6%\nonsite->offer: 2%',
      ],
      answer: 0,
      explain:
        '`zip(stages, stages[1:])` pairs each stage with the next, and `:.0%` formats a fraction as a whole percentage. Each rate is relative to the previous stage, not the total. 15% to a screen is decent; if it were 3%, fix the resume and targeting before grinding more problems.' },
    { kind: 'text', md: md`
      ## Offers and negotiation basics
      - An offer has parts: **base salary**, bonus, **equity**, sign-on bonus, benefits, start date.
      - Research the range first: pay-transparent job postings, levels.fyi, Glassdoor, people you know.
      - Early on, try not to name a number first: "I'd like to learn more about the role first - what
        range is budgeted for it?"
      - When the offer comes: thank them, ask for it **in writing**, and ask for a few days to decide.
      - Then ask - once, politely, with reasons: "Based on my research and the scope, could you do
        $X?" Companies rarely withdraw an offer over a respectful ask, and a competing offer is your
        strongest lever.
    ` },
    { kind: 'mcq', q: 'On the first recruiter call you are asked: "What are your salary expectations?" Best answer?',
      options: [
        'Name the lowest number you would accept, to seem easy to hire',
        '"I\'m flexible - I\'d like to learn more about the role first. What range has been budgeted for it?"',
        'Refuse to answer and end the call',
        'Name a random high number',
      ],
      answer: 1,
      explain:
        'Asking for their range first avoids anchoring yourself low, and many postings now must publish a range anyway. If pressed, give a researched range whose bottom you would be happy with. Your lowest acceptable number becomes your ceiling.' },
    { kind: 'exercise', id: 'p7-job-search-ex', lang: 'python',
      prompt: md`
        Build the **resume bullet checker**. Write \`check_bullet(bullet, verbs, min_words=8, max_words=30)\`
        returning \`{"ok": bool, "issues": [...], "words": int}\`.

        First ignore surrounding whitespace and a leading \`-\`, \`*\` or \`•\` marker. A **word** is a
        whitespace-separated token with \`string.punctuation\` stripped from both ends; tokens that become
        empty don't count. Issues, **in this order**:
        1. \`"weak_start"\` - the first word, case-insensitively, is not in \`verbs\` (or there are no words)
        2. \`"no_metric"\` - the bullet contains no digit
        3. \`"too_short"\` (fewer than \`min_words\` words) or \`"too_long"\` (more than \`max_words\`)
        4. \`"first_person"\` - any word is i, me, my, we or our (case-insensitive, whole words only)

        \`ok\` is True when there are no issues.
      `,
      starter: md`
        import string

        STRONG_VERBS = ["Built", "Designed", "Reduced", "Automated",
                        "Led", "Shipped", "Improved", "Implemented",
                        "Migrated", "Cut", "Created", "Deployed"]

        def check_bullet(bullet, verbs, min_words=8, max_words=30):
            return {"ok": True, "issues": [], "words": 0}
      `,
      solution: md`
        import string

        STRONG_VERBS = ["Built", "Designed", "Reduced", "Automated",
                        "Led", "Shipped", "Improved", "Implemented",
                        "Migrated", "Cut", "Created", "Deployed"]
        PRONOUNS = {"i", "me", "my", "we", "our"}

        def check_bullet(bullet, verbs, min_words=8, max_words=30):
            text = bullet.strip().lstrip("-*• ")
            words = [w.strip(string.punctuation) for w in text.split()]
            words = [w for w in words if w]
            allowed = {v.lower() for v in verbs}
            issues = []
            if not words or words[0].lower() not in allowed:
                issues.append("weak_start")
            if not any(c.isdigit() for c in text):
                issues.append("no_metric")
            if len(words) < min_words:
                issues.append("too_short")
            elif len(words) > max_words:
                issues.append("too_long")
            if any(w.lower() in PRONOUNS for w in words):
                issues.append("first_person")
            return {"ok": not issues, "issues": issues,
                    "words": len(words)}
      `,
      tests: [
        { name: 'a strong bullet passes', code: md`
          b = "Built a FastAPI service that cut report time from 30s to 4s for 200 users"
          got = check_bullet(b, STRONG_VERBS)
          assert got == {"ok": True, "issues": [], "words": 15}, got
        ` },
        { name: 'flags a weak opening word', code: md`
          b = "Responsible for building the internal API used by 300 customers daily"
          got = check_bullet(b, STRONG_VERBS)
          assert got["issues"] == ["weak_start"] and got["ok"] is False, got
        ` },
        { name: 'verb match ignores case and punctuation', code: md`
          got = check_bullet("built: a CLI tool that 40 classmates use every week", STRONG_VERBS)
          assert got["issues"] == [], got
        ` },
        { name: 'flags a bullet with no metric', code: md`
          b = "Improved the onboarding docs so new contributors could set up faster"
          assert check_bullet(b, STRONG_VERBS)["issues"] == ["no_metric"]
        ` },
        { name: 'too short and too long', code: md`
          assert check_bullet("Built 3 APIs", STRONG_VERBS)["issues"] == ["too_short"]
          long = "Built " + "thing " * 30 + "for 5 teams"
          got = check_bullet(long, STRONG_VERBS)
          assert got["issues"] == ["too_long"] and got["words"] == 34, got
        ` },
        { name: 'first-person pronouns, whole words only', code: md`
          b = "Migrated 3 services to Docker, which made our deploys 5x faster"
          assert check_bullet(b, STRONG_VERBS)["issues"] == ["first_person"]
          ok = "Improved iOS menu load time by 40% for 1,000 daily users"
          got = check_bullet(ok, STRONG_VERBS)
          assert got["issues"] == [], f"'iOS' and 'menu' are not pronouns: {got}"
        ` },
        { name: 'ignores a leading bullet marker', code: md`
          for b in ["- Reduced test time by 60% by running suites in parallel",
                    "• Reduced test time by 60% by running suites in parallel",
                    "  * Reduced test time by 60% by running suites in parallel"]:
              got = check_bullet(b, STRONG_VERBS)
              assert got["ok"] and got["words"] == 10, f"{b!r} -> {got}"
        ` },
        { name: 'punctuation-only tokens are not words', code: md`
          got = check_bullet("Built a CLI - used by 40 people at 2 schools", STRONG_VERBS)
          assert got["words"] == 10, got
        ` },
        { name: 'issues come out in the required order', code: md`
          got = check_bullet("I helped with stuff", STRONG_VERBS)
          expected = ["weak_start", "no_metric", "too_short", "first_person"]
          assert got["issues"] == expected, got
          empty = check_bullet("", STRONG_VERBS)
          assert empty["issues"] == ["weak_start", "no_metric", "too_short"], empty
        ` },
        { name: 'respects custom word limits', code: md`
          got = check_bullet("Shipped 2 features fast", ["Shipped"], min_words=3, max_words=5)
          assert got["ok"], got
        ` },
      ],
      hints: [
        'Normalise first: `text = bullet.strip().lstrip("-*• ")`. Then build the word list with `w.strip(string.punctuation)` and drop empty strings.',
        'Compare lowercase to lowercase: make a set `{v.lower() for v in verbs}` and check `words[0].lower()` (guard against an empty list first).',
        'Append issues in the required order. For pronouns, check whole words - `w.lower() in {"i", "me", "my", "we", "our"}` - never substrings, or "menu" would match "me".',
      ] },
  ],
  cards: [
    { front: 'Impact bullet formula?', back: 'Action verb + what you built/did + how (tech) + measurable result. No "I"/"my"/"we".' },
    { front: 'Resume section order for a career changer?', back: 'Header, skills, projects (with live + repo links), experience reframed around transferable impact, education.' },
    { front: 'What should every pinned GitHub repo have?', back: 'A README with screenshot, live link, setup, how to run tests, and a green CI badge - plus a clean commit history.' },
    { front: 'Highest-yield way to get interviews?', back: 'Referrals plus tailored applications sent early, tracked with next steps. Generic mass-applying converts poorly.' },
    { front: 'Typical interview pipeline?', back: 'Recruiter screen -> technical screen / online assessment -> onsite loop (coding, design, behavioral) -> debrief -> offer.' },
    { front: 'Negotiation basics?', back: 'Research the range, avoid naming a number first, get the offer in writing, ask once politely with reasons; competing offers are the best lever.' },
  ],
  test: {
    questions: [
      { kind: 'mcq', q: 'Which resume format is safest for ATS parsing?',
        options: [
          'Two columns with icons, a photo and skill bars',
          'A single-column PDF with standard headings (Skills, Projects, Experience, Education) and plain text',
          'An image of your resume',
          'A resume embedded in a custom website only',
        ],
        answer: 1,
        explain:
          'ATS software reads text in order and maps standard headings to fields. Columns, tables, icons and images can scramble or drop content - your best project might simply disappear.' },
      { kind: 'mcq', q: 'Why are "skill bars" (Python: 4 out of 5 dots) a bad idea?',
        options: [
          'They take up too little space',
          'They are self-ratings with no meaning, invite awkward questions ("why only 4?"), and ATS cannot read them',
          'Recruiters prefer stars to dots',
          'They are fine if colourful',
        ],
        answer: 1,
        explain:
          'A list of skills plus projects that USE those skills is far stronger evidence. Graphic ratings convey nothing measurable and often vanish when parsed.' },
      { kind: 'predict', lang: 'python',
        code: md`
          import string

          for w in ["(Python)", "C++", "Node.js,", "I'm"]:
              print(w.strip(string.punctuation))
        `,
        options: [
          "Python\nC\nNode.js\nI'm",
          "Python\nC++\nNode.js\nI'm",
          "Python\nC\nNode.js\nIm",
          "(Python)\nC++\nNode.js,\nI'm",
        ],
        answer: 0,
        explain:
          '`strip` removes punctuation from the ENDS only: "+" counts as punctuation, so "C++" becomes "C" - a real bug if you match skills this way. The inner "." in "Node.js" and the apostrophe in "I\'m" survive, so a pronoun check comparing to "i" would miss "I\'m".' },
      { kind: 'predict', lang: 'python',
        code: md`
          funnel = [("applied", 80), ("screen", 4), ("tech", 3),
                    ("onsite", 2), ("offer", 1)]

          def rate(i):
              return funnel[i][1] / funnel[i - 1][1]

          worst = min(range(1, len(funnel)), key=rate)
          print(funnel[worst - 1][0], "->", funnel[worst][0])
        `,
        options: ['applied -> screen', 'onsite -> offer', 'tech -> onsite', 'screen -> tech'],
        answer: 0,
        explain:
          'Rates: 4/80 = 5%, 3/4 = 75%, 2/3 = 67%, 1/2 = 50%. The leak is at the very top: the resume, targeting or channel. More LeetCode would not help this candidate - referrals and better bullets would.' },
      { kind: 'mcq', q: 'After 80 cold applications you have a 5% response rate. Best next step?',
        options: [
          'Apply to 500 more with the same resume',
          'Rework the resume (impact bullets, projects first, keywords from postings), narrow to well-matched roles, and seek referrals',
          'Stop applying until you have solved 500 LeetCode problems',
          'Only apply to senior roles to stand out',
        ],
        answer: 1,
        explain:
          'Measure, then fix the leaky stage. Low response rates point at what happens before any interview - the resume, the role match, the channel. Volume with the same inputs gives the same result.' },
      { kind: 'mcq', q: 'A recruiter calls with a verbal offer of $85k; your research says $88-95k is typical. Best response?',
        options: [
          'Accept immediately before they change their mind',
          'Thank them warmly, ask for the offer in writing, and say you will respond in a few days - then politely ask for ~$92k, citing your research and the role\'s scope',
          'Reject it as insulting',
          'Demand $150k to leave room to negotiate',
        ],
        answer: 1,
        explain:
          'Enthusiasm plus a respectful, reasoned ask is standard practice. Accepting on the spot leaves money on the table; extreme anchors damage trust; rejecting outright ends the conversation.' },
      { kind: 'mcq', q: 'Company A gives you an offer that expires in 48 hours. Company B, which you prefer, has your final round next week. What should you do?',
        options: [
          'Accept A and quietly keep interviewing with B',
          'Ask A for more time, and tell B you have an offer with a deadline so they can try to speed up',
          'Decline A immediately',
          'Say nothing to anyone and hope',
        ],
        answer: 1,
        explain:
          'Deadlines are often negotiable, and companies regularly accelerate for candidates with offers in hand. Being transparent (without bluffing) is professional and usually works. Reneging on an accepted offer burns bridges.' },
      { kind: 'mcq', q: 'Which project entry is strongest on a resume?',
        options: [
          '"Job Tracker - a web app I made."',
          '"Job Tracker (live | GitHub) - FastAPI, Postgres, HTMX, Docker. Built auth, reminders and an analytics page; 60 pytest tests run in GitHub Actions on every push; deployed with zero-downtime releases."',
          '"Job Tracker - followed a YouTube tutorial."',
          '"Job Tracker - uses Python."',
        ],
        answer: 1,
        explain:
          'Links let a reviewer verify it in seconds, the stack matches keywords, and the bullets show scope and professional practice (tests, CI, deployment). The others give no evidence at all.' },
    ],
    exercise: { kind: 'exercise', id: 'p7-job-search-test', lang: 'python',
      prompt: md`
        Review a whole resume section. \`check_bullet\` is provided (it behaves exactly like the lesson
        exercise). Write \`review_resume(bullets, verbs)\` returning a dict:

        - \`"score"\`: percentage of bullets that are ok, \`round(100 * ok / total)\`; \`0\` for no bullets.
        - \`"issue_counts"\`: \`{issue: count}\` over all bullets, only issues that occur.
        - \`"repeated_verbs"\`: **sorted** lowercase strong verbs (in \`verbs\`) that start **2 or more**
          bullets - recruiters notice "Built... Built... Built...".
        - \`"worst"\`: index of the bullet with the most issues (ties: lowest index), or \`None\` if every
          bullet is ok or there are none.
      `,
      starter: md`
        import string

        PRONOUNS = {"i", "me", "my", "we", "our"}

        def check_bullet(bullet, verbs, min_words=8, max_words=30):
            text = bullet.strip().lstrip("-*• ")
            words = [w.strip(string.punctuation) for w in text.split()]
            words = [w for w in words if w]
            allowed = {v.lower() for v in verbs}
            issues = []
            if not words or words[0].lower() not in allowed:
                issues.append("weak_start")
            if not any(c.isdigit() for c in text):
                issues.append("no_metric")
            if len(words) < min_words:
                issues.append("too_short")
            elif len(words) > max_words:
                issues.append("too_long")
            if any(w.lower() in PRONOUNS for w in words):
                issues.append("first_person")
            return {"ok": not issues, "issues": issues,
                    "words": len(words)}

        def review_resume(bullets, verbs):
            return {}
      `,
      solution: md`
        import string

        PRONOUNS = {"i", "me", "my", "we", "our"}

        def check_bullet(bullet, verbs, min_words=8, max_words=30):
            text = bullet.strip().lstrip("-*• ")
            words = [w.strip(string.punctuation) for w in text.split()]
            words = [w for w in words if w]
            allowed = {v.lower() for v in verbs}
            issues = []
            if not words or words[0].lower() not in allowed:
                issues.append("weak_start")
            if not any(c.isdigit() for c in text):
                issues.append("no_metric")
            if len(words) < min_words:
                issues.append("too_short")
            elif len(words) > max_words:
                issues.append("too_long")
            if any(w.lower() in PRONOUNS for w in words):
                issues.append("first_person")
            return {"ok": not issues, "issues": issues,
                    "words": len(words)}

        def first_word(bullet):
            text = bullet.strip().lstrip("-*• ")
            for w in text.split():
                w = w.strip(string.punctuation)
                if w:
                    return w.lower()
            return ""

        def review_resume(bullets, verbs):
            allowed = {v.lower() for v in verbs}
            results = [check_bullet(b, verbs) for b in bullets]
            ok = sum(r["ok"] for r in results)
            score = round(100 * ok / len(bullets)) if bullets else 0

            issue_counts = {}
            for r in results:
                for issue in r["issues"]:
                    issue_counts[issue] = issue_counts.get(issue, 0) + 1

            starts = {}
            for b in bullets:
                w = first_word(b)
                if w in allowed:
                    starts[w] = starts.get(w, 0) + 1
            repeated = sorted(w for w, n in starts.items() if n >= 2)

            worst, most = None, 0
            for i, r in enumerate(results):
                if len(r["issues"]) > most:
                    worst, most = i, len(r["issues"])
            return {"score": score, "issue_counts": issue_counts,
                    "repeated_verbs": repeated, "worst": worst}
      `,
      tests: [
        { name: 'scores a mixed list', code: md`
          V = ["Built", "Reduced", "Automated"]
          bullets = [
              "Built a FastAPI service used by 200 people every single day",
              "Responsible for testing",
              "Reduced CI time from 14 to 4 minutes by caching dependencies",
          ]
          got = review_resume(bullets, V)
          assert got["score"] == 67, got
        ` },
        { name: 'counts issues across bullets', code: md`
          V = ["Built"]
          bullets = ["Responsible for testing", "I helped a lot", "Built 2 apps"]
          got = review_resume(bullets, V)["issue_counts"]
          expected = {"weak_start": 2, "no_metric": 2, "too_short": 3, "first_person": 1}
          assert got == expected, got
        ` },
        { name: 'finds repeated strong verbs, case-insensitively, sorted', code: md`
          V = ["Built", "Reduced", "Led"]
          bullets = [
              "Built a CLI that 40 classmates use for weekly planning",
              "- built: a FastAPI backend with 60 tests and CI on GitHub",
              "Reduced build time by 50% with dependency caching in CI",
              "Reduced page load from 2s to 300ms with a Redis cache",
              "Led a team of 3 to ship a capstone project in 6 weeks",
              "Responsible for 2 Responsible things",
              "Responsible for more things like 3 of them",
          ]
          got = review_resume(bullets, V)["repeated_verbs"]
          assert got == ["built", "reduced"], f"got {got} (weak starts never count)"
        ` },
        { name: 'worst is the bullet with most issues, first on ties', code: md`
          V = ["Built"]
          bullets = [
              "Built a dashboard that 12 recruiters use to track hiring",
              "Did stuff",            # weak_start, no_metric, too_short
              "My code",              # weak_start, no_metric, too_short, first_person
              "We did it",            # weak_start, no_metric, too_short, first_person
          ]
          assert review_resume(bullets, V)["worst"] == 2
        ` },
        { name: 'all good bullets: score 100, worst None', code: md`
          V = ["Built", "Shipped"]
          bullets = [
              "Built a FastAPI service used by 200 people every single day",
              "Shipped 3 releases in 6 weeks with zero rollbacks needed",
          ]
          got = review_resume(bullets, V)
          assert got == {"score": 100, "issue_counts": {},
                         "repeated_verbs": [], "worst": None}, got
        ` },
        { name: 'empty resume section', code: md`
          got = review_resume([], ["Built"])
          assert got == {"score": 0, "issue_counts": {},
                         "repeated_verbs": [], "worst": None}, got
        ` },
        { name: 'score uses round()', code: md`
          V = ["Built"]
          good = "Built a FastAPI service used by 200 people every single day"
          bullets = [good] * 5 + ["Did stuff"]
          assert review_resume(bullets, V)["score"] == 83
        ` },
      ],
      hints: [
        'Call `check_bullet` once per bullet and keep the results list - every field can be computed from it, except the first word.',
        'For repeated verbs you need each bullet\'s first word, normalised the same way `check_bullet` does it (strip marker, strip punctuation, lowercase). Count only words in the lowercase verb set, then keep counts >= 2 and sort.',
        'For "worst", start with `most = 0` and replace only when a bullet has strictly MORE issues - that keeps the lowest index on ties and leaves `None` when every bullet has zero issues.',
      ] },
  },
};

export default lesson;

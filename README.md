# CodePath

**Try it: [codepath-94615.web.app](https://codepath-94615.web.app)** (no account needed)

Your pocket coding coach. Short lessons on your iPhone, real projects on your MacBook (or any PC), and LeetCode every week, with progress
that follows you between devices.

- **Learn**: 5–20 minute lessons with predict-the-output questions, checkpoints spread through each lesson, and a
  coding exercise at the end that real tests check. Python runs **on the device** (through Pyodide,
  bundled, works offline).
- **Skip ahead, the honest way**: jump to any phase, but every phase starts at lesson 1. Already know a lesson? Hit
  **I know this** and pass a harder test (80% of the questions plus a coding challenge with no hints) to count it done.
- **LeetCode (Top Interview 150)**: daily problem, timed Easy / Medium / Hard sessions, a weekly goal (default 3), and
  per-problem status, code, notes and time spent. Problem statements open on leetcode.com.
- **Projects**: portfolio projects with milestones and acceptance criteria. You build them on your Mac and push them to
  GitHub. Claude reviews each one against professional standards; passed projects go straight into a downloadable
  portfolio.
- **Claude AI**: a tutor that guides instead of giving answers away, LeetCode solution reviews, session debriefs, and a
  coach that plans your week from your real progress.
- **Flashcards**: spaced repetition built from the lessons you finish.
- **Sync**: sign in to your own Firebase project and your iPhone and Mac stay in step. Progress is always saved on the
  device first, so offline is fine.

## Roadmap

| Step | What | Status |
|---|---|---|
| 1 | App, lessons engine, sync, Phase 0 (Developer Setup) + Phase 1 (Python) | ✅ |
| 1b | LeetCode: Top 150 tracker, daily problem, sessions, weekly goal | ✅ |
| 2 | Claude AI: tutor and hints, LeetCode reviews and debriefs, adaptive coach | ✅ |
| 3 | AI code review of projects (pass / needs work) and downloadable portfolio | ✅ |
| 4 | Phases 2–7 (all Python): problem solving I & II, Python deep dive & OOP design, backend & APIs, shipping, interview prep | ✅ |

## Run it locally (Mac or PC)

Needs Node 20+ (and Python 3.12+ only for `npm run validate`).

```bash
npm install
npm run dev        # http://localhost:5173
npm run validate   # checks every lesson: runs predict-the-output answers and exercise solutions
npm run lint
npm run build      # production build in dist/
```

## On your MacBook

Two ways to use it on a Mac:

1. **Install the hosted app (recommended).** After you deploy (below), open the URL in Safari and choose
   **File → Add to Dock**. Nothing else is needed.
2. **Run it from source** to work on CodePath itself, or before you've deployed:

   ```bash
   xcode-select --install                      # Apple's command line tools (includes git)
   # Install Homebrew: copy the one-line installer from https://brew.sh
   brew install node git python                # Node runs the app; Python is for `npm run validate`
   git clone https://github.com/Sirrseals03/codepath-app.git
   cd codepath-app
   npm install
   npm start                                   # builds, then opens http://localhost:4173
   ```

   `npm run dev` gives live reload while you edit. From the local page you can also use **File → Add to Dock**.

On the Mac, code editors accept **⌘↵** to run, and the phone symbol row is hidden.

Requirements: Safari 16.4+ (macOS Ventura or later) or a current Chrome/Edge. **Add to Dock** needs macOS Sonoma 14+.
On older macOS, use Chrome's install button.

## Put it on your iPhone and Mac

The app is a Progressive Web App. Host it once (free) and install it from the browser.

### 1. Create your Firebase project (about 10 minutes, one time)

Firebase gives you the login, the cloud copy of your progress, and free hosting.

1. Go to <https://console.firebase.google.com> and click **Create a project** (name it `codepath`). *(Done:
   `codepath-94615`.)* Analytics is
   optional; you can turn it off.
2. **Authentication → Get started → Sign-in method → Email/Password → Enable.**
3. **Firestore Database → Create database →** pick a region near you **→ Start in production mode.**
4. **Project settings (⚙) → Your apps → Web (`</>`)**. Register an app called `codepath` and copy the
   `firebaseConfig` snippet.
5. Lock down the database. In **Firestore → Rules**, paste the contents of [`firestore.rules`](firestore.rules) and
   **Publish**. Only your signed-in account can then read or write your progress.

### 2. Deploy

The Firebase config for this project is built in (`src/firebaseConfig.ts`) and `.firebaserc` points at
`codepath-94615`, so there's nothing to paste. On your Mac:

```bash
npm install -g firebase-tools
firebase login
npm run build && firebase deploy      # publishes the site and the Firestore rules
```

Your app is then live at **https://codepath-94615.web.app**.

**Automatic publishing (one-time setup):** run `firebase init hosting:github` in the `codepath-app` folder and enter
`Sirrseals03/codepath-app` as the repository. Answer **No** to both questions about creating workflows; this repo already
has `.github/workflows/deploy.yml`. If it writes `firebase-hosting-*.yml` files anyway, delete them. From then on,
every push to `main` deploys automatically.

### 3. Create your account, then lock sign-ups

1. Open the app, go to **Profile**, and click **Create account** with your email and a password.
2. In the Firebase console go to **Authentication → Settings → User actions** and untick **Enable create (sign-up)**.
   Now nobody else can make an account on your app.

### 4. Install

- **iPhone**: open the URL in **Safari**, tap **Share → Add to Home Screen**, then open it from the home screen and
  sign in.
- **MacBook (Safari)**: open the URL, then in the menu bar choose **File → Add to Dock** (macOS Sonoma 14 or later).
  CodePath gets its own window and Dock icon and works offline. Sign in once inside the installed app (it keeps its
  own storage, separate from Safari tabs).
- **MacBook (Chrome or Edge)**, or any PC: open the URL and click the install icon in the address bar. Then sign in.

The app also shows these steps under **Profile → Install CodePath** on whichever device you're using.

The first time you run Python it downloads the Python runtime (about 14 MB). After that it works offline.

## Claude AI

Add an Anthropic API key in **Profile → Claude AI** (create one at <https://console.anthropic.com> and set a monthly
spend limit there; API usage is billed separately from a Claude subscription). The key is stored on
that device. If you sign in, it is also saved to **your own** Firestore document, which only your account can read, so it
works on your other devices; a switch in Profile keeps it on the device instead. It is left out of backups, and requests
that use it go only to `api.anthropic.com`. The default model is `claude-sonnet-5-5` at `high`
effort; you can change both.

| Feature | Where | What it does |
|---|---|---|
| **Ask Claude** tutor | ✦ button in lessons and LeetCode problems | Sees what's on screen (lesson, your code, test results). Explains concepts directly, gives hints one step at a time, and teaches you to debug instead of handing over answers. Not available during "I know this" tests. |
| **Solution review** | LeetCode problem → Review my solution | Verdict, your Big-O against the best known, bugs with the input that breaks them, edge cases, and an interview tip. Saved on the problem. |
| **Session debrief** | After a timed session | Interview-style feedback across the session's problems and your pacing. |
| **Coach** | Today → Plan my week | Reads your scores, tests, flashcards and LeetCode history, finds weak spots and plans 7 days. Its LeetCode picks become your daily problems. |
| **Code review** | Project → Load my repo for review | Reads your GitHub repo (public, or private with a read-only token) and reviews it like a senior engineer: correctness, tests, readability, design, error handling, security, performance and repo hygiene (PEP 8, type hints, pytest, OWASP basics). Checks every acceptance criterion. **Pass** puts the project in your portfolio; **needs work** gives an ordered fix list. |
| **Portfolio** | Portfolio tab | Passed projects, LeetCode stats and skills. Download as a one-file website, or save as PDF. |

Every AI action shows an estimated cost first, and Profile shows this month's spend. Rough costs on Sonnet 5.5: a hint
costs about 1¢, a solution review 2–4¢, and a project review 10–30¢ depending on repo size.

**Refusals.** Requests use Anthropic's server-side fallback (`fallbacks: "default"`). If Claude's safety filters
decline a request, it is retried on the recommended fallback model. If that also declines, the app shows a short message.

## Project layout

```
src/
  content/          lessons and projects (one file per lesson), types.ts = the content schema
  data/             LeetCode Top 150 list
  lib/              store (local-first state + merge), sync (Firebase), runner (Python/JS), progress rules,
                    ai + aiClient (Claude API), prompts, github (repo reader), portfolio export
  components/       code editor, questions, exercises, markdown
  views/            screens: Today, Learn, Lesson, I-know-this test, LeetCode, Projects, Portfolio, Profile
public/
  pyodide/          bundled Python runtime (Pyodide 0.26.4, MPL-2.0)
  workers/          sandboxed code runners
scripts/
  validate-content.ts + CONTENT_GUIDE.md   how lessons are written and checked
```

## Your data

Progress lives in your browser's storage and, if you sign in, in **your own** Firebase project, along with your keys
unless you switch that off. When you use an AI
feature, the relevant content (your code, the lesson or problem, or your progress summary for the coach) goes to the
Anthropic API with your key. Code review reads your repository from GitHub. Nothing else is sent anywhere.
**Profile → Backup** downloads a file copy at any time.

import { useEffect } from 'react';
import { HashRouter, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { dueCards, useStore } from './lib/store';
import { useSyncStatus } from './lib/sync';
import { Learn, PhaseView } from './views/Learn';
import { LessonView } from './views/LessonView';
import { LeetCode } from './views/LeetCode';
import { Portfolio } from './views/Portfolio';
import { ProblemView } from './views/Problem';
import { Profile } from './views/Profile';
import { Projects, ProjectView } from './views/Projects';
import { Review } from './views/Review';
import { SessionView } from './views/SessionView';
import { TestOutView } from './views/TestOutView';
import { Today } from './views/Today';

const TABS = [
  { to: '/', label: 'Today', icon: '◉', end: true },
  { to: '/learn', label: 'Learn', icon: '▤' },
  { to: '/leetcode', label: 'LeetCode', icon: '◆' },
  { to: '/projects', label: 'Projects', icon: '⚒' },
  { to: '/portfolio', label: 'Portfolio', icon: '▣' },
  { to: '/profile', label: 'Profile', icon: '●' },
];

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Remount per lesson/problem so per-page state (current step, timers) never leaks into the next one.
function KeyedLesson() {
  const { lessonId } = useParams();
  return <LessonView key={lessonId} />;
}
function KeyedTest() {
  const { lessonId } = useParams();
  return <TestOutView key={lessonId} />;
}
function KeyedProblem() {
  const { slug } = useParams();
  return <ProblemView key={slug} />;
}

function useTheme() {
  const theme = useStore((s) => s.settings.theme);
  useEffect(() => {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
}

function SyncDot() {
  const sync = useSyncStatus();
  if (sync.phase === 'not-configured') return null;
  const label: Record<string, string> = {
    'signed-out': 'Not signed in',
    connecting: 'Connecting…',
    synced: 'Synced',
    saving: 'Saving…',
    offline: 'Offline — will sync later',
    error: 'Sync error',
  };
  return <span className={`sync-dot ${sync.phase}`} title={label[sync.phase]} aria-label={label[sync.phase]} />;
}

export default function App() {
  useTheme();
  const due = useStore((s) => dueCards(s).length);
  return (
    <HashRouter>
      <ScrollToTop />
      <div className="shell">
        <nav className="nav" aria-label="Main">
          <div className="brand">
            <span className="logo">{'{ }'}</span> CodePath <SyncDot />
          </div>
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end} className="nav-item">
              <span className="nav-icon" aria-hidden>{t.icon}</span>
              <span className="nav-label">{t.label}</span>
              {t.to === '/' && due > 0 && <span className="badge">{due}</span>}
            </NavLink>
          ))}
        </nav>
        <main className="main">
          <Routes>
            <Route path="/" element={<Today />} />
            <Route path="/learn" element={<Learn />} />
            <Route path="/learn/:phaseId" element={<PhaseView />} />
            <Route path="/lesson/:lessonId" element={<KeyedLesson />} />
            <Route path="/lesson/:lessonId/test" element={<KeyedTest />} />
            <Route path="/review" element={<Review />} />
            <Route path="/leetcode" element={<LeetCode />} />
            <Route path="/leetcode/p/:slug" element={<KeyedProblem />} />
            <Route path="/leetcode/session/:id" element={<SessionView />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:projectId" element={<ProjectView />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="*" element={<Today />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
}

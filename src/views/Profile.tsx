import { useState } from 'react';
import { InstallCard } from '../components/InstallCard';
import { phases } from '../content';
import { phaseProgress } from '../lib/progress';
import {
  dayKey,
  exportBackup,
  importBackup,
  resetAll,
  secretSyncEnabled,
  setSecret,
  setSecretSyncEnabled,
  streak,
  totalXp,
  update,
  useSecret,
  useStore,
  type SecretName,
  type Settings,
} from '../lib/store';
import {
  clearFirebaseConfig,
  firebaseConfigSource,
  forgetSecretsInAccount,
  getFirebaseConfig,
  resetPassword,
  saveFirebaseConfig,
  signIn,
  signOutUser,
  signUp,
  syncNow,
  useSyncStatus,
} from '../lib/sync';

const MODELS = [
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (default)' },
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (deeper, pricier)' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (fastest, cheapest)' },
];

function Account() {
  const sync = useSyncStatus();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [cfgText, setCfgText] = useState('');
  const configured = !!getFirebaseConfig();

  async function go(fn: () => Promise<void>, ok = '') {
    setBusy(true);
    setMsg('');
    try {
      await fn();
      setMsg(ok);
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(false);
  }

  if (!configured) {
    return (
      <section className="card">
        <h2>Account & sync</h2>
        <p className="muted small">
          Progress is saved on this device. To sync between your iPhone and Mac, connect your Firebase project (one-time, see
          the README). Paste the <code>firebaseConfig</code> snippet from the Firebase console:
        </p>
        <textarea
          className="input mono notes"
          rows={6}
          value={cfgText}
          placeholder={'const firebaseConfig = {\n  apiKey: "...",\n  authDomain: "...",\n  projectId: "...",\n  appId: "..."\n};'}
          onChange={(e) => setCfgText(e.target.value)}
        />
        <button
          className="btn primary"
          type="button"
          disabled={!cfgText.trim()}
          onClick={() => {
            try {
              saveFirebaseConfig(cfgText);
              location.reload();
            } catch (e) {
              setMsg(`Couldn't read that: ${(e as Error).message}`);
            }
          }}
        >
          Connect
        </button>
        {msg && <p className="small warn-text">{msg}</p>}
      </section>
    );
  }

  return (
    <section className="card">
      <h2>Account & sync</h2>
      {sync.email ? (
        <>
          <p>
            Signed in as <strong>{sync.email}</strong>
          </p>
          <p className="small muted">
            Status: {sync.phase}
            {sync.lastSync ? ` · last synced ${new Date(sync.lastSync).toLocaleTimeString()}` : ''}
            {sync.error ? ` · ${sync.error}` : ''}
          </p>
          <div className="row gap">
            <button className="btn" type="button" onClick={() => go(syncNow, 'Synced.')} disabled={busy}>Sync now</button>
            <button className="btn ghost" type="button" onClick={() => go(signOutUser)} disabled={busy}>Sign out</button>
          </div>
        </>
      ) : (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            go(() => signIn(email, password));
          }}
        >
          <p className="small muted">Sign in on each device to keep progress in sync.</p>
          <input className="input" type="email" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="row gap wrap">
            <button className="btn primary" type="submit" disabled={busy || !email || !password}>Sign in</button>
            <button className="btn" type="button" disabled={busy || !email || !password} onClick={() => go(() => signUp(email, password))}>
              Create account
            </button>
            <button
              className="btn ghost small"
              type="button"
              disabled={busy || !email}
              onClick={() => go(() => resetPassword(email), 'Password reset email sent.')}
            >
              Forgot password
            </button>
          </div>
        </form>
      )}
      {msg && <p className="small">{msg}</p>}
      <details className="small muted">
        <summary>Firebase connection</summary>
        <p>Project: {getFirebaseConfig()?.projectId}</p>
        {firebaseConfigSource() === 'device' && (
        <button
          className="btn ghost small"
          type="button"
          onClick={() => {
            if (confirm('Forget the Firebase config pasted on this device and use the built-in one? Local progress stays.')) {
              clearFirebaseConfig();
              location.reload();
            }
          }}
        >
          Use built-in project
        </button>
        )}
      </details>
    </section>
  );
}

/** Saved-secret field: shows a masked value, lets you replace or remove it. */
function SecretField(props: {
  name: SecretName;
  label: string;
  placeholder: string;
  primary?: boolean;
}) {
  const value = useSecret(props.name);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const masked = value ? `${value.slice(0, 7)}…${value.slice(-4)}` : '';

  if (value && !editing) {
    return (
      <div className="row gap center-y wrap">
        <span className="pill ok">✓ {props.label} saved</span>
        <code className="small">{masked}</code>
        <button className="btn ghost small" type="button" onClick={() => setEditing(true)}>Replace</button>
        <button
          className="btn ghost small"
          type="button"
          onClick={() => {
            if (confirm(`Remove the ${props.label.toLowerCase()} from this device${secretSyncEnabled() ? ' and your other synced devices' : ''}?`)) {
              setSecret(props.name, '');
            }
          }}
        >
          Remove
        </button>
      </div>
    );
  }
  return (
    <form
      className="row gap wrap"
      onSubmit={(e) => {
        e.preventDefault();
        if (!draft.trim()) return;
        setSecret(props.name, draft.trim());
        setDraft('');
        setEditing(false);
      }}
    >
      <input
        className="input mono grow"
        type="password"
        placeholder={props.placeholder}
        value={draft}
        autoComplete="off"
        onChange={(e) => setDraft(e.target.value)}
      />
      <button className={`btn ${props.primary ? 'primary' : ''}`} type="submit" disabled={!draft.trim()}>
        Save
      </button>
      {editing && (
        <button className="btn ghost" type="button" onClick={() => setEditing(false)}>
          Cancel
        </button>
      )}
    </form>
  );
}

function AiSettings({ settings }: { settings: Settings }) {
  const sync = useSyncStatus();
  const [syncOn, setSyncOn] = useState(secretSyncEnabled());
  const usage = useStore((st) => st.aiUsage[dayKey().slice(0, 7)]);
  const set = (patch: Partial<Settings>) => update((d) => void Object.assign(d.settings, patch, { at: Date.now() }));
  const signedIn = !!sync.email;
  const where = !syncOn
    ? 'Saved on this device only.'
    : signedIn
      ? 'Saved to your CodePath account, so every device you sign in on can use it.'
      : 'Saved on this device. Sign in (above) and it follows you to your other devices.';

  return (
    <section className="card">
      <h2>Claude AI</h2>
      <p className="small muted">
        Powers hints, LeetCode debriefs, the adaptive coach and project code reviews. Get a key at console.anthropic.com
        (billed separately from a Claude subscription; set a monthly spend limit there).
      </p>
      <SecretField name="anthropicKey" label="API key" placeholder="sk-ant-..." primary />
      <p className="small muted">{where}</p>

      <label className="small muted" htmlFor="model">Model</label>
      <select id="model" className="input select" value={settings.model} onChange={(e) => set({ model: e.target.value })}>
        {MODELS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
      </select>
      <label className="small muted" htmlFor="effort">Effort</label>
      <select id="effort" className="input select" value={settings.effort} onChange={(e) => set({ effort: e.target.value as Settings['effort'] })}>
        {(['low', 'medium', 'high', 'xhigh', 'max'] as const).map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
      <p className="small muted">
        This month: {usage ? `${usage.requests} requests, about $${usage.cost.toFixed(2)}` : 'no AI use yet'}. Sonnet 5.5 on
        high is a good default; a hint costs about a cent, a project review roughly 10–30¢.
      </p>

      <h3>GitHub (optional)</h3>
      <p className="small muted">
        Code review reads public repos without this. For a private repo, add a fine-grained token with read-only “Contents”
        access to that repo.
      </p>
      <SecretField name="githubToken" label="GitHub token" placeholder="github_pat_..." />

      <label className="check small">
        <input
          type="checkbox"
          checked={syncOn}
          onChange={async (e) => {
            const on = e.target.checked;
            if (!on && signedIn && confirm('Also remove your keys from your CodePath account? (They stay on this device.)')) {
              await forgetSecretsInAccount();
            }
            setSecretSyncEnabled(on);
            setSyncOn(on);
          }}
        />
        Sync my API key and GitHub token to my account
      </label>
      <p className="small muted">
        Synced keys live in your own Firebase project, in your user record, which only your signed-in account can read.
        They're never included in backup files.
      </p>
    </section>
  );
}

export function Profile() {
  const s = useStore((st) => st);
  const [msg, setMsg] = useState('');
  const set = (patch: Partial<Settings>) => update((d) => void Object.assign(d.settings, patch, { at: Date.now() }));

  function download() {
    const blob = new Blob([exportBackup()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `codepath-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="page">
      <h1>Profile</h1>
      <div className="stats">
        <div className="stat"><b>🔥 {streak(s)}</b><span>day streak</span></div>
        <div className="stat"><b>{totalXp(s)}</b><span>total XP</span></div>
        <div className="stat"><b>{Object.keys(s.lessons).length}</b><span>lessons</span></div>
      </div>

      <section className="card">
        <h2>Progress by phase</h2>
        {phases.filter((p) => p.lessons.length).map((p) => {
          const { done, total } = phaseProgress(s, p);
          return (
            <div key={p.id} className="phase-progress">
              <div className="row between small"><span>{p.num}. {p.title}</span><span>{done}/{total}</span></div>
              <div className="bar thin"><span style={{ width: `${(done / total) * 100}%` }} /></div>
            </div>
          );
        })}
      </section>

      <InstallCard />
      <Account />
      <AiSettings settings={s.settings} />

      <section className="card">
        <h2>Goals & look</h2>
        <label className="small muted" htmlFor="xpgoal">Daily XP goal</label>
        <select id="xpgoal" className="input select" value={s.settings.dailyXpGoal} onChange={(e) => set({ dailyXpGoal: Number(e.target.value) })}>
          {[30, 60, 100, 150].map((n) => <option key={n} value={n}>{n} XP (~{Math.round(n / 4)} min)</option>)}
        </select>
        <label className="small muted" htmlFor="lcgoal">LeetCode problems per week</label>
        <select id="lcgoal" className="input select" value={s.settings.weeklyLcGoal} onChange={(e) => set({ weeklyLcGoal: Number(e.target.value) })}>
          {[2, 3, 4, 5, 7, 10].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <label className="small muted" htmlFor="theme">Theme</label>
        <select id="theme" className="input select" value={s.settings.theme} onChange={(e) => set({ theme: e.target.value as Settings['theme'] })}>
          <option value="auto">Match device</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </section>

      <section className="card">
        <h2>Backup</h2>
        <p className="small muted">A file copy of all progress — handy even with sync (save it to iCloud Drive or OneDrive).</p>
        <div className="row gap wrap">
          <button className="btn" type="button" onClick={download}>Download backup</button>
          <label className="btn ghost">
            Restore from file
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  importBackup(await f.text());
                  setMsg('Backup restored and merged with current progress.');
                } catch (err) {
                  setMsg((err as Error).message);
                }
              }}
            />
          </label>
        </div>
        {msg && <p className="small">{msg}</p>}
        <details className="small">
          <summary className="muted">Danger zone</summary>
          <button
            className="btn danger"
            type="button"
            onClick={() => {
              if (confirm('Erase ALL progress on every synced device? This cannot be undone. Download a backup first if unsure.')) resetAll();
            }}
          >
            Reset all progress
          </button>
        </details>
      </section>
      <p className="small muted center">CodePath · your data stays yours: on this device and in your own Firebase project.</p>
    </div>
  );
}

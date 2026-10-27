import { useState } from 'react';
import { detectPlatform, isInstalled, promptInstall, useCanPrompt } from '../lib/install';

const DISMISS_KEY = 'codepath:install-dismissed';

function readDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

/** Shows how to install CodePath on this device. `dismissible` cards can be hidden for good (used on Today). */
export function InstallCard({ dismissible = false }: { dismissible?: boolean }) {
  const canPrompt = useCanPrompt();
  const [dismissed, setDismissed] = useState(readDismissed);
  if (isInstalled()) {
    return dismissible ? null : (
      <section className="card">
        <h2>Installed</h2>
        <p className="small muted">You're using the installed app. It works offline and opens from your Dock or home screen.</p>
      </section>
    );
  }
  if (dismissible && dismissed) return null;

  const platform = detectPlatform();
  const steps: Record<string, React.ReactNode> = {
    ios: (
      <>In <strong>Safari</strong>, tap <strong>Share</strong> (the square with an arrow) → <strong>Add to Home Screen</strong>.</>
    ),
    'mac-safari': (
      <>In Safari's menu bar choose <strong>File → Add to Dock</strong> (macOS Sonoma or later). CodePath then opens in its own window from the Dock and Launchpad.</>
    ),
    chromium: canPrompt ? (
      <>Click <strong>Install</strong> below. It gets its own window, Dock/taskbar icon and works offline.</>
    ) : (
      <>Click the <strong>install icon</strong> at the right end of the address bar (or the ⋮ menu → <strong>Cast, save and share → Install page as app</strong>).</>
    ),
    firefox: <>Firefox can't install web apps. Open this page in <strong>Safari</strong> (File → Add to Dock) or <strong>Chrome</strong> to install it.</>,
    other: <>Use your browser's “Install app” or “Add to Home Screen” option.</>,
  };

  return (
    <section className="card notice">
      <div className="row between center-y">
        <h3>Install CodePath</h3>
        {dismissible && (
          <button
            type="button"
            className="btn ghost small"
            aria-label="Hide"
            onClick={() => {
              try {
                localStorage.setItem(DISMISS_KEY, '1');
              } catch {
                /* ignore */
              }
              setDismissed(true);
            }}
          >
            ✕
          </button>
        )}
      </div>
      <p className="small">{steps[platform]}</p>
      {platform === 'chromium' && canPrompt && (
        <button type="button" className="btn primary" onClick={() => promptInstall()}>
          Install
        </button>
      )}
      <p className="small muted">Installed, it opens like a normal app and works offline. Sign in on each device to keep progress in sync.</p>
    </section>
  );
}

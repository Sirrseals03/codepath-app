// Cloud sync with Firebase (Auth + Firestore). Optional: the app works fully offline without it.
//
// Model: one Firestore document per user (users/{uid}) holding the whole state as JSON.
// Every change is saved locally first, then pushed (debounced). Remote changes are merged in
// with `merge()`, so working offline on two devices never loses progress.
import { useSyncExternalStore } from 'react';
import type { FirebaseApp, FirebaseOptions } from 'firebase/app';
import type { Auth, User } from 'firebase/auth';
import type { Firestore, Unsubscribe } from 'firebase/firestore';
import { firebaseConfig as builtInConfig } from '../firebaseConfig';
import {
  getSecret,
  getState,
  merge,
  normalize,
  onLocalChange,
  onSecretChange,
  replaceState,
  secretAt,
  secretSyncEnabled,
  setSecret,
  stableStringify,
  type SecretName,
  type State,
} from './store';

export type SyncPhase = 'not-configured' | 'signed-out' | 'connecting' | 'synced' | 'saving' | 'offline' | 'error';
export interface SyncStatus {
  phase: SyncPhase;
  email?: string;
  error?: string;
  lastSync?: number;
}

const CONFIG_KEY = 'codepath:firebase-config';

let status: SyncStatus = { phase: 'not-configured' };
const listeners = new Set<() => void>();
function setStatus(s: Partial<SyncStatus>) {
  status = { ...status, ...s };
  listeners.forEach((l) => l());
}
export const useSyncStatus = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
  );

/** Where the Firebase config comes from: a config pasted on this device wins, then env vars, then the built-in one. */
export function firebaseConfigSource(): 'device' | 'env' | 'built-in' | null {
  try {
    if (localStorage.getItem(CONFIG_KEY)) return 'device';
  } catch {
    /* storage unavailable */
  }
  const env = import.meta.env;
  if (env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID) return 'env';
  return builtInConfig.apiKey ? 'built-in' : null;
}

export function getFirebaseConfig(): FirebaseOptions | null {
  const source = firebaseConfigSource();
  if (source === 'device') {
    try {
      return JSON.parse(localStorage.getItem(CONFIG_KEY)!);
    } catch {
      return builtInConfig;
    }
  }
  if (source === 'env') {
    const env = import.meta.env;
    return {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    };
  }
  return source === 'built-in' ? builtInConfig : null;
}

/** Accepts the snippet from the Firebase console (`const firebaseConfig = {...}`) or plain JSON. */
export function saveFirebaseConfig(text: string) {
  const body = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  // The console snippet is a JS object literal; quote its keys so it parses as JSON.
  const json = body.replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":').replace(/,\s*}/g, '}');
  const cfg = JSON.parse(json);
  if (!cfg.apiKey || !cfg.projectId) throw new Error('Config needs at least apiKey and projectId.');
  localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
}
export function clearFirebaseConfig() {
  localStorage.removeItem(CONFIG_KEY);
}

let fb: { app: FirebaseApp; auth: Auth; db: Firestore } | null = null;
let fbMods: {
  auth: typeof import('firebase/auth');
  store: typeof import('firebase/firestore');
} | null = null;
let unsubDoc: Unsubscribe | null = null;
let pushTimer: number | undefined;
let lastRemote = '';

async function ensureFirebase() {
  if (fb) return fb;
  const cfg = getFirebaseConfig();
  if (!cfg) return null;
  const [{ initializeApp }, auth, store] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ]);
  fbMods = { auth, store };
  const app = initializeApp(cfg);
  fb = { app, auth: auth.getAuth(app), db: store.getFirestore(app) };
  return fb;
}

async function push(state: State) {
  if (!fb || !fbMods || !fb.auth.currentUser) return;
  const json = stableStringify(state);
  if (json === lastRemote) return;
  setStatus({ phase: 'saving' });
  try {
    const { doc, setDoc, serverTimestamp } = fbMods.store;
    // merge: keep other fields in the user's doc (the synced secrets live there too).
    await setDoc(doc(fb.db, 'users', fb.auth.currentUser.uid), { state: json, updatedAt: serverTimestamp() }, { merge: true });
    lastRemote = json;
    setStatus({ phase: 'synced', lastSync: Date.now(), error: undefined });
  } catch (e) {
    setStatus({ phase: navigator.onLine ? 'error' : 'offline', error: (e as Error).message });
  }
}

// ---------- account secrets: Claude API key + GitHub token ----------
// Stored in the same user document, which the Firestore rules let only this user read or write.
// The newest change wins, so setting or removing the key on one device updates the others.
const SECRET_NAMES: SecretName[] = ['anthropicKey', 'githubToken'];
type RemoteSecrets = Partial<Record<SecretName, { value: string; at: number }>>;

async function pushSecret(name: SecretName) {
  if (!fb || !fbMods || !fb.auth.currentUser || !secretSyncEnabled()) return;
  const { doc, setDoc } = fbMods.store;
  try {
    await setDoc(
      doc(fb.db, 'users', fb.auth.currentUser.uid),
      { secrets: { [name]: { value: getSecret(name), at: secretAt(name) } } },
      { merge: true },
    );
  } catch (e) {
    setStatus({ phase: navigator.onLine ? 'error' : 'offline', error: (e as Error).message });
  }
}

function reconcileSecrets(remote: RemoteSecrets | undefined) {
  if (!secretSyncEnabled()) return;
  for (const name of SECRET_NAMES) {
    const r = remote?.[name];
    const localAt = secretAt(name);
    if (r && r.at > localAt) setSecret(name, r.value, { at: r.at, fromSync: true });
    else if (localAt > (r?.at ?? 0)) pushSecret(name);
  }
}

/** Remove this account's copy of the secrets (they stay on this device). */
export async function forgetSecretsInAccount() {
  if (!fb || !fbMods || !fb.auth.currentUser) return;
  const { doc, setDoc, deleteField } = fbMods.store;
  await setDoc(doc(fb.db, 'users', fb.auth.currentUser.uid), { secrets: deleteField() }, { merge: true });
}

function schedulePush() {
  clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => push(getState()), 1500);
}

function listen(user: User) {
  if (!fb || !fbMods) return;
  const { doc, onSnapshot } = fbMods.store;
  unsubDoc?.();
  setStatus({ phase: 'connecting', email: user.email ?? undefined });
  unsubDoc = onSnapshot(
    doc(fb.db, 'users', user.uid),
    (snap) => {
      const local = getState();
      reconcileSecrets(snap.exists() ? (snap.data().secrets as RemoteSecrets | undefined) : undefined);
      if (!snap.exists() || typeof snap.data().state !== 'string') {
        push(local); // first device: upload what's here
        return;
      }
      const raw = snap.data().state as string;
      lastRemote = raw;
      const remote = normalize(JSON.parse(raw));
      const merged = merge(local, remote);
      const mergedJson = stableStringify(merged);
      if (mergedJson !== stableStringify(local)) replaceState(merged, true);
      if (mergedJson !== raw) schedulePush();
      else setStatus({ phase: 'synced', lastSync: Date.now(), error: undefined });
    },
    (err) => setStatus({ phase: 'error', error: err.message }),
  );
}

let started = false;
export async function initSync() {
  if (started) return;
  started = true;
  onLocalChange(() => {
    if (fb?.auth.currentUser) schedulePush();
  });
  onSecretChange((name, fromSync) => {
    if (!fromSync) pushSecret(name);
  });
  addEventListener('online', () => fb?.auth.currentUser && schedulePush());
  const f = await ensureFirebase().catch((e) => {
    setStatus({ phase: 'error', error: String(e) });
    return null;
  });
  if (!f || !fbMods) return setStatus({ phase: 'not-configured' });
  setStatus({ phase: 'signed-out' });
  fbMods.auth.onAuthStateChanged(f.auth, (user) => {
    if (user) listen(user);
    else {
      unsubDoc?.();
      unsubDoc = null;
      lastRemote = '';
      setStatus({ phase: 'signed-out', email: undefined });
    }
  });
}

function friendly(e: unknown): Error {
  const code = (e as { code?: string }).code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'Email or password is wrong.',
    'auth/wrong-password': 'Email or password is wrong.',
    'auth/user-not-found': 'No account with that email.',
    'auth/email-already-in-use': 'An account with that email already exists — sign in instead.',
    'auth/weak-password': 'Use at least 6 characters.',
    'auth/invalid-email': "That email address doesn't look right.",
    'auth/operation-not-allowed': 'Email/password sign-in is not enabled in your Firebase project.',
    'auth/admin-restricted-operation': 'New sign-ups are switched off for this app.',
    'auth/network-request-failed': "Can't reach the server. Check your connection.",
  };
  return new Error(map[code] ?? (e as Error).message);
}

export async function signIn(email: string, password: string) {
  const f = await ensureFirebase();
  if (!f || !fbMods) throw new Error('Cloud sync is not set up yet.');
  try {
    await fbMods.auth.signInWithEmailAndPassword(f.auth, email, password);
  } catch (e) {
    throw friendly(e);
  }
}
export async function signUp(email: string, password: string) {
  const f = await ensureFirebase();
  if (!f || !fbMods) throw new Error('Cloud sync is not set up yet.');
  try {
    await fbMods.auth.createUserWithEmailAndPassword(f.auth, email, password);
  } catch (e) {
    throw friendly(e);
  }
}
export async function resetPassword(email: string) {
  const f = await ensureFirebase();
  if (!f || !fbMods) throw new Error('Cloud sync is not set up yet.');
  try {
    await fbMods.auth.sendPasswordResetEmail(f.auth, email);
  } catch (e) {
    throw friendly(e);
  }
}
export async function signOutUser() {
  if (!fb || !fbMods) return;
  await fbMods.auth.signOut(fb.auth);
}
export const syncNow = () => push(getState());

import { Routine, UserProfile, Workout } from '../types';
import { sortWorkoutsDesc } from './analytics';
import { workoutFingerprint } from './hevyCsv';

export const SYNC_FILENAME = 'apexlift-data.json';
export const SYNC_GIST_DESCRIPTION = 'ApexLift Workout App — Private Cloud Sync Data';

export interface SyncPayload {
  schemaVersion: 1;
  updatedAt: string;
  deviceLabel?: string;
  profile: UserProfile;
  routines: Routine[];
  workouts: Workout[];
}

export interface GithubSyncConfig {
  token: string;
  gistId: string | null;
  username: string | null;
  avatarUrl: string | null;
  autoSync: boolean;
  lastSyncedAt: string | null;
}

export const DEFAULT_SYNC_CONFIG: GithubSyncConfig = {
  token: '',
  gistId: null,
  username: null,
  avatarUrl: null,
  autoSync: true,
  lastSyncedAt: null,
};

export interface GithubUserInfo {
  login: string;
  avatar_url: string;
}

interface GithubGistFile {
  filename?: string;
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

interface GithubGistResponse {
  id: string;
  description: string | null;
  html_url: string;
  updated_at: string;
  files: Record<string, GithubGistFile>;
}

function authHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token.trim()}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
  };
}

async function handleApiError(res: Response, fallback: string): Promise<never> {
  let message = fallback;
  try {
    const body = (await res.json()) as { message?: string };
    if (body?.message) message = body.message;
  } catch {
    // ignore JSON error
  }
  if (res.status === 401) {
    throw new Error('GitHub token is invalid or expired. Check your token and try again.');
  }
  if (res.status === 403) {
    throw new Error('Permission denied. Make sure your token has the "gist" permission.');
  }
  if (res.status === 404) {
    throw new Error('Sync Gist was not found on GitHub (it may have been deleted).');
  }
  throw new Error(message);
}

export async function verifyGithubToken(token: string): Promise<GithubUserInfo> {
  const res = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
    },
  });
  if (!res.ok) await handleApiError(res, 'Could not verify GitHub token.');
  return (await res.json()) as GithubUserInfo;
}

/**
 * Automatically locates an existing ApexLift secret Gist on the user's GitHub account.
 */
export async function findExistingSyncGist(token: string): Promise<string | null> {
  const res = await fetch('https://api.github.com/gists?per_page=100', {
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
    },
    cache: 'no-store',
  });
  if (!res.ok) await handleApiError(res, 'Could not list GitHub Gists.');
  const gists = (await res.json()) as GithubGistResponse[];
  const found = gists.find(
    (g) => Boolean(g.files && g.files[SYNC_FILENAME]) || g.description === SYNC_GIST_DESCRIPTION
  );
  return found ? found.id : null;
}

export async function createSyncGist(token: string, payload: SyncPayload): Promise<string> {
  const res = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      description: SYNC_GIST_DESCRIPTION,
      public: false, // always secret/private
      files: {
        [SYNC_FILENAME]: {
          content: JSON.stringify(payload, null, 2),
        },
      },
    }),
  });
  if (!res.ok) await handleApiError(res, 'Failed to create secret GitHub Gist.');
  const created = (await res.json()) as GithubGistResponse;
  return created.id;
}

export async function pushSyncPayload(token: string, gistId: string, payload: SyncPayload): Promise<void> {
  const res = await fetch(`https://api.github.com/gists/${gistId}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({
      description: SYNC_GIST_DESCRIPTION,
      files: {
        [SYNC_FILENAME]: {
          content: JSON.stringify(payload, null, 2),
        },
      },
    }),
  });
  if (!res.ok) await handleApiError(res, 'Failed to push workout data to GitHub.');
}

export async function pullSyncPayload(token: string, gistId: string): Promise<SyncPayload | null> {
  const res = await fetch(`https://api.github.com/gists/${gistId}`, {
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: 'application/vnd.github+json',
    },
    cache: 'no-store',
  });
  if (!res.ok) await handleApiError(res, 'Failed to pull workout data from GitHub.');
  const gist = (await res.json()) as GithubGistResponse;
  const file = gist.files?.[SYNC_FILENAME];
  if (!file) return null;

  let raw = file.content ?? '';
  // GitHub truncates inline file content above ~1MB; fetch raw_url when needed
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url, { cache: 'no-store' });
    if (!rawRes.ok) throw new Error('Failed to download full sync payload from GitHub.');
    raw = await rawRes.text();
  }
  if (!raw.trim()) return null;

  const parsed = JSON.parse(raw) as Partial<SyncPayload>;
  if (!Array.isArray(parsed.workouts)) return null;

  return {
    schemaVersion: 1,
    updatedAt: parsed.updatedAt ?? gist.updated_at ?? new Date().toISOString(),
    deviceLabel: parsed.deviceLabel,
    profile: parsed.profile as UserProfile,
    routines: Array.isArray(parsed.routines) ? parsed.routines : [],
    workouts: sortWorkoutsDesc(parsed.workouts),
  };
}

/**
 * Merges two workout arrays cleanly without duplicating sessions (matches by workout fingerprint).
 */
export function mergeWorkouts(local: Workout[], remote: Workout[]): Workout[] {
  const byKey = new Map<string, Workout>();
  for (const w of remote) {
    byKey.set(workoutFingerprint(w), w);
  }
  for (const w of local) {
    const key = workoutFingerprint(w);
    if (!byKey.has(key)) {
      byKey.set(key, w);
    }
  }
  return sortWorkoutsDesc([...byKey.values()]);
}

export function mergeRoutines(local: Routine[], remote: Routine[]): Routine[] {
  const byId = new Map<string, Routine>();
  for (const r of remote) byId.set(r.id, r);
  for (const r of local) {
    const existing = byId.get(r.id);
    if (!existing || new Date(r.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()) {
      byId.set(r.id, r);
    }
  }
  return [...byId.values()].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function detectDeviceLabel(): string {
  const ua = navigator.userAgent;
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua)) return 'iPad';
  if (/Android/i.test(ua)) return 'Android';
  if (/Mac/i.test(ua)) return 'Mac';
  if (/Win/i.test(ua)) return 'Windows PC';
  return 'Browser';
}

export const GITHUB_CREATE_TOKEN_URL =
  'https://github.com/settings/tokens/new?scopes=gist&description=ApexLift%20Cloud%20Sync';

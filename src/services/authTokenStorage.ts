export interface StoredAuthTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
}

export const authTokenStorageKey = 'tuteclass.auth.tokens';
export const authRefreshLockStorageKey = 'tuteclass.auth.refresh-lock';
export const explicitLogoutStorageKey = 'tuteclass.auth.explicit-logout';
const legacyAuthTokenStorageKey = authTokenStorageKey;

function isStoredAuthTokens(value: unknown): value is StoredAuthTokens {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<StoredAuthTokens>;
  return typeof candidate.accessToken === 'string'
    && candidate.accessToken.length > 0
    && typeof candidate.refreshToken === 'string'
    && candidate.refreshToken.length > 0
    && typeof candidate.accessTokenExpiresAt === 'string'
    && !Number.isNaN(Date.parse(candidate.accessTokenExpiresAt))
    && typeof candidate.refreshTokenExpiresAt === 'string'
    && !Number.isNaN(Date.parse(candidate.refreshTokenExpiresAt));
}

export function readAuthTokens(): StoredAuthTokens | null {
  try {
    const localTokens = readTokens(window.localStorage);
    if (localTokens) return localTokens;

    const legacyTokens = readTokens(window.sessionStorage);
    if (legacyTokens) {
      window.localStorage.setItem(authTokenStorageKey, JSON.stringify(legacyTokens));
      window.sessionStorage.removeItem(legacyAuthTokenStorageKey);
      return legacyTokens;
    }

    return null;
  } catch {
    return null;
  }
}

export function writeAuthTokens(tokens: StoredAuthTokens | null) {
  try {
    if (tokens) {
      window.localStorage.setItem(authTokenStorageKey, JSON.stringify(tokens));
      window.sessionStorage.removeItem(legacyAuthTokenStorageKey);
    } else {
      window.localStorage.removeItem(authTokenStorageKey);
      window.sessionStorage.removeItem(legacyAuthTokenStorageKey);
    }
  } catch {
    // Storage can be unavailable in hardened/private browser contexts.
  }
}

export function clearAuthTokens() {
  writeAuthTokens(null);
}

/** Marks an intentional logout in this tab without storing user or token data. */
export function markExplicitLogout() {
  try {
    window.sessionStorage.setItem(explicitLogoutStorageKey, '1');
  } catch {
    // Storage can be unavailable in hardened/private browser contexts.
  }
}

export function hasExplicitLogoutMarker() {
  try {
    return window.sessionStorage.getItem(explicitLogoutStorageKey) === '1';
  } catch {
    return false;
  }
}

export function clearExplicitLogoutMarker() {
  try {
    window.sessionStorage.removeItem(explicitLogoutStorageKey);
  } catch {
    // Storage can be unavailable in hardened/private browser contexts.
  }
}

export function tryAcquireAuthRefreshLock(ownerId: string, ttlMs = 15_000) {
  try {
    const now = Date.now();
    const current = readRefreshLock();
    if (current && current.ownerId !== ownerId && current.expiresAt > now) return false;

    window.localStorage.setItem(authRefreshLockStorageKey, JSON.stringify({ ownerId, expiresAt: now + ttlMs }));
    return readRefreshLock()?.ownerId === ownerId;
  } catch {
    return true;
  }
}

export function releaseAuthRefreshLock(ownerId: string) {
  try {
    if (readRefreshLock()?.ownerId === ownerId) window.localStorage.removeItem(authRefreshLockStorageKey);
  } catch {
    // Storage can be unavailable in hardened/private browser contexts.
  }
}

export function waitForAuthTokenUpdate(previousRefreshToken: string, timeoutMs = 15_000): Promise<StoredAuthTokens | null> {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const intervalId = window.setInterval(() => {
      const tokens = readAuthTokens();
      if (tokens && tokens.refreshToken !== previousRefreshToken) finish(tokens);
      else if (Date.now() - startedAt >= timeoutMs) finish(null);
    }, 100);

    const finish = (tokens: StoredAuthTokens | null) => {
      window.clearInterval(intervalId);
      resolve(tokens);
    };
  });
}

function readTokens(storage: Storage): StoredAuthTokens | null {
  const raw = storage.getItem(authTokenStorageKey);
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    if (isStoredAuthTokens(parsed)) return parsed;
  } catch {
    // Invalid persisted data is removed below.
  }

  storage.removeItem(authTokenStorageKey);
  return null;
}

function readRefreshLock(): { ownerId: string; expiresAt: number } | null {
  const raw = window.localStorage.getItem(authRefreshLockStorageKey);
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return null;
    const candidate = value as { ownerId?: unknown; expiresAt?: unknown };
    if (typeof candidate.ownerId === 'string' && typeof candidate.expiresAt === 'number') return candidate as { ownerId: string; expiresAt: number };
  } catch {
    // Invalid persisted data is removed below.
  }
  window.localStorage.removeItem(authRefreshLockStorageKey);
  return null;
}


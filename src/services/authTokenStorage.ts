export interface StoredAuthTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
}

const authTokenStorageKey = 'tuteclass.auth.tokens';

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
    const raw = window.sessionStorage.getItem(authTokenStorageKey);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredAuthTokens(parsed)) {
      window.sessionStorage.removeItem(authTokenStorageKey);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeAuthTokens(tokens: StoredAuthTokens | null) {
  try {
    if (tokens) {
      window.sessionStorage.setItem(authTokenStorageKey, JSON.stringify(tokens));
    } else {
      window.sessionStorage.removeItem(authTokenStorageKey);
    }
  } catch {
    // Storage can be unavailable in hardened/private browser contexts.
  }
}

export function clearAuthTokens() {
  writeAuthTokens(null);
}


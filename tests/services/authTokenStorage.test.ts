import { beforeEach, describe, expect, it } from 'vitest';
import {
  authTokenStorageKey,
  clearExplicitLogoutMarker,
  clearAuthTokens,
  explicitLogoutStorageKey,
  hasExplicitLogoutMarker,
  markExplicitLogout,
  readAuthTokens,
  releaseAuthRefreshLock,
  tryAcquireAuthRefreshLock,
  writeAuthTokens,
} from '../../src/services/authTokenStorage';

const tokens = {
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  accessTokenExpiresAt: '2099-01-01T00:00:00.000Z',
  refreshTokenExpiresAt: '2099-01-02T00:00:00.000Z',
};

describe('authTokenStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('lưu token tại localStorage để các tab cùng origin đọc được', () => {
    writeAuthTokens(tokens);

    expect(window.localStorage.getItem(authTokenStorageKey)).toContain('access-token');
    expect(window.sessionStorage.getItem(authTokenStorageKey)).toBeNull();
    expect(readAuthTokens()).toEqual(tokens);
  });

  it('migrate token hợp lệ từ sessionStorage cũ một lần', () => {
    window.sessionStorage.setItem(authTokenStorageKey, JSON.stringify(tokens));

    expect(readAuthTokens()).toEqual(tokens);
    expect(window.localStorage.getItem(authTokenStorageKey)).toContain('refresh-token');
    expect(window.sessionStorage.getItem(authTokenStorageKey)).toBeNull();
  });

  it('xóa token ở cả localStorage và sessionStorage', () => {
    window.localStorage.setItem(authTokenStorageKey, JSON.stringify(tokens));
    window.sessionStorage.setItem(authTokenStorageKey, JSON.stringify(tokens));

    clearAuthTokens();

    expect(window.localStorage.getItem(authTokenStorageKey)).toBeNull();
    expect(window.sessionStorage.getItem(authTokenStorageKey)).toBeNull();
  });

  it('chỉ cho một tab sở hữu refresh lock tại một thời điểm', () => {
    expect(tryAcquireAuthRefreshLock('tab-a')).toBe(true);
    expect(tryAcquireAuthRefreshLock('tab-b')).toBe(false);

    releaseAuthRefreshLock('tab-a');

    expect(tryAcquireAuthRefreshLock('tab-b')).toBe(true);
  });

  it('marks an explicit logout in this tab only and can consume the marker', () => {
    markExplicitLogout();

    expect(hasExplicitLogoutMarker()).toBe(true);
    expect(window.sessionStorage.getItem(explicitLogoutStorageKey)).toBe('1');
    expect(window.localStorage.getItem(explicitLogoutStorageKey)).toBeNull();

    clearExplicitLogoutMarker();
    expect(hasExplicitLogoutMarker()).toBe(false);
  });
});

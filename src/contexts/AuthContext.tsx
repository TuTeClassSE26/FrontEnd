import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { login as loginRequest } from '../features/auth/services/authLoginService';
import { getCurrentSession, logout as logoutRequest } from '../features/auth/services/authSessionService';
import type { AuthenticatedLoginResult, LoginInput, SessionUser } from '../features/auth/types';
import { authTokenStorageKey } from '../services/authTokenStorage';
import { dashboardPath } from '../shared/constants/routes';

interface AuthContextValue {
  user: SessionUser | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (input: LoginInput) => Promise<AuthenticatedLoginResult>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<SessionUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [user, setUser] = useState<SessionUser | null>(null);
  const userRef = useRef<SessionUser | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const refreshSession = useCallback(async () => {
    const currentUser = await getCurrentSession();
    setUser(currentUser);
    return currentUser;
  }, []);

  useEffect(() => {
    void refreshSession().catch(() => setUser(null)).finally(() => setIsInitializing(false));
  }, [refreshSession]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      queryClient.clear();
    };
    window.addEventListener('tuteclass:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('tuteclass:unauthorized', handleUnauthorized);
  }, [queryClient]);

  useEffect(() => {
    const handleSessionStorageChange = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage || event.key !== authTokenStorageKey) return;

      queryClient.clear();
      if (event.newValue === null) {
        setUser(null);
        navigate('/', { replace: true });
        return;
      }

      void getCurrentSession()
        .then((currentUser) => {
          if (!currentUser) {
            setUser(null);
            navigate('/', { replace: true });
            return;
          }

          const previousUser = userRef.current;
          setUser(currentUser);
          if (previousUser && (previousUser.id !== currentUser.id || previousUser.role !== currentUser.role)) {
            navigate(dashboardPath(currentUser.role), { replace: true });
          }
        })
        .catch(() => {
          setUser(null);
          navigate('/', { replace: true });
        });
    };

    window.addEventListener('storage', handleSessionStorageChange);
    return () => window.removeEventListener('storage', handleSessionStorageChange);
  }, [navigate, queryClient]);

  const login = useCallback(async (input: LoginInput) => {
    const loginResult = await loginRequest(input);
    setUser(loginResult.user);

    // Immediately fetch full profile so avatarUrl & full user details load without page reload
    try {
      const fullUser = await getCurrentSession();
      if (fullUser) {
        setUser(fullUser);
      }
    } catch {
      // Ignore network fallback
    }

    return loginResult;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      queryClient.clear();
      setUser(null);
    }
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    isAuthenticated: user !== null,
    isInitializing,
    login,
    logout,
    refreshSession,
  }), [isInitializing, login, logout, refreshSession, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.');
  }

  return context;
}

export function useOptionalAuth() {
  return useContext(AuthContext);
}

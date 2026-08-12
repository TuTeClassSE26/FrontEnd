import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { login as loginRequest } from '../features/auth/services/authLoginService';
import { getCurrentSession, logout as logoutRequest } from '../features/auth/services/authSessionService';
import type { LoginInput, SessionUser } from '../features/auth/types';

interface AuthContextValue {
  user: SessionUser | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (input: LoginInput) => Promise<SessionUser>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<SessionUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<SessionUser | null>(null);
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
    const handleUnauthorized = () => {
      setUser(null);
      queryClient.clear();
    };
    window.addEventListener('tuteclass:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('tuteclass:unauthorized', handleUnauthorized);
  }, [queryClient]);

  const login = useCallback(async (input: LoginInput) => {
    const authenticatedUser = await loginRequest(input);
    setUser(authenticatedUser);

    // Immediately fetch full profile so avatarUrl & full user details load without page reload
    try {
      const fullUser = await getCurrentSession();
      if (fullUser) {
        setUser(fullUser);
        return fullUser;
      }
    } catch {
      // Ignore network fallback
    }

    return authenticatedUser;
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

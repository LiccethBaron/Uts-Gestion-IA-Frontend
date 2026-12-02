'use client';

import { useState, useCallback, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { ApiError } from '../services/apiClient';
import {
  authService,
  AUTH_CHANGE_EVENT,
  TOKEN_KEY,
  USER_KEY,
  isTokenExpired,
} from '../services/authService';
import type { User, LoginCredentials } from '../types/auth.types';

interface AuthSnapshot {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
}

const SERVER_SNAPSHOT: AuthSnapshot = {
  user: null,
  token: null,
  isAuthenticated: false,
  isHydrated: false,
};

let cachedEffectiveToken: string | null = null;
let cachedRawUser: string | null = null;
let cachedSnapshot: AuthSnapshot | null = null;

function getAuthSnapshot(): AuthSnapshot {
  const rawToken = localStorage.getItem(TOKEN_KEY);
  const rawUser = localStorage.getItem(USER_KEY);
  const effectiveToken = rawToken && !isTokenExpired(rawToken) ? rawToken : null;

  if (
    cachedSnapshot !== null &&
    effectiveToken === cachedEffectiveToken &&
    rawUser === cachedRawUser
  ) {
    return cachedSnapshot;
  }

  cachedEffectiveToken = effectiveToken;
  cachedRawUser = rawUser;

  let parsedUser: User | null = null;
  if (effectiveToken && rawUser) {
    try {
      parsedUser = JSON.parse(rawUser) as User;
    } catch {
      parsedUser = null;
    }
  }

  cachedSnapshot = {
    user: parsedUser,
    token: effectiveToken,
    isAuthenticated: Boolean(effectiveToken && parsedUser),
    isHydrated: true,
  };

  return cachedSnapshot;
}

function getServerAuthSnapshot(): AuthSnapshot {
  return SERVER_SNAPSHOT;
}

function subscribeAuth(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener(AUTH_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(AUTH_CHANGE_EVENT, callback);
  };
}

export function useAuth() {
  const router = useRouter();
  const snapshot = useSyncExternalStore(
    subscribeAuth,
    getAuthSnapshot,
    getServerAuthSnapshot
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorStatus, setAuthErrorStatus] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearError = useCallback(() => {
    setAuthError(null);
    setAuthErrorStatus(null);
    setFieldErrors({});
  }, []);

  const login = useCallback(async (credentials: LoginCredentials): Promise<boolean> => {
    setIsSubmitting(true);
    setAuthError(null);
    setAuthErrorStatus(null);
    setFieldErrors({});
    try {
      const response = await authService.login(credentials);
      if (response.success && response.token && response.user) {
        return true;
      }
      setAuthError(response.message || 'Respuesta inválida del servidor de autenticación.');
      setAuthErrorStatus(500);
      return false;
    } catch (err) {
      if (err instanceof ApiError) {
        setAuthError(err.message);
        setAuthErrorStatus(err.status);
        setFieldErrors(err.fieldErrors);
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Error inesperado durante el inicio de sesión.'
        );
        setAuthErrorStatus(0);
      }
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const logout = useCallback(
    (reason: 'manual' | 'session_expired' = 'manual') => {
      authService.logout();
      router.replace(reason === 'session_expired' ? '/login?reason=session_expired' : '/login');
    },
    [router]
  );

  const verifySession = useCallback(async (): Promise<User | null> => {
    try {
      return await authService.getMe();
    } catch {
      return null;
    }
  }, []);

  const isAdmin = snapshot.user?.rol === 'ADMINISTRADOR';
  const isSubAdmin = snapshot.user?.rol === 'SUBADMINISTRADOR';

  return {
    user: snapshot.user,
    token: snapshot.token,
    isAuthenticated: snapshot.isAuthenticated,
    isHydrated: snapshot.isHydrated,
    isLoading: !snapshot.isHydrated || isSubmitting,
    isSubmitting,
    authError,
    authErrorStatus,
    fieldErrors,
    clearError,
    login,
    logout,
    verifySession,
    isAdmin,
    isSubAdmin,
  };
}

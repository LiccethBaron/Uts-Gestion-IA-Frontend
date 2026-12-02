import { apiClient, ApiError } from './apiClient';
import type { LoginCredentials, LoginResponse, MeResponse, User } from '../types/auth.types';

export const TOKEN_KEY = 'uts_auth_token';
export const USER_KEY = 'uts_auth_user';
export const AUTH_CHANGE_EVENT = 'uts-auth-change';

function notifyAuthChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}

interface JwtPayloadShape {
  exp?: unknown;
}

function parseJwtPayload(token: string): JwtPayloadShape | null {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) return null;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const binary =
      typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('binary');
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const jsonText = new TextDecoder().decode(bytes);
    const parsed: unknown = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as JwtPayloadShape;
  } catch {
    return null;
  }
}

/**
 * Decodifica el claim `exp` (segundos epoch) de un JWT estándar de 3 segmentos.
 */
export function decodeJwtExp(token: string): number | null {
  const payload = parseJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return null;
  return payload.exp;
}

/**
 * Verifica localmente si un token JWT está malformado o expirado.
 */
export function isTokenExpired(token: string): boolean {
  const payload = parseJwtPayload(token);
  if (!payload) return true;
  if (typeof payload.exp !== 'number') return false;
  return payload.exp * 1000 <= Date.now();
}

export interface LoginResult {
  success: boolean;
  token?: string;
  user?: User;
  message?: string;
}

/**
 * Servicio de autenticación y sesión administrativa (CU05, CU06).
 */
export const authService = {
  /**
   * Inicia sesión con credenciales de administrador o subadministrador (CU05).
   * Soporta respuestas envueltas en `data: { token, user }` y respuestas planas.
   */
  async login(credentials: LoginCredentials): Promise<LoginResult> {
    const payload: LoginCredentials = {
      email: credentials.email.trim().toLowerCase(),
      password: credentials.password,
    };

    const response = await apiClient.post<LoginResponse>('/auth/login', payload);
    const token = response.data?.token ?? response.token;
    const rawUser = response.data?.user ?? response.user;

    if (response.success && token && rawUser) {
      const normalizedUser: User = {
        ...rawUser,
        estadoActivo: rawUser.estadoActivo ?? true,
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(USER_KEY, JSON.stringify(normalizedUser));
        notifyAuthChange();
      }
      return {
        success: true,
        token,
        user: normalizedUser,
        message: response.message,
      };
    }

    return {
      success: false,
      message: response.message || 'No se recibió el token de sesión del servidor.',
    };
  },

  /**
   * Valida la sesión activa contra el backend y sincroniza rol/estado del perfil.
   */
  async getMe(): Promise<User> {
    try {
      const response = await apiClient.get<MeResponse>('/auth/me');
      if (response.success && response.data && typeof window !== 'undefined') {
        const serialized = JSON.stringify(response.data);
        if (localStorage.getItem(USER_KEY) !== serialized) {
          localStorage.setItem(USER_KEY, serialized);
          notifyAuthChange();
        }
      }
      return response.data;
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        authService.logout();
      }
      throw error;
    }
  },

  /**
   * Cierra sesión y purga tokens almacenados.
   */
  logout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      notifyAuthChange();
    }
  },

  /**
   * Devuelve el token JWT vigente o limpia la sesión si expiró.
   */
  getToken(): string | null {
    if (typeof window === 'undefined') return null;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    if (isTokenExpired(token)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      notifyAuthChange();
      return null;
    }
    return token;
  },

  /**
   * Obtiene el usuario autenticado desde el almacenamiento local.
   */
  getCurrentUser(): User | null {
    if (typeof window === 'undefined') return null;
    if (!this.getToken()) return null;
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  },

  /**
   * Verifica si existe un token de autenticación activo y no expirado.
   */
  isAuthenticated(): boolean {
    return Boolean(this.getToken());
  },
};

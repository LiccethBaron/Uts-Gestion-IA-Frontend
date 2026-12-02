'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../../hooks/useAuth';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeReturnTo(raw: string | null): string {
  if (raw && raw.startsWith('/admin') && !raw.startsWith('//')) {
    return raw;
  }
  return '/admin/dashboard';
}

function LoginCardSkeleton() {
  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm animate-pulse space-y-5">
        <div className="w-12 h-12 mx-auto rounded-xl bg-slate-200" />
        <div className="h-5 w-44 mx-auto rounded bg-slate-200" />
        <div className="h-3 w-64 mx-auto rounded bg-slate-100" />
        <div className="space-y-3 pt-2">
          <div className="h-10 rounded-lg bg-slate-100" />
          <div className="h-10 rounded-lg bg-slate-100" />
          <div className="h-10 rounded-lg bg-slate-200" />
        </div>
      </div>
    </main>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    login,
    isHydrated,
    isAuthenticated,
    isSubmitting,
    authError,
    authErrorStatus,
    fieldErrors,
    clearError,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  const reason = searchParams.get('reason');
  const safeReturnTo = sanitizeReturnTo(searchParams.get('returnTo'));

  useEffect(() => {
    if (isHydrated && isAuthenticated) {
      router.replace(safeReturnTo);
    }
  }, [isHydrated, isAuthenticated, router, safeReturnTo]);

  const handlePasswordKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClientError(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setClientError('Ingresa un correo electrónico institucional válido.');
      return;
    }
    if (password.length < 6) {
      setClientError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    const ok = await login({ email: normalizedEmail, password });
    if (ok) {
      router.replace(safeReturnTo);
    }
  };

  const activeError = clientError || authError;
  const isRateLimited = !clientError && authErrorStatus === 429;
  const isNetworkError = !clientError && (authErrorStatus === 0 || authErrorStatus === 408);

  if (isHydrated && isAuthenticated) {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="text-center" role="status" aria-live="polite">
          <div className="w-8 h-8 mx-auto border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs text-slate-600">Redirigiendo al panel administrativo...</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#E2E7DC] bg-white shadow-sm overflow-hidden">
        <div className="h-1.5 w-full bg-[#C3D730]" aria-hidden="true" />
        <div className="p-8">
          {/* Encabezado institucional */}
          <div className="text-center mb-6">
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#121513] text-[#C3D730] font-black flex items-center justify-center text-lg tracking-wider shadow-xs border-b-2 border-[#C3D730]">
              UTS
            </div>
            <h1 className="mt-4 text-xl font-extrabold text-[#121513] tracking-tight">
              Acceso Administrativo
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Ingresa con tu correo institucional para continuar.
            </p>
          </div>

        {/* Aviso de sesión expirada */}
        {reason === 'session_expired' && !activeError && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 rounded-lg border border-blue-200 bg-blue-50/80 p-3 text-xs text-blue-900"
          >
            Tu sesión administrativa expiró o fue cerrada por seguridad. Inicia sesión nuevamente.
          </div>
        )}

        {/* Alertas de error diferenciadas */}
        {activeError && (
          <div
            role="alert"
            aria-live="polite"
            className={`mb-4 rounded-lg border p-3 text-xs ${
              isRateLimited
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : isNetworkError
                  ? 'border-orange-300 bg-orange-50 text-orange-900'
                  : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            <p className="font-semibold">
              {isRateLimited
                ? 'Acceso bloqueado temporalmente'
                : isNetworkError
                  ? 'Sin conexión con el servidor'
                  : 'No fue posible iniciar sesión'}
            </p>
            <p className="mt-0.5">{activeError}</p>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1">
              Correo Institucional
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              autoFocus
              disabled={isSubmitting}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (clientError) setClientError(null);
                if (authError) clearError();
              }}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              placeholder="admin@correo.uts.edu.co"
              className={`w-full rounded-lg border px-3.5 py-2.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:bg-slate-50 disabled:text-slate-500 ${
                fieldErrors.email
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
                  : 'border-slate-300 focus:border-emerald-600 focus:ring-emerald-600'
              }`}
            />
            {fieldErrors.email && (
              <p id="login-email-error" className="mt-1 text-[11px] text-red-600">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold text-slate-700 mb-1">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                disabled={isSubmitting}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (clientError) setClientError(null);
                  if (authError) clearError();
                }}
                onKeyDown={handlePasswordKeyEvent}
                onKeyUp={handlePasswordKeyEvent}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                placeholder="••••••••"
                className={`w-full rounded-lg border pl-3.5 pr-10 py-2.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:bg-slate-50 disabled:text-slate-500 ${
                  fieldErrors.password
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
                    : 'border-slate-300 focus:border-emerald-600 focus:ring-emerald-600'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700 focus:outline-none focus:text-emerald-700"
              >
                {showPassword ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                    />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                    />
                  </svg>
                )}
              </button>
            </div>
            {capsLockOn && (
              <p className="mt-1 text-[11px] font-medium text-amber-700" role="status">
                Aviso: la tecla Bloq Mayús está activada.
              </p>
            )}
            {fieldErrors.password && (
              <p id="login-password-error" className="mt-1 text-[11px] text-red-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#B2C622] bg-[#C3D730] py-2.5 text-xs font-extrabold text-[#121513] shadow-xs transition hover:bg-[#B2C622] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#006837] focus:ring-offset-1"
          >
            {isSubmitting && (
              <span
                className="h-3.5 w-3.5 border-2 border-[#121513] border-t-transparent rounded-full animate-spin"
                aria-hidden="true"
              />
            )}
            <span>{isSubmitting ? 'Autenticando...' : 'Iniciar Sesión'}</span>
          </button>
        </form>

        <div className="mt-6 border-t border-[#ECEFE8] pt-4 text-center">
          <Link
            href="/search"
            className="text-xs text-slate-500 hover:text-[#006837] font-medium transition focus:outline-none focus:underline"
          >
            ← Volver al buscador público
          </Link>
        </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginCardSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}

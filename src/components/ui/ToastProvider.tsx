'use client';

import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

export type ToastVariant = 'success' | 'warning' | 'error' | 'info';

export interface ToastOptions {
  type?: ToastVariant;
  message: string;
  title?: string;
  durationMs?: number;
}

export interface ToastItem {
  id: string;
  type: ToastVariant;
  message: string;
  title?: string;
  durationMs: number;
}

export interface ToastContextValue {
  showToast: (options: ToastOptions) => string;
  success: (message: string, options?: { title?: string; durationMs?: number }) => string;
  warning: (message: string, options?: { title?: string; durationMs?: number }) => string;
  error: (message: string, options?: { title?: string; durationMs?: number }) => string;
  info: (message: string, options?: { title?: string; durationMs?: number }) => string;
  dismissToast: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

const MAX_VISIBLE_TOASTS =10;

const DEFAULT_DURATION_BY_TYPE: Record<ToastVariant, number> = {
  success: 4500,
  info: 4500,
  warning: 6000,
  error: 6500,
};

const VARIANT_STYLES: Record<
  ToastVariant,
  {
    container: string;
    iconWrapper: string;
    progressBar: string;
    defaultTitle: string;
  }
> = {
  success: {
    container: 'border-[#C9DA5B] bg-white text-[#121513]',
    iconWrapper: 'bg-[#F4F8D3] text-[#006837] border border-[#D2DF72]',
    progressBar: 'bg-[#006837]',
    defaultTitle: 'Operación completada',
  },
  warning: {
    container: 'border-amber-300 bg-white text-[#121513]',
    iconWrapper: 'bg-amber-50 text-amber-700 border border-amber-200',
    progressBar: 'bg-amber-500',
    defaultTitle: 'Atención',
  },
  error: {
    container: 'border-red-300 bg-white text-[#121513]',
    iconWrapper: 'bg-red-50 text-red-700 border border-red-200',
    progressBar: 'bg-red-600',
    defaultTitle: 'Error',
  },
  info: {
    container: 'border-blue-300 bg-white text-[#121513]',
    iconWrapper: 'bg-blue-50 text-blue-700 border border-blue-200',
    progressBar: 'bg-blue-600',
    defaultTitle: 'Información',
  },
};

interface ToastCardProps {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}

const ToastCard: React.FC<ToastCardProps> = ({ toast, onDismiss }) => {
  const [isPaused, setIsPaused] = useState(false);
  const remainingRef = useRef<number>(toast.durationMs);
  const startedAtRef = useRef<number>(0);

  useEffect(() => {
    if (isPaused) return;

    startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, Math.max(0, remainingRef.current));

    return () => {
      window.clearTimeout(timer);
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    };
  }, [isPaused, onDismiss, toast.id]);

  const styles = VARIANT_STYLES[toast.type];

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className={`pointer-events-auto relative overflow-hidden rounded-xl border shadow-lg shadow-slate-900/10 animate-toast-in ${styles.container}`}
    >
      <div className="flex items-start gap-3 px-3.5 py-3">
        <div
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${styles.iconWrapper}`}
          aria-hidden="true"
        >
          {toast.type === 'success' && (
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.3}
                d="M5 13l4 4L19 7"
              />
            </svg>
          )}
          {toast.type === 'warning' && (
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.2}
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
              />
            </svg>
          )}
          {toast.type === 'error' && (
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          )}
          {toast.type === 'info' && (
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          )}
        </div>

        <div className="min-w-0 flex-1">
          {toast.title && (
            <p className="text-xs font-bold text-[#121513] leading-tight">{toast.title}</p>
          )}
          <p
            className={`text-xs text-slate-700 leading-relaxed break-words ${
              toast.title ? 'mt-0.5' : 'font-medium text-[#121513]'
            }`}
          >
            {toast.message}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Cerrar notificación"
          className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition focus:outline-none focus:ring-2 focus:ring-[#006837]"
        >
          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      {/* Barra de tiempo restante */}
      <div className="h-1 w-full bg-slate-100">
        <div
          className={`h-full w-full animate-toast-progress ${styles.progressBar}`}
          style={{
            animationDuration: `${toast.durationMs}ms`,
            animationPlayState: isPaused ? 'paused' : 'running',
          }}
        />
      </div>
    </div>
  );
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counterRef = useRef<number>(0);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((options: ToastOptions): string => {
    counterRef.current += 1;
    const type: ToastVariant = options.type ?? 'info';
    const id = `toast-${Date.now()}-${counterRef.current}`;
    const durationMs = options.durationMs ?? DEFAULT_DURATION_BY_TYPE[type];

    const nextToast: ToastItem = {
      id,
      type,
      message: options.message,
      title: options.title,
      durationMs,
    };

    setToasts((prev) => [...prev.slice(-(MAX_VISIBLE_TOASTS - 1)), nextToast]);
    return id;
  }, []);

  const success = useCallback(
    (message: string, options?: { title?: string; durationMs?: number }) =>
      showToast({ type: 'success', message, ...options }),
    [showToast]
  );

  const warning = useCallback(
    (message: string, options?: { title?: string; durationMs?: number }) =>
      showToast({ type: 'warning', message, ...options }),
    [showToast]
  );

  const error = useCallback(
    (message: string, options?: { title?: string; durationMs?: number }) =>
      showToast({ type: 'error', message, ...options }),
    [showToast]
  );

  const info = useCallback(
    (message: string, options?: { title?: string; durationMs?: number }) =>
      showToast({ type: 'info', message, ...options }),
    [showToast]
  );

  const contextValue = useMemo<ToastContextValue>(
    () => ({
      showToast,
      success,
      warning,
      error,
      info,
      dismissToast,
    }),
    [showToast, success, warning, error, info, dismissToast]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      {/* Contenedor flotante global de Toasts */}
      <div
        aria-label="Notificaciones"
        className="pointer-events-none fixed top-4 right-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
      >
        {toasts.map((item) => (
          <ToastCard key={item.id} toast={item} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

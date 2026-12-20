'use client';

import React, { useEffect, useRef, useState } from 'react';

interface CopyablePathProps {
  path: string;
  labelPrefix?: string;
  wrap?: boolean;
  className?: string;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continuar con fallback clásico si el navegador restringe Clipboard API
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Muestra la ruta de un documento y permite copiarla completa al portapapeles con un clic.
 */
export const CopyablePath: React.FC<CopyablePathProps> = ({
  path,
  labelPrefix,
  wrap = false,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const ok = await copyTextToClipboard(path);
    if (!ok) return;

    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 1800);
  };

  return (
    <button
      type="button"
      onClick={(e) => void handleCopy(e)}
      title={copied ? '¡Ruta copiada al portapapeles!' : `Clic para copiar ruta: ${path}`}
      aria-label={`Copiar ruta del documento: ${path}`}
      className={`group inline-flex items-center gap-1 max-w-full rounded px-1 -mx-1 py-0.5 text-left transition hover:bg-emerald-50 hover:text-emerald-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer ${className}`}
    >
      {labelPrefix && (
        <strong className="text-slate-700 group-hover:text-emerald-800 shrink-0 font-semibold">
          {labelPrefix}
        </strong>
      )}

      <span className={wrap ? 'break-all' : 'truncate'}>{path}</span>

      {copied ? (
        <span
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1.5 py-0.25 text-[10px] font-sans font-semibold text-emerald-800 shrink-0"
        >
          <svg
            className="w-2.5 h-2.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.5}
              d="M5 13l4 4L19 7"
            />
          </svg>
          <span>Copiado</span>
        </span>
      ) : (
        <svg
          className="w-3 h-3 shrink-0 opacity-45 group-hover:opacity-100 text-slate-400 group-hover:text-emerald-700 transition-opacity"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
          />
        </svg>
      )}
    </button>
  );
};

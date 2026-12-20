'use client';

import { useContext } from 'react';
import { ToastContext, type ToastContextValue } from '../components/ui/ToastProvider';

/**
 * Hook para disparar notificaciones flotantes (Toast) con auto-cierre en cualquier vista cliente.
 */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast debe utilizarse dentro de un ToastProvider.');
  }
  return context;
}

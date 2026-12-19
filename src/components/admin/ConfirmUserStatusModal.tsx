'use client';

import React from 'react';
import { Modal } from '../ui/Modal';
import type { AdminUserItem } from '../../types/user.types';

interface ConfirmUserStatusModalProps {
  targetUser: AdminUserItem;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => Promise<boolean>;
}

export function ConfirmUserStatusModal({
  targetUser,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: ConfirmUserStatusModalProps) {
  const willDeactivate = targetUser.estadoActivo;

  const handleConfirm = async () => {
    const ok = await onConfirm();
    if (ok) onClose();
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      disableClose={isSubmitting}
      title={willDeactivate ? 'Desactivar usuario' : 'Reactivar usuario'}
      description="Control de acceso administrativo con conservación del historial de auditoría."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            {error}
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1">
          <p className="font-bold text-slate-900">{targetUser.nombreCompleto}</p>
          <p className="font-mono text-[11px] text-slate-600">{targetUser.email}</p>
          <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-white text-slate-700 border border-slate-200">
            {targetUser.rol}
          </span>
        </div>

        <div
          className={`rounded-lg border p-3 text-xs ${
            willDeactivate
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          {willDeactivate ? (
            <p>
              Al desactivar esta cuenta, cualquier token JWT activo será{' '}
              <strong>revocado de inmediato</strong> en su siguiente solicitud. El usuario no será
              eliminado físicamente para preservar la auditoría histórica.
            </p>
          ) : (
            <p>
              Al reactivar esta cuenta, el usuario podrá volver a iniciar sesión y operar con los
              permisos de su rol asignado ({targetUser.rol}).
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold shadow-xs transition disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-offset-1 ${
              willDeactivate
                ? 'bg-amber-600 text-white hover:bg-amber-700 focus:ring-amber-600'
                : 'border border-[#B2C622] bg-[#C3D730] text-[#121513] hover:bg-[#B2C622] focus:ring-[#006837]'
            }`}
          >
            {isSubmitting && (
              <span
                className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"
                aria-hidden="true"
              />
            )}
            <span>
              {isSubmitting
                ? 'Procesando...'
                : willDeactivate
                  ? 'Confirmar Desactivación'
                  : 'Confirmar Reactivación'}
            </span>
          </button>
        </div>
      </div>
    </Modal>
  );
}

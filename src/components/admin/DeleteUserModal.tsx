'use client';

import React from 'react';
import { Modal } from '../ui/Modal';
import type { AdminUserItem } from '../../types/user.types';

interface DeleteUserModalProps {
  targetUser: AdminUserItem;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => Promise<boolean>;
}

export function DeleteUserModal({
  targetUser,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: DeleteUserModalProps) {
  const handleConfirm = async () => {
    const ok = await onConfirm();
    if (ok) onClose();
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      disableClose={isSubmitting}
      title="Eliminar usuario"
      description="Esta acción eliminará de forma permanente la cuenta inactiva."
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
          <p className="font-bold text-[#121513]">{targetUser.nombreCompleto}</p>
          <p className="font-mono text-[11px] text-slate-600">{targetUser.email}</p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-white text-slate-700 border border-slate-200">
              {targetUser.rol}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
              Inactivo
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
          <p>
            Esta operación es <strong>irreversible</strong>. La cuenta será eliminada de la base de
            datos y el usuario ya no podrá ser reactivado. Los registros históricos de auditoría
            permanecerán intactos.
          </p>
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
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-red-700 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-1"
          >
            {isSubmitting && (
              <span
                className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"
                aria-hidden="true"
              />
            )}
            <span>{isSubmitting ? 'Eliminando...' : 'Eliminar definitivamente'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}

'use client';

import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import {
  evaluatePasswordStrength,
  generateSecurePassword,
} from '../../utils/passwordValidator';
import type { RoleName } from '../../types/auth.types';
import type {
  AdminUserItem,
  CreateUserPayload,
  RoleOption,
  UpdateUserPayload,
} from '../../types/user.types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROLE_PERMISSIONS_SUMMARY: Record<RoleName, { title: string; items: string[] }> = {
  SUBADMINISTRADOR: {
    title: 'Permisos de Subadministrador (RBAC)',
    items: [
      'Editar y mantener metadatos y vigencia documental (CU07).',
      'Vincular y asociar archivos oficiales desde Dropbox (CU08).',
      'Consultar métricas y registros de auditoría (CU09).',
    ],
  },
  ADMINISTRADOR: {
    title: 'Permisos de Administrador General (RBAC)',
    items: [
      'Acceso total a gestión documental, métricas y auditoría (CU07–CU09).',
      'Crear, editar y desactivar cuentas administrativas (CU06 / RF-11).',
      'Disparar sincronización manual con Dropbox y pgvector (CU10–CU11).',
    ],
  },
};

interface UserFormModalProps {
  mode: 'create' | 'edit';
  initialUser?: AdminUserItem | null;
  roles: RoleOption[];
  isSelf?: boolean;
  isSubmitting: boolean;
  error: string | null;
  fieldErrors: Record<string, string>;
  onClose: () => void;
  onSubmit: (data: CreateUserPayload | UpdateUserPayload) => Promise<boolean>;
}

export function UserFormModal({
  mode,
  initialUser = null,
  roles,
  isSelf = false,
  isSubmitting,
  error,
  fieldErrors,
  onClose,
  onSubmit,
}: UserFormModalProps) {
  const [nombreCompleto, setNombreCompleto] = useState<string>(
    mode === 'edit' && initialUser ? initialUser.nombreCompleto : ''
  );
  const [email, setEmail] = useState<string>(
    mode === 'edit' && initialUser ? initialUser.email : ''
  );
  const [rol, setRol] = useState<RoleName>(
    mode === 'edit' && initialUser ? initialUser.rol : 'SUBADMINISTRADOR'
  );
  const [resetPasswordEnabled, setResetPasswordEnabled] = useState<boolean>(false);
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localFieldErrors, setLocalFieldErrors] = useState<Record<string, string>>({});

  const passwordRequired = mode === 'create' || resetPasswordEnabled;
  const strength = evaluatePasswordStrength(password);
  const mergedFieldErrors: Record<string, string> = { ...fieldErrors, ...localFieldErrors };
  const activeError = localError || error;
  const roleInfo = ROLE_PERMISSIONS_SUMMARY[rol];

  const handleGeneratePassword = () => {
    const generated = generateSecurePassword(12);
    setPassword(generated);
    setShowPassword(true);
    setCopiedNotice(false);
    setLocalFieldErrors((prev) => {
      const next = { ...prev };
      delete next.password;
      return next;
    });
  };

  const handleCopyCredentials = async () => {
    if (!password) return;
    const targetEmail = (mode === 'edit' && initialUser ? initialUser.email : email)
      .trim()
      .toLowerCase();
    const textToCopy = targetEmail
      ? `Correo: ${targetEmail}\nContraseña temporal: ${password}`
      : password;

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      setLocalError('No se pudo copiar al portapapeles en este navegador.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setLocalFieldErrors({});

    const nextFieldErrors: Record<string, string> = {};
    const trimmedName = nombreCompleto.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 3 || trimmedName.length > 150) {
      nextFieldErrors.nombreCompleto = 'El nombre completo debe tener entre 3 y 150 caracteres.';
    }

    if (mode === 'create' && !EMAIL_PATTERN.test(normalizedEmail)) {
      nextFieldErrors.email = 'Ingresa un correo electrónico institucional válido.';
    }

    if (passwordRequired && !strength.isValid) {
      nextFieldErrors.password =
        'La contraseña debe cumplir todos los requisitos de seguridad indicados.';
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setLocalFieldErrors(nextFieldErrors);
      setLocalError('Revisa los campos resaltados antes de continuar.');
      return;
    }

    const matchedRole = roles.find((r) => r.nombre === rol);

    if (mode === 'create') {
      const payload: CreateUserPayload = {
        nombreCompleto: trimmedName,
        email: normalizedEmail,
        password,
        rol,
        ...(matchedRole ? { rolId: matchedRole.id } : {}),
      };
      const ok = await onSubmit(payload);
      if (ok) onClose();
      return;
    }

    if (!initialUser) return;

    const payload: UpdateUserPayload = {};
    if (trimmedName !== initialUser.nombreCompleto) {
      payload.nombreCompleto = trimmedName;
    }
    if (!isSelf && rol !== initialUser.rol) {
      payload.rol = rol;
      if (matchedRole) payload.rolId = matchedRole.id;
    }
    if (resetPasswordEnabled && password) {
      payload.password = password;
    }

    if (Object.keys(payload).length === 0) {
      setLocalError('No se detectaron cambios para guardar.');
      return;
    }

    const ok = await onSubmit(payload);
    if (ok) onClose();
  };

  const strengthBarColor =
    strength.level === 'strong'
      ? 'bg-emerald-600'
      : strength.level === 'medium'
        ? 'bg-blue-600'
        : 'bg-amber-500';

  const strengthLabel =
    strength.level === 'strong'
      ? 'Fuerte'
      : strength.level === 'medium'
        ? 'Aceptable'
        : strength.level === 'weak'
          ? 'Débil'
          : '';

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      disableClose={isSubmitting}
      title={mode === 'create' ? 'Nuevo Usuario' : 'Editar Usuario'}
      description={
        mode === 'create'
          ? 'Registra una nueva cuenta con acceso al panel administrativo.'
          : 'Actualiza los datos, el rol o la contraseña de esta cuenta.'
      }
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {activeError && (
          <div
            role="alert"
            aria-live="polite"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            {activeError}
          </div>
        )}

        {/* Nombre Completo */}
        <div>
          <label htmlFor="user-full-name" className="block text-xs font-semibold text-slate-700 mb-1">
            Nombre Completo
          </label>
          <input
            id="user-full-name"
            type="text"
            required
            disabled={isSubmitting}
            value={nombreCompleto}
            onChange={(e) => {
              setNombreCompleto(e.target.value);
              if (localFieldErrors.nombreCompleto) {
                setLocalFieldErrors((prev) => {
                  const next = { ...prev };
                  delete next.nombreCompleto;
                  return next;
                });
              }
            }}
            placeholder="Ej. Ing. Laura Gómez Ramírez"
            aria-invalid={Boolean(mergedFieldErrors.nombreCompleto)}
            className={`w-full rounded-lg border px-3.5 py-2 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-offset-1 ${
              mergedFieldErrors.nombreCompleto
                ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
                : 'border-slate-300 focus:border-emerald-600 focus:ring-emerald-600'
            }`}
          />
          {mergedFieldErrors.nombreCompleto && (
            <p className="mt-1 text-[11px] text-red-600">{mergedFieldErrors.nombreCompleto}</p>
          )}
        </div>

        {/* Correo Electrónico */}
        <div>
          <label htmlFor="user-email" className="block text-xs font-semibold text-slate-700 mb-1">
            Correo Institucional
          </label>
          {mode === 'create' ? (
            <>
              <input
                id="user-email"
                type="email"
                required
                disabled={isSubmitting}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (localFieldErrors.email) {
                    setLocalFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next.email;
                      return next;
                    });
                  }
                }}
                placeholder="subadmin@correo.uts.edu.co"
                aria-invalid={Boolean(mergedFieldErrors.email)}
                className={`w-full rounded-lg border px-3.5 py-2 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                  mergedFieldErrors.email
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
                    : 'border-slate-300 focus:border-emerald-600 focus:ring-emerald-600'
                }`}
              />
              {mergedFieldErrors.email && (
                <p className="mt-1 text-[11px] text-red-600">{mergedFieldErrors.email}</p>
              )}
            </>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-mono text-slate-600">
              {initialUser?.email}
            </div>
          )}
        </div>

        {/* Rol asignado */}
        <div>
          <label htmlFor="user-role" className="block text-xs font-semibold text-slate-700 mb-1">
            Rol Asignado
          </label>
          <select
            id="user-role"
            value={rol}
            disabled={isSubmitting || (mode === 'edit' && isSelf)}
            onChange={(e) => setRol(e.target.value as RoleName)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-1 disabled:bg-slate-100 disabled:text-slate-500"
          >
            <option value="SUBADMINISTRADOR">SUBADMINISTRADOR — Gestión documental y auditoría</option>
            <option value="ADMINISTRADOR">ADMINISTRADOR — Control total y gestión de usuarios</option>
          </select>
          {mode === 'edit' && isSelf && (
            <p className="mt-1 text-[11px] text-amber-700">
              No puedes cambiar tu propio rol mientras estás autenticado.
            </p>
          )}
          <div className="mt-2 rounded-lg border border-blue-200 bg-blue-50/80 p-3 text-[11px] text-blue-950">
            <p className="font-semibold text-blue-900">{roleInfo.title}</p>
            <ul className="mt-1 space-y-0.5 list-disc list-inside text-blue-900/90">
              {roleInfo.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Sección de Contraseña */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          {mode === 'edit' ? (
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={resetPasswordEnabled}
                disabled={isSubmitting}
                onChange={(e) => {
                  setResetPasswordEnabled(e.target.checked);
                  if (!e.target.checked) {
                    setPassword('');
                    setCopiedNotice(false);
                  }
                }}
                className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>Asignar nueva contraseña de acceso</span>
            </label>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="user-password" className="text-xs font-semibold text-slate-800">
                Contraseña Inicial
              </label>
              <button
                type="button"
                onClick={handleGeneratePassword}
                disabled={isSubmitting}
                className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline focus:outline-none"
              >
                Generar contraseña segura
              </button>
            </div>
          )}

          {passwordRequired && (
            <>
              {mode === 'edit' && (
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="user-password" className="text-xs font-medium text-slate-700">
                    Nueva Contraseña
                  </label>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    disabled={isSubmitting}
                    className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline focus:outline-none"
                  >
                    Generar contraseña segura
                  </button>
                </div>
              )}

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    id="user-password"
                    type={showPassword ? 'text' : 'password'}
                    required={passwordRequired}
                    disabled={isSubmitting}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setCopiedNotice(false);
                      if (localFieldErrors.password) {
                        setLocalFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.password;
                          return next;
                        });
                      }
                    }}
                    placeholder="Mínimo 8 caracteres seguros"
                    autoComplete="new-password"
                    aria-invalid={Boolean(mergedFieldErrors.password)}
                    className={`w-full rounded-lg border bg-white pl-3.5 pr-10 py-2 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                      mergedFieldErrors.password
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
                        : 'border-slate-300 focus:border-emerald-600 focus:ring-emerald-600'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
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

                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  disabled={!password || isSubmitting}
                  className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {copiedNotice ? '¡Copiado!' : 'Copiar'}
                </button>
              </div>

              {mergedFieldErrors.password && (
                <p className="text-[11px] text-red-600">{mergedFieldErrors.password}</p>
              )}

              {/* Barra de fortaleza y lista de requisitos */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Requisitos de seguridad</span>
                  {strengthLabel && (
                    <span className="font-semibold text-slate-700">Fortaleza: {strengthLabel}</span>
                  )}
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${strengthBarColor}`}
                    style={{ width: `${(strength.passedCount / strength.rules.length) * 100}%` }}
                  />
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px]">
                  {strength.rules.map((rule) => (
                    <li
                      key={rule.id}
                      className={`flex items-center gap-1.5 ${
                        rule.valid ? 'text-emerald-700 font-medium' : 'text-slate-500'
                      }`}
                    >
                      <span aria-hidden="true">{rule.valid ? '✓' : '○'}</span>
                      <span>{rule.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        {/* Acciones del formulario */}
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
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg border border-[#B2C622] bg-[#C3D730] px-4 py-2 text-xs font-bold text-[#121513] shadow-xs hover:bg-[#B2C622] transition disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#006837] focus:ring-offset-1"
          >
            {isSubmitting && (
              <span
                className="h-3.5 w-3.5 border-2 border-[#121513] border-t-transparent rounded-full animate-spin"
                aria-hidden="true"
              />
            )}
            <span>
              {isSubmitting
                ? 'Guardando...'
                : mode === 'create'
                  ? 'Crear Cuenta'
                  : 'Guardar Cambios'}
            </span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

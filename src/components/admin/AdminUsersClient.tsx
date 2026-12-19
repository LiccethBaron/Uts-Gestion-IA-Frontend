'use client';

import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useUsers } from '../../hooks/useUsers';
import { formatLocalizedDate } from '../../utils/formatters';
import { getInitials } from '../../utils/passwordValidator';
import { UsersTableSkeleton } from './UsersTableSkeleton';
import { UserFormModal } from './UserFormModal';
import { ConfirmUserStatusModal } from './ConfirmUserStatusModal';
import { DeleteUserModal } from './DeleteUserModal';
import type { RoleName } from '../../types/auth.types';
import type {
  AdminUserItem,
  CreateUserPayload,
  UpdateUserPayload,
  UserStatusFilter,
} from '../../types/user.types';

interface FormModalState {
  open: boolean;
  mode: 'create' | 'edit';
  user: AdminUserItem | null;
}

export function AdminUsersClient() {
  const { user: currentUser, isHydrated, isAdmin } = useAuth();
  const {
    users,
    total,
    summary,
    roles,
    filters,
    hasActiveFilters,
    isLoading,
    error,
    isMutating,
    mutationError,
    mutationFieldErrors,
    feedbackBanner,
    setSearch,
    setRoleFilter,
    setStatusFilter,
    setPageOffset,
    resetFilters,
    refresh,
    createUser,
    updateUser,
    toggleUserStatus,
    deleteUser,
    clearMutationState,
    dismissFeedbackBanner,
  } = useUsers({ enabled: isHydrated && isAdmin });

  const [formModal, setFormModal] = useState<FormModalState>({
    open: false,
    mode: 'create',
    user: null,
  });
  const [statusTarget, setStatusTarget] = useState<AdminUserItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserItem | null>(null);

  if (isHydrated && currentUser && !isAdmin) {
    return (
      <div className="max-w-xl mx-auto mt-10 rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
        <h1 className="text-base font-bold text-amber-900">Acceso Restringido</h1>
        <p className="mt-1 text-xs text-amber-800">
          Solo los usuarios con rol <strong>ADMINISTRADOR</strong> pueden gestionar cuentas
          administrativas.
        </p>
      </div>
    );
  }

  const openCreateModal = () => {
    clearMutationState();
    setFormModal({ open: true, mode: 'create', user: null });
  };

  const openEditModal = (target: AdminUserItem) => {
    clearMutationState();
    setFormModal({ open: true, mode: 'edit', user: target });
  };

  const closeFormModal = () => {
    clearMutationState();
    setFormModal({ open: false, mode: 'create', user: null });
  };

  const openStatusModal = (target: AdminUserItem) => {
    clearMutationState();
    setStatusTarget(target);
  };

  const closeStatusModal = () => {
    clearMutationState();
    setStatusTarget(null);
  };

  const openDeleteModal = (target: AdminUserItem) => {
    clearMutationState();
    setDeleteTarget(target);
  };

  const closeDeleteModal = () => {
    clearMutationState();
    setDeleteTarget(null);
  };

  const handleFormSubmit = async (
    payload: CreateUserPayload | UpdateUserPayload
  ): Promise<boolean> => {
    if (formModal.mode === 'create') {
      return createUser(payload as CreateUserPayload);
    }
    if (!formModal.user) return false;
    return updateUser(formModal.user.id, payload as UpdateUserPayload);
  };

  const currentPage = Math.floor(filters.offset / filters.limit) + 1;
  const totalPages = Math.max(1, Math.ceil(total / filters.limit));
  const showingFrom = total === 0 ? 0 : filters.offset + 1;
  const showingTo = Math.min(filters.offset + users.length, total);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#121513] tracking-tight">
            Usuarios
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Cuentas administrativas, asignación de roles y control de acceso.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DACF] bg-white px-3 py-2 text-xs font-semibold text-[#121513] shadow-xs hover:border-[#C3D730] hover:bg-[#FAFBF8] disabled:opacity-50 transition focus:outline-none focus:ring-2 focus:ring-[#006837] focus:ring-offset-1"
          >
            <svg
              className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#B2C622] bg-[#C3D730] px-3.5 py-2 text-xs font-bold text-[#121513] shadow-xs hover:bg-[#B2C622] transition focus:outline-none focus:ring-2 focus:ring-[#006837] focus:ring-offset-1"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            <span>Nuevo Usuario</span>
          </button>
        </div>
      </div>

      {/* Banner de retroalimentación tras mutaciones */}
      {feedbackBanner && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#D2DF72] bg-[#F4F8D3] px-4 py-3 text-xs text-[#121513]"
        >
          <span className="font-medium">{feedbackBanner}</span>
          <button
            type="button"
            onClick={dismissFeedbackBanner}
            aria-label="Cerrar notificación"
            className="text-[#006837] hover:text-[#121513] font-bold px-1.5 py-0.5 rounded focus:outline-none focus:ring-2 focus:ring-[#006837]"
          >
            ✕
          </button>
        </div>
      )}

      {/* Tarjetas KPI de resumen */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#878787]">
            Total Cuentas
          </span>
          <p className="mt-1.5 text-2xl font-extrabold text-[#121513]">{summary.total}</p>
          <span className="text-[11px] text-slate-500">Registradas en el sistema</span>
        </div>

        <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#878787]">
            Cuentas Activas
          </span>
          <p className="mt-1.5 text-2xl font-extrabold text-[#006837]">{summary.activos}</p>
          <span className="text-[11px] text-amber-700 font-medium">
            {summary.inactivos} {summary.inactivos === 1 ? 'cuenta inactiva' : 'cuentas inactivas'}
          </span>
        </div>

        <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#878787]">
            Subadministradores
          </span>
          <p className="mt-1.5 text-2xl font-extrabold text-blue-700">
            {summary.subadministradores}
          </p>
          <span className="text-[11px] text-slate-500">Gestión documental y auditoría</span>
        </div>

        <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#878787]">
            Administradores
          </span>
          <p className="mt-1.5 text-2xl font-extrabold text-[#121513]">
            {summary.administradores}
          </p>
          <span className="text-[11px] text-slate-500">Control total RBAC</span>
        </div>
      </div>

      {/* Barra de búsqueda y filtros */}
      <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="users-search" className="sr-only">
              Buscar por nombre o correo electrónico
            </label>
            <svg
              className="w-4 h-4 text-[#878787] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              id="users-search"
              type="search"
              value={filters.search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre completo o correo institucional..."
              className="w-full rounded-lg border border-[#D4DACF] pl-9 pr-3 py-2 text-xs text-[#121513] placeholder:text-[#878787] focus:border-[#006837] focus:outline-none focus:ring-2 focus:ring-[#006837]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filtrar por rol"
              value={filters.rol}
              onChange={(e) => setRoleFilter(e.target.value as RoleName | '')}
              className="rounded-lg border border-[#D4DACF] bg-white px-3 py-2 text-xs text-slate-700 focus:border-[#006837] focus:outline-none focus:ring-2 focus:ring-[#006837]/20"
            >
              <option value="">Todos los roles</option>
              <option value="ADMINISTRADOR">ADMINISTRADOR</option>
              <option value="SUBADMINISTRADOR">SUBADMINISTRADOR</option>
            </select>

            <select
              aria-label="Filtrar por estado"
              value={filters.estadoActivo}
              onChange={(e) => setStatusFilter(e.target.value as UserStatusFilter)}
              className="rounded-lg border border-[#D4DACF] bg-white px-3 py-2 text-xs text-slate-700 focus:border-[#006837] focus:outline-none focus:ring-2 focus:ring-[#006837]/20"
            >
              <option value="all">Todos los estados</option>
              <option value="true">Solo activos</option>
              <option value="false">Solo inactivos</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-[#D4DACF] bg-[#F6F8F3] px-3 py-2 text-xs font-medium text-slate-600 hover:bg-[#EEF2E7] hover:text-[#121513] transition"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabla, esqueleto, error o estado vacío */}
      {isLoading ? (
        <UsersTableSkeleton />
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-6 text-center space-y-3"
        >
          <p className="text-sm font-bold text-red-900">No se pudieron cargar los usuarios</p>
          <p className="text-xs text-red-700 max-w-md mx-auto">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800 transition"
          >
            Reintentar
          </button>
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3 shadow-xs">
          <p className="text-sm font-bold text-slate-800">
            {hasActiveFilters
              ? 'No se encontraron cuentas con los filtros aplicados'
              : 'Aún no hay usuarios administrativos registrados'}
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {hasActiveFilters
              ? 'Intenta ajustar el término de búsqueda o restablecer los filtros de rol y estado.'
              : 'Crea una cuenta de Subadministrador para delegar la gestión documental institucional.'}
          </p>
          <div className="pt-1">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Limpiar filtros
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateModal}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
              >
                + Crear Primer Subadministrador
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E2E7DC] bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="border-b border-[#E2E7DC] bg-[#F6F8F3] text-[#121513] font-semibold">
                <tr>
                  <th className="py-3 px-4">Usuario</th>
                  <th className="py-3 px-4">Correo Electrónico</th>
                  <th className="py-3 px-4">Rol Asignado</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Fecha de Registro</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFE8]">
                {users.map((item) => {
                  const isSelf = item.id === currentUser?.id;
                  return (
                    <tr key={item.id} className="hover:bg-[#FAFBF8] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`h-8 w-8 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                              item.rol === 'ADMINISTRADOR'
                                ? 'bg-[#121513] text-[#C3D730]'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                            aria-hidden="true"
                          >
                            {getInitials(item.nombreCompleto)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-[#121513]">
                                {item.nombreCompleto}
                              </span>
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#F4F8D3] text-[#006837] border border-[#D2DF72]">
                                  Sesión actual
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                        {item.email}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            item.rol === 'ADMINISTRADOR'
                              ? 'bg-[#121513] text-[#C3D730] border-[#282F2B]'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {item.rol}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {item.estadoActivo ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#F4F8D3] text-[#006837] border border-[#D2DF72]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#006837]" aria-hidden="true" />
                            Activo
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                            Inactivo
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-500 whitespace-nowrap">
                        {formatLocalizedDate(item.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[#D4DACF] bg-white text-[#121513] hover:border-[#C3D730] hover:bg-[#FAFBF8] transition focus:outline-none focus:ring-2 focus:ring-[#006837]"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            title={
                              isSelf
                                ? 'No puedes desactivar tu propia sesión activa'
                                : item.estadoActivo
                                  ? 'Desactivar cuenta (baja lógica)'
                                  : 'Reactivar cuenta'
                            }
                            onClick={() => openStatusModal(item)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 ${
                              item.estadoActivo
                                ? 'border-amber-300 text-amber-800 hover:bg-amber-50 focus:ring-amber-500'
                                : 'border-[#B2C622] bg-[#F4F8D3] text-[#006837] hover:bg-[#EAF1BD] focus:ring-[#006837]'
                            }`}
                          >
                            {item.estadoActivo ? 'Desactivar' : 'Reactivar'}
                          </button>
                          {!item.estadoActivo && !isSelf && (
                            <button
                              type="button"
                              title="Eliminar cuenta inactiva permanentemente"
                              onClick={() => openDeleteModal(item)}
                              className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:border-red-300 transition focus:outline-none focus:ring-2 focus:ring-red-500"
                            >
                              Eliminar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
          {total > filters.limit && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
              <span>
                Mostrando <strong>{showingFrom}</strong>–<strong>{showingTo}</strong> de{' '}
                <strong>{total}</strong> cuentas
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={filters.offset === 0}
                  onClick={() => setPageOffset(filters.offset - filters.limit)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
                >
                  ← Anterior
                </button>
                <span className="text-[11px] font-medium text-slate-500">
                  Página {currentPage} de {totalPages}
                </span>
                <button
                  type="button"
                  disabled={filters.offset + filters.limit >= total}
                  onClick={() => setPageOffset(filters.offset + filters.limit)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
                >
                  Siguiente →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal de creación / edición */}
      {formModal.open && (
        <UserFormModal
          key={`${formModal.mode}-${formModal.user?.id ?? 'new'}`}
          mode={formModal.mode}
          initialUser={formModal.user}
          roles={roles}
          isSelf={Boolean(formModal.user && formModal.user.id === currentUser?.id)}
          isSubmitting={isMutating}
          error={mutationError}
          fieldErrors={mutationFieldErrors}
          onClose={closeFormModal}
          onSubmit={handleFormSubmit}
        />
      )}

      {/* Modal de confirmación de activación / desactivación lógica */}
      {statusTarget && (
        <ConfirmUserStatusModal
          key={statusTarget.id}
          targetUser={statusTarget}
          isSubmitting={isMutating}
          error={mutationError}
          onClose={closeStatusModal}
          onConfirm={() => toggleUserStatus(statusTarget)}
        />
      )}

      {/* Modal de confirmación de eliminación definitiva (solo cuentas inactivas) */}
      {deleteTarget && (
        <DeleteUserModal
          key={deleteTarget.id}
          targetUser={deleteTarget}
          isSubmitting={isMutating}
          error={mutationError}
          onClose={closeDeleteModal}
          onConfirm={() => deleteUser(deleteTarget)}
        />
      )}
    </div>
  );
}

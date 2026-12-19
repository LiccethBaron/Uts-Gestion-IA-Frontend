'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { ApiError } from '../services/apiClient';
import { userService } from '../services/userService';
import { useDebounce } from './useDebounce';
import type { RoleName } from '../types/auth.types';
import type {
  AdminUserItem,
  CreateUserPayload,
  RoleOption,
  UpdateUserPayload,
  UserFilters,
  UserStatusFilter,
  UsersSummary,
} from '../types/user.types';

const DEFAULT_SUMMARY: UsersSummary = {
  total: 0,
  activos: 0,
  inactivos: 0,
  administradores: 0,
  subadministradores: 0,
};

const DEFAULT_ROLES: RoleOption[] = [
  {
    id: 2,
    nombre: 'SUBADMINISTRADOR',
    descripcion: 'Gestión de registros documentales y consulta de métricas',
  },
  {
    id: 1,
    nombre: 'ADMINISTRADOR',
    descripcion: 'Control total administrativo, gestión de usuarios e índice vectorial',
  },
];

const INITIAL_FILTERS: UserFilters = {
  search: '',
  rol: '',
  estadoActivo: 'all',
  limit: 20,
  offset: 0,
};

interface UseUsersOptions {
  enabled?: boolean;
}

export function useUsers({ enabled = true }: UseUsersOptions = {}) {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [summary, setSummary] = useState<UsersSummary>(DEFAULT_SUMMARY);
  const [roles, setRoles] = useState<RoleOption[]>(DEFAULT_ROLES);
  const [filters, setFilters] = useState<UserFilters>(INITIAL_FILTERS);
  const [reloadTick, setReloadTick] = useState<number>(0);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState<boolean>(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [mutationFieldErrors, setMutationFieldErrors] = useState<Record<string, string>>({});
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const debouncedSearch = useDebounce(filters.search, 350);

  const requestKey = useMemo(
    () =>
      JSON.stringify({
        search: debouncedSearch,
        rol: filters.rol,
        estadoActivo: filters.estadoActivo,
        limit: filters.limit,
        offset: filters.offset,
        reloadTick,
      }),
    [debouncedSearch, filters.rol, filters.estadoActivo, filters.limit, filters.offset, reloadTick]
  );

  const isLoading = enabled && loadedKey !== requestKey;

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    (async () => {
      try {
        const fetchedRoles = await userService.getRoles();
        if (!cancelled && fetchedRoles.length > 0) {
          setRoles(fetchedRoles);
        }
      } catch {
        // Conservar catálogo por defecto si falla la consulta auxiliar de roles
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    (async () => {
      try {
        const response = await userService.getUsers({
          search: debouncedSearch,
          rol: filters.rol,
          estadoActivo: filters.estadoActivo,
          limit: filters.limit,
          offset: filters.offset,
        });
        if (cancelled) return;
        setUsers(response.data);
        setTotal(response.total);
        setSummary(response.summary);
        setError(null);
        setLoadedKey(requestKey);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'No fue posible cargar el listado de usuarios administrativos.'
        );
        setLoadedKey(requestKey);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    enabled,
    debouncedSearch,
    filters.rol,
    filters.estadoActivo,
    filters.limit,
    filters.offset,
    requestKey,
  ]);

  const setSearch = useCallback((search: string) => {
    setFilters((prev) => ({ ...prev, search, offset: 0 }));
  }, []);

  const setRoleFilter = useCallback((rol: RoleName | '') => {
    setFilters((prev) => ({ ...prev, rol, offset: 0 }));
  }, []);

  const setStatusFilter = useCallback((estadoActivo: UserStatusFilter) => {
    setFilters((prev) => ({ ...prev, estadoActivo, offset: 0 }));
  }, []);

  const setPageOffset = useCallback((offset: number) => {
    setFilters((prev) => ({ ...prev, offset: Math.max(0, offset) }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const refresh = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  const clearMutationState = useCallback(() => {
    setMutationError(null);
    setMutationFieldErrors({});
  }, []);

  const dismissFeedbackBanner = useCallback(() => {
    setFeedbackBanner(null);
  }, []);

  const createUser = useCallback(async (payload: CreateUserPayload): Promise<boolean> => {
    setIsMutating(true);
    setMutationError(null);
    setMutationFieldErrors({});
    try {
      const response = await userService.createUser(payload);
      setFeedbackBanner(
        `${response.message}: ${response.data.nombreCompleto} (${response.data.email}).`
      );
      setReloadTick((prev) => prev + 1);
      return true;
    } catch (err) {
      if (err instanceof ApiError) {
        setMutationError(err.message);
        const nextFields =
          err.status === 409
            ? { ...err.fieldErrors, email: err.message }
            : err.fieldErrors;
        setMutationFieldErrors(nextFields);
      } else {
        setMutationError(
          err instanceof Error ? err.message : 'Error inesperado al crear el usuario.'
        );
      }
      return false;
    } finally {
      setIsMutating(false);
    }
  }, []);

  const updateUser = useCallback(
    async (id: string, payload: UpdateUserPayload): Promise<boolean> => {
      setIsMutating(true);
      setMutationError(null);
      setMutationFieldErrors({});
      try {
        const response = await userService.updateUser(id, payload);
        setFeedbackBanner(
          `${response.message}: ${response.data.nombreCompleto} (${response.data.rol}).`
        );
        setReloadTick((prev) => prev + 1);
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          setMutationError(err.message);
          setMutationFieldErrors(err.fieldErrors);
        } else {
          setMutationError(
            err instanceof Error ? err.message : 'Error inesperado al actualizar el usuario.'
          );
        }
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    []
  );

  const toggleUserStatus = useCallback(
    async (target: AdminUserItem): Promise<boolean> => {
      return updateUser(target.id, { estadoActivo: !target.estadoActivo });
    },
    [updateUser]
  );

  const deleteUser = useCallback(
    async (target: AdminUserItem): Promise<boolean> => {
      if (target.estadoActivo) {
        setMutationError('Solo se pueden eliminar cuentas que estén desactivadas.');
        return false;
      }

      setIsMutating(true);
      setMutationError(null);
      setMutationFieldErrors({});
      try {
        const response = await userService.deleteUser(target.id);
        setFeedbackBanner(
          `${response.message}: ${target.nombreCompleto} (${target.email}).`
        );
        if (users.length === 1 && filters.offset > 0) {
          setFilters((prev) => ({
            ...prev,
            offset: Math.max(0, prev.offset - prev.limit),
          }));
        } else {
          setReloadTick((prev) => prev + 1);
        }
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          const msg =
            err.status === 404 && err.message.startsWith('Error HTTP 404')
              ? 'El endpoint DELETE /api/admin/users/:id aún no está activo en el backend.'
              : err.message;
          setMutationError(msg);
          setMutationFieldErrors(err.fieldErrors);
        } else {
          setMutationError(
            err instanceof Error ? err.message : 'Error inesperado al eliminar el usuario.'
          );
        }
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [users.length, filters.offset]
  );

  const hasActiveFilters = Boolean(
    filters.search.trim() || filters.rol !== '' || filters.estadoActivo !== 'all'
  );

  return {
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
  };
}

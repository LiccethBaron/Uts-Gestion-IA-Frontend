import { apiClient } from './apiClient';
import type { RoleName } from '../types/auth.types';
import type {
  AdminUserItem,
  CreateUserPayload,
  RoleOption,
  UpdateUserPayload,
  UserDeleteResponse,
  UserFilters,
  UserMutationResponse,
  UsersListResponse,
  UsersSummary,
} from '../types/user.types';

interface RawRoleObject {
  id: number;
  nombre: string;
  descripcion?: string | null;
}

interface RawAdminUser {
  id: string;
  nombreCompleto: string;
  email: string;
  rolId?: number;
  rol: string | RawRoleObject;
  estadoActivo?: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

interface RawRolesResponse {
  success: boolean;
  data: RawRoleObject[];
}

interface RawUsersListResponse {
  success: boolean;
  total?: number;
  count?: number;
  summary?: UsersSummary;
  data: RawAdminUser[];
}

interface RawUserMutationResponse {
  success: boolean;
  message?: string;
  data: RawAdminUser;
}

interface RawUserDeleteResponse {
  success?: boolean;
  message?: string;
  data?: { id?: string };
}

function isRoleName(value: unknown): value is RoleName {
  return value === 'ADMINISTRADOR' || value === 'SUBADMINISTRADOR';
}

function normalizeRoleName(rol: RawAdminUser['rol']): RoleName {
  const candidate = typeof rol === 'string' ? rol : rol?.nombre;
  return isRoleName(candidate) ? candidate : 'SUBADMINISTRADOR';
}

function normalizeDateString(value?: string | Date): string {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value.toISOString();
}

function normalizeAdminUser(raw: RawAdminUser): AdminUserItem {
  const resolvedRolId =
    typeof raw.rolId === 'number'
      ? raw.rolId
      : typeof raw.rol === 'object' && raw.rol !== null && typeof raw.rol.id === 'number'
        ? raw.rol.id
        : 0;

  return {
    id: raw.id,
    nombreCompleto: raw.nombreCompleto,
    email: raw.email,
    rolId: resolvedRolId,
    rol: normalizeRoleName(raw.rol),
    estadoActivo: raw.estadoActivo ?? true,
    createdAt: normalizeDateString(raw.createdAt),
    updatedAt: raw.updatedAt ? normalizeDateString(raw.updatedAt) : undefined,
  };
}

function buildFallbackSummary(users: AdminUserItem[]): UsersSummary {
  let activos = 0;
  let inactivos = 0;
  let administradores = 0;
  let subadministradores = 0;

  for (const user of users) {
    if (user.estadoActivo) activos += 1;
    else inactivos += 1;
    if (user.rol === 'ADMINISTRADOR') administradores += 1;
    else subadministradores += 1;
  }

  return {
    total: users.length,
    activos,
    inactivos,
    administradores,
    subadministradores,
  };
}

/**
 * Servicio HTTP para administración de usuarios y roles (CU06, RF-11).
 */
export const userService = {
  /**
   * Obtiene el catálogo de roles administrativos disponibles.
   */
  async getRoles(): Promise<RoleOption[]> {
    const response = await apiClient.get<RawRolesResponse>('/admin/roles');
    const items = Array.isArray(response.data) ? response.data : [];
    return items
      .filter((item): item is RawRoleObject & { nombre: RoleName } => isRoleName(item.nombre))
      .map((item) => ({
        id: item.id,
        nombre: item.nombre,
        descripcion: item.descripcion ?? null,
      }));
  },

  /**
   * Lista cuentas administrativas con búsqueda, filtros y paginación.
   */
  async getUsers(filters: Partial<UserFilters> = {}): Promise<UsersListResponse> {
    const params: Record<string, string | number | boolean | undefined> = {
      limit: filters.limit ?? 20,
      offset: filters.offset ?? 0,
    };

    const trimmedSearch = filters.search?.trim();
    if (trimmedSearch) {
      params.search = trimmedSearch;
    }

    if (filters.rol) {
      params.rol = filters.rol;
    }

    if (filters.estadoActivo === 'true' || filters.estadoActivo === 'false') {
      params.estadoActivo = filters.estadoActivo;
    }

    const response = await apiClient.get<RawUsersListResponse>('/admin/users', params);
    const normalizedUsers = (Array.isArray(response.data) ? response.data : []).map(
      normalizeAdminUser
    );

    return {
      success: response.success,
      total: typeof response.total === 'number' ? response.total : normalizedUsers.length,
      count: typeof response.count === 'number' ? response.count : normalizedUsers.length,
      summary: response.summary ?? buildFallbackSummary(normalizedUsers),
      data: normalizedUsers,
    };
  },

  /**
   * Crea una nueva cuenta de administrador o subadministrador.
   */
  async createUser(payload: CreateUserPayload): Promise<UserMutationResponse> {
    const body: CreateUserPayload = {
      nombreCompleto: payload.nombreCompleto.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      rol: payload.rol,
      ...(payload.rolId !== undefined ? { rolId: payload.rolId } : {}),
    };

    const response = await apiClient.post<RawUserMutationResponse>('/admin/users', body);
    return {
      message: response.message || 'Usuario creado exitosamente',
      data: normalizeAdminUser(response.data),
    };
  },

  /**
   * Actualiza datos, rol, contraseña o estado activo (baja lógica) de una cuenta.
   */
  async updateUser(id: string, payload: UpdateUserPayload): Promise<UserMutationResponse> {
    const body: UpdateUserPayload = {
      ...(payload.nombreCompleto !== undefined
        ? { nombreCompleto: payload.nombreCompleto.trim() }
        : {}),
      ...(payload.rol !== undefined ? { rol: payload.rol } : {}),
      ...(payload.rolId !== undefined ? { rolId: payload.rolId } : {}),
      ...(payload.estadoActivo !== undefined ? { estadoActivo: payload.estadoActivo } : {}),
      ...(payload.password !== undefined && payload.password !== ''
        ? { password: payload.password }
        : {}),
    };

    const response = await apiClient.patch<RawUserMutationResponse>(`/admin/users/${id}`, body);
    return {
      message: response.message || 'Usuario actualizado exitosamente',
      data: normalizeAdminUser(response.data),
    };
  },

  /**
   * Elimina permanentemente una cuenta administrativa que ya se encuentre desactivada.
   */
  async deleteUser(id: string): Promise<UserDeleteResponse> {
    const response = await apiClient.delete<RawUserDeleteResponse>(`/admin/users/${id}`);
    return {
      message: response.message || 'Usuario eliminado exitosamente',
      id: response.data?.id || id,
    };
  },
};

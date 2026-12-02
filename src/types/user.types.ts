import type { RoleName } from './auth.types';

/**
 * Tipos para la gestión de cuentas administrativas (CU06, RF-11).
 */

export interface RoleOption {
  id: number;
  nombre: RoleName;
  descripcion: string | null;
}

export interface AdminUserItem {
  id: string;
  nombreCompleto: string;
  email: string;
  rolId: number;
  rol: RoleName;
  estadoActivo: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface UsersSummary {
  total: number;
  activos: number;
  inactivos: number;
  administradores: number;
  subadministradores: number;
}

export type UserStatusFilter = 'all' | 'true' | 'false';

export interface UserFilters {
  search: string;
  rol: RoleName | '';
  estadoActivo: UserStatusFilter;
  limit: number;
  offset: number;
}

export interface UsersListResponse {
  success: boolean;
  total: number;
  count: number;
  summary: UsersSummary;
  data: AdminUserItem[];
}

export interface CreateUserPayload {
  nombreCompleto: string;
  email: string;
  password: string;
  rol: RoleName;
  rolId?: number;
}

export interface UpdateUserPayload {
  nombreCompleto?: string;
  rol?: RoleName;
  rolId?: number;
  estadoActivo?: boolean;
  password?: string;
}

export interface UserMutationResponse {
  message: string;
  data: AdminUserItem;
}

export interface UserDeleteResponse {
  message: string;
  id: string;
}

export interface PasswordRuleCheck {
  id: string;
  label: string;
  valid: boolean;
}

export interface PasswordStrengthEvaluation {
  rules: PasswordRuleCheck[];
  passedCount: number;
  isValid: boolean;
  level: 'empty' | 'weak' | 'medium' | 'strong';
}

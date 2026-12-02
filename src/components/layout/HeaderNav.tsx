'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '../../hooks/useAuth';

export function HeaderNav() {
  const { user, isAuthenticated, isHydrated, isAdmin, isSubAdmin } = useAuth();
  const canAccessAdmin = isHydrated && isAuthenticated && (isAdmin || isSubAdmin);
  const shortRole = user?.rol === 'ADMINISTRADOR' ? 'Admin' : 'Subadmin';

  return (
    <nav className="flex items-center gap-3 sm:gap-4 text-sm font-medium" aria-label="Navegación principal">
      {canAccessAdmin ?? (
        <Link
          href="/search"
          className="text-slate-700 hover:text-[#006837] transition px-2 py-1 text-xs sm:text-sm font-semibold"
        >
          Buscar
        </Link>
      )}
      {canAccessAdmin ?? (
        <Link
          href="/admin/explorer"
          className="text-slate-700 hover:text-[#006837] transition px-2 py-1 text-xs sm:text-sm font-semibold"
        >
          Carpetas
        </Link>
      )}

      {canAccessAdmin ? (
        <Link
          href="/admin/dashboard"
          className="inline-flex items-center gap-2 rounded-lg border border-[#282F2B] bg-[#121513] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:border-[#C3D730] transition focus:outline-none focus:ring-2 focus:ring-[#006837] focus:ring-offset-1"
          title={user ? `Sesión activa: ${user.nombreCompleto} (${user.rol})` : 'Panel Admin'}
        >
          <span className="h-2 w-2 rounded-full bg-[#C3D730]" aria-hidden="true" />
          <span>Panel Admin</span>
          <span className="hidden sm:inline rounded bg-[#C3D730] px-1.5 py-0.5 text-[10px] font-extrabold text-[#121513]">
            {shortRole}
          </span>
        </Link>
      ) : (
        <Link
          href="/login"
          className="rounded-lg border border-[#B2C622] bg-[#C3D730] px-3.5 py-1.5 text-xs font-bold text-[#121513] shadow-xs hover:bg-[#B2C622] transition focus:outline-none focus:ring-2 focus:ring-[#006837] focus:ring-offset-1"
        >
          Acceso Admin
        </Link>
      )}
    </nav>
  );
}

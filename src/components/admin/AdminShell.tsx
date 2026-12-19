'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../hooks/useAuth';
import { getInitials } from '../../utils/passwordValidator';

interface NavItem {
  href: string;
  label: string;
  shortTitle: string;
  shortcut: string;
  group: 'overview' | 'repository' | 'security';
  icon: React.ReactNode;
}

function getSectionTitle(pathname: string): string {
  if (pathname.startsWith('/admin/documents')) return 'Documentos';
  if (pathname.startsWith('/admin/explorer')) return 'Carpetas';
  if (pathname.startsWith('/admin/users')) return 'Usuarios';
  return 'Resumen';
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const {
    user,
    token,
    isAuthenticated,
    isHydrated,
    logout,
    verifySession,
    isAdmin,
  } = useAuth();

  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
  const [isPinned, setIsPinned] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [userMenuOpen, setUserMenuOpen] = useState<boolean>(false);

  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const lastGPressRef = useRef<number>(0);

  const isRestrictedRoute = pathname.startsWith('/admin/users') && !isAdmin;
  const isSessionVerified = Boolean(token && verifiedToken === token);
  const isSidebarExpanded = isPinned || isHovered;
  const currentSection = getSectionTitle(pathname);

  useEffect(() => {
    if (!isHydrated) return;

    if (!isAuthenticated || !token) {
      const returnParam = pathname.startsWith('/admin')
        ? `?returnTo=${encodeURIComponent(pathname)}`
        : '';
      router.replace(`/login${returnParam}`);
      return;
    }

    if (verifiedToken === token) return;

    let cancelled = false;
    (async () => {
      const freshUser = await verifySession();
      if (cancelled) return;
      if (freshUser) {
        setVerifiedToken(token);
      } else {
        logout('session_expired');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isHydrated, isAuthenticated, token, verifiedToken, pathname, router, verifySession, logout]);

  useEffect(() => {
    if (isHydrated && isAuthenticated && user && isSessionVerified && isRestrictedRoute) {
      router.replace('/admin/dashboard');
    }
  }, [isHydrated, isAuthenticated, user, isSessionVerified, isRestrictedRoute, router]);

  useEffect(() => {
    if (!userMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    const handleShortcuts = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = event.key.toLowerCase();
      const now = Date.now();

      if (key === 'g') {
        lastGPressRef.current = now;
        return;
      }

      if (now - lastGPressRef.current <= 900) {
        lastGPressRef.current = 0;
        if (key === 'd') router.push('/admin/dashboard');
        else if (key === 'm') router.push('/admin/documents');
        else if (key === 'c') router.push('/admin/explorer');
        else if (key === 'u' && isAdmin) router.push('/admin/users');
      }
    };

    window.addEventListener('keydown', handleShortcuts);
    return () => window.removeEventListener('keydown', handleShortcuts);
  }, [router, isAdmin]);

  if (!isHydrated || (isAuthenticated && !isSessionVerified)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8F3]">
        <div className="text-center" role="status" aria-live="polite">
          <div className="w-8 h-8 mx-auto border-3 border-[#006837] border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs font-medium text-slate-600">
            Verificando credenciales administrativas...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const navItems: NavItem[] = [
    {
      href: '/admin/dashboard',
      label: 'Resumen',
      shortTitle: 'Resumen',
      shortcut: 'D',
      group: 'overview',
      icon: (
        <svg className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
      ),
    },
    {
      href: '/admin/documents',
      label: 'Documentos',
      shortTitle: 'Documentos',
      shortcut: 'M',
      group: 'repository',
      icon: (
        <svg className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
      ),
    },
    {
      href: '/admin/explorer',
      label: 'Carpetas',
      shortTitle: 'Carpetas',
      shortcut: 'C',
      group: 'repository',
      icon: (
        <svg className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
          />
        </svg>
      ),
    },
    ...(isAdmin
      ? [
          {
            href: '/admin/users',
            label: 'Usuarios',
            shortTitle: 'Usuarios',
            shortcut: 'U',
            group: 'security' as const,
            icon: (
              <svg className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            ),
          },
        ]
      : []),
  ];

  const overviewItems = navItems.filter((item) => item.group === 'overview');
  const repositoryItems = navItems.filter((item) => item.group === 'repository');
  const securityItems = navItems.filter((item) => item.group === 'security');

  const renderNavLink = (item: NavItem, showText: boolean, onNavigate?: () => void) => {
    const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        title={!showText ? `${item.label} (G luego ${item.shortcut})` : undefined}
        aria-current={isActive ? 'page' : undefined}
        className={`relative group flex items-center gap-3 h-9 rounded-lg px-2.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#C3D730] ${
          isActive
            ? 'bg-[#1F2621] text-white'
            : 'text-[#878787] hover:bg-[#1A1F1C] hover:text-white'
        }`}
      >
        {isActive && (
          <span
            className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#C3D730]"
            aria-hidden="true"
          />
        )}
        <span className={isActive ? 'text-[#C3D730]' : 'text-[#878787] group-hover:text-[#C3D730] transition-colors'}>
          {item.icon}
        </span>

        {showText && (
          <>
            <span className="truncate flex-1">{item.label}</span>
            <span className="hidden lg:inline-flex items-center gap-0.5 text-[10px] font-mono text-[#878787] opacity-0 group-hover:opacity-100 transition-opacity">
              <kbd className="rounded bg-[#121513] border border-[#282F2B] px-1 py-0.5 leading-none text-[#B3B3B3]">
                G
              </kbd>
              <kbd className="rounded bg-[#121513] border border-[#282F2B] px-1 py-0.5 leading-none text-[#B3B3B3]">
                {item.shortcut}
              </kbd>
            </span>
          </>
        )}
      </Link>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F3]">
      {/* Topbar único estilo Studio UTS */}
      <header className="sticky top-0 z-40 h-12 bg-[#121513] border-b border-[#282F2B] text-slate-200 px-3 flex items-center justify-between gap-3">
        {/* Izquierda: Logo + Breadcrumb contextual + Rol */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Abrir menú de navegación"
            className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-[#B3B3B3] hover:bg-[#1A1F1C] hover:text-white transition"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <Link
            href="/admin/dashboard"
            className="inline-flex items-center justify-center h-7 px-2 rounded-md bg-[#C3D730] text-[#121513] font-black text-xs tracking-wider hover:bg-[#B2C622] transition shrink-0"
            title="Panel Administrativo UTS"
          >
            UTS
          </Link>

          <span className="text-[#878787]/50 text-sm select-none hidden sm:inline">/</span>

          <span className="hidden sm:inline text-xs text-[#B3B3B3] truncate">
            Base Documental
          </span>

          <span className="text-[#878787]/50 text-sm select-none">/</span>

          <span className="text-xs font-semibold text-white truncate">{currentSection}</span>

          <span
            className={`hidden sm:inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide border shrink-0 ${
              isAdmin
                ? 'bg-[#C3D730]/15 text-[#C3D730] border-[#C3D730]/40'
                : 'bg-blue-500/15 text-blue-300 border-blue-400/30'
            }`}
          >
            {user.rol}
          </span>
        </div>

        {/* Derecha: Acceso al Buscador Público + Menú de Cuenta */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#282F2B] bg-[#1A1F1C] px-3 py-1 text-xs font-medium text-slate-200 hover:border-[#C3D730]/70 hover:text-white transition"
            title="Abrir buscador público institucional"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#C3D730]" aria-hidden="true" />
            <span className="hidden sm:inline">Buscador Público</span>
            <span className="sm:hidden">Buscador</span>
            <svg className="w-3 h-3 text-[#878787]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </Link>

          {/* Dropdown compacto de usuario */}
          <div className="relative" ref={userMenuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              aria-label="Menú de cuenta administrativa"
              className="inline-flex items-center gap-2 rounded-full border border-[#282F2B] bg-[#1A1F1C] pl-1 pr-2.5 py-0.5 hover:border-[#C3D730]/60 transition focus:outline-none focus:ring-2 focus:ring-[#C3D730]"
            >
              <span className="h-6 w-6 rounded-full bg-[#C3D730]/20 border border-[#C3D730]/50 text-[#C3D730] text-[10px] font-extrabold flex items-center justify-center">
                {getInitials(user.nombreCompleto)}
              </span>
              <span className="hidden md:inline text-xs font-medium text-slate-200 max-w-[130px] truncate">
                {user.nombreCompleto}
              </span>
              <svg className="w-3.5 h-3.5 text-[#878787]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {userMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 rounded-xl border border-[#282F2B] bg-[#1A1F1C] p-2 shadow-2xl z-50 text-xs text-slate-200"
              >
                <div className="px-3 py-2.5 border-b border-[#282F2B]">
                  <p className="font-bold text-white truncate">{user.nombreCompleto}</p>
                  <p className="text-[11px] text-[#878787] font-mono truncate mt-0.5">
                    {user.email}
                  </p>
                  <span
                    className={`inline-block mt-2 rounded px-1.5 py-0.5 text-[10px] font-bold border ${
                      isAdmin
                        ? 'bg-[#C3D730]/15 text-[#C3D730] border-[#C3D730]/40'
                        : 'bg-blue-500/15 text-blue-300 border-blue-400/30'
                    }`}
                  >
                    {user.rol}
                  </span>
                </div>

                <div className="pt-1.5 space-y-0.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout('manual');
                    }}
                    className="flex items-center gap-2 w-full rounded-lg px-3 py-2 text-left text-red-400 hover:bg-red-950/40 hover:text-red-300 transition"
                  >
                    <span>Cerrar Sesión</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Cuerpo principal: Sidebar colapsable + Contenido claro UTS */}
      <div className="flex-1 flex relative">
        {/* Espaciador de escritorio para evitar saltos cuando el rail se expande al hover */}
        <div
          className={`hidden md:block shrink-0 transition-[width] duration-200 ease-out ${
            isPinned ? 'w-56' : 'w-14'
          }`}
          aria-hidden="true"
        />

        {/* Rail lateral de escritorio (colapsado 56px -> expandido 224px en hover o pin) */}
        <aside
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          aria-label="Menú lateral administrativo"
          className={`hidden md:flex fixed top-12 bottom-0 left-0 z-30 flex-col justify-between bg-[#121513] border-r border-[#282F2B] transition-[width] duration-200 ease-out overflow-hidden ${
            isSidebarExpanded ? 'w-56 shadow-2xl' : 'w-14'
          }`}
        >
          <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-2.5">
            <div className="space-y-1">
              {overviewItems.map((item) => renderNavLink(item, isSidebarExpanded))}
            </div>

            <div className="border-t border-[#282F2B] pt-2.5 space-y-1">
              {repositoryItems.map((item) => renderNavLink(item, isSidebarExpanded))}
            </div>

            {securityItems.length > 0 && (
              <div className="border-t border-[#282F2B] pt-2.5 space-y-1">
                {securityItems.map((item) => renderNavLink(item, isSidebarExpanded))}
              </div>
            )}
          </nav>

          {/* Pie del rail: fijar / contraer y cerrar sesión */}
          <div className="border-t border-[#282F2B] p-2 space-y-1">
            <button
              type="button"
              onClick={() => setIsPinned((prev) => !prev)}
              title={isPinned ? 'Contraer menú lateral' : 'Fijar menú lateral abierto'}
              aria-label={isPinned ? 'Contraer menú lateral' : 'Fijar menú lateral abierto'}
              className={`w-full flex items-center gap-3 h-9 rounded-lg px-2.5 text-xs font-medium transition-colors ${
                isPinned
                  ? 'bg-[#1F2621] text-[#C3D730]'
                  : 'text-[#878787] hover:bg-[#1A1F1C] hover:text-white'
              }`}
            >
              <svg className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M4 5a1 1 0 011-1h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm5-1v16"
                />
              </svg>
              {isSidebarExpanded && (
                <span className="truncate">{isPinned ? 'Contraer menú' : 'Fijar menú'}</span>
              )}
            </button>
          </div>
        </aside>

        {/* Drawer móvil */}
        {mobileOpen && (
          <div className="md:hidden fixed inset-0 top-12 z-40 flex">
            <div
              className="fixed inset-0 top-12 bg-black/50 backdrop-blur-[1px]"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <aside
              aria-label="Menú administrativo móvil"
              className="relative z-10 w-64 max-w-[82vw] bg-[#121513] border-r border-[#282F2B] p-3 flex flex-col justify-between"
            >
              <nav className="space-y-3">
                <div className="space-y-1">
                  {overviewItems.map((item) =>
                    renderNavLink(item, true, () => setMobileOpen(false))
                  )}
                </div>
                <div className="border-t border-[#282F2B] pt-2.5 space-y-1">
                  {repositoryItems.map((item) =>
                    renderNavLink(item, true, () => setMobileOpen(false))
                  )}
                </div>
                {securityItems.length > 0 && (
                  <div className="border-t border-[#282F2B] pt-2.5 space-y-1">
                    {securityItems.map((item) =>
                      renderNavLink(item, true, () => setMobileOpen(false))
                    )}
                  </div>
                )}
              </nav>

              <div className="border-t border-[#282F2B] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout('manual');
                  }}
                  className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-950/40"
                >
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Área de Contenido Principal (Superficie clara institucional UTS) */}
        <section className="flex-1 min-w-0 p-5 sm:p-6 lg:p-8 bg-[#F6F8F3] overflow-y-auto">
          {isRestrictedRoute ? (
            <div className="max-w-lg mx-auto mt-12 rounded-xl border border-amber-200 bg-amber-50 p-6 text-center">
              <h2 className="text-sm font-bold text-amber-900">Acceso restringido por rol</h2>
              <p className="mt-1 text-xs text-amber-800">
                Esta sección es exclusiva para usuarios con rol ADMINISTRADOR. Redirigiendo al panel
                principal...
              </p>
            </div>
          ) : (
            children
          )}
        </section>
      </div>
    </div>
  );
}

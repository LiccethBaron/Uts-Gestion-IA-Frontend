'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HeaderNav } from './HeaderNav';

export function PublicHeader() {
  const pathname = usePathname();

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E7DC] shadow-xs">
      {/* Franja superior verde institucional UTS (Pantone 382 C) */}
      <div className="h-1 w-full bg-[#C3D730]" aria-hidden="true" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo y Nombre Institucional */}
        <Link href="/search" className="flex items-center gap-3 group min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#121513] text-[#C3D730] font-black flex items-center justify-center text-base tracking-wider shadow-xs border-b-2 border-[#C3D730] group-hover:bg-[#1A1F1C] transition shrink-0">
            UTS
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-bold text-[#121513] group-hover:text-[#006837] transition truncate">
              Base Documental
            </span>
            <span className="text-xs text-[#878787] truncate">
              Universitaria Tecnológica de Santander
            </span>
          </div>
        </Link>

        {/* Navegación y Accesos */}
        <HeaderNav />
      </div>
    </header>
  );
}

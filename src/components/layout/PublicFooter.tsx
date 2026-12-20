'use client';

import React from 'react';
import { usePathname } from 'next/navigation';

export function PublicFooter() {
  const pathname = usePathname();

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="border-t border-[#E2E7DC] bg-white py-6 text-center text-xs text-slate-600">
      <div className="max-w-7xl mx-auto px-4">
        <p className="font-medium text-[#121513]">
          © 2026 Universitaria Tecnológica de Santander · Base Documental
        </p>
        <p className="mt-1 text-[#878787]">
          Repositorio institucional asistido por IA · Consulta pública de solo lectura
        </p>
      </div>
    </footer>
  );
}

import React from 'react';

export function UsersTableSkeleton() {
  return (
    <div
      className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden"
      aria-busy="true"
      aria-label="Cargando usuarios administrativos"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold">
            <tr>
              <th className="py-3 px-4">Usuario</th>
              <th className="py-3 px-4">Correo Electrónico</th>
              <th className="py-3 px-4">Rol</th>
              <th className="py-3 px-4">Estado</th>
              <th className="py-3 px-4">Fecha de Registro</th>
              <th className="py-3 px-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 animate-pulse">
            {Array.from({ length: 5 }).map((_, index) => (
              <tr key={index}>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-slate-200 shrink-0" />
                    <div className="h-3.5 w-36 rounded bg-slate-200" />
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <div className="h-3.5 w-44 rounded bg-slate-100" />
                </td>
                <td className="py-3.5 px-4">
                  <div className="h-5 w-28 rounded bg-slate-200" />
                </td>
                <td className="py-3.5 px-4">
                  <div className="h-5 w-16 rounded bg-slate-100" />
                </td>
                <td className="py-3.5 px-4">
                  <div className="h-3.5 w-24 rounded bg-slate-100" />
                </td>
                <td className="py-3.5 px-4">
                  <div className="flex justify-end gap-2">
                    <div className="h-7 w-14 rounded bg-slate-100" />
                    <div className="h-7 w-20 rounded bg-slate-100" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

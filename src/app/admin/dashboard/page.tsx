import React from 'react';
import Link from 'next/link';

export const instant = false;

export default function AdminDashboardPage() {
  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Bloque Superior 2 Columnas: Métricas Institucionales + Lienzo Punteado Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Columna Izquierda: Identidad + Cuadrícula 2x2 de Indicadores */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121513] tracking-tight">
                Panel Principal
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#121513] px-2.5 py-0.5 text-[11px] font-bold text-[#C3D730]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C3D730]" aria-hidden="true" />
                Operativo
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              Estado del repositorio institucional, consultas semánticas y actividad reciente.
            </p>
          </div>

          {/* Grid 2x2 estilo tarjetas de estado con caja de ícono */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs hover:border-[#C3D730] transition flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-[#121513] text-[#C3D730] flex items-center justify-center shrink-0 border border-[#282F2B]">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="7" cy="9" r="1.8" />
                  <circle cx="12" cy="9" r="1.8" />
                  <circle cx="17" cy="9" r="1.8" />
                  <circle cx="7" cy="15" r="1.8" />
                  <circle cx="12" cy="15" r="1.8" />
                  <circle cx="17" cy="15" r="1.8" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#878787]">
                  Documentos Indexados
                </span>
                <p className="text-lg font-extrabold text-[#121513] leading-tight mt-0.5">1,248</p>
                <span className="text-[11px] font-semibold text-[#006837]">
                  100% en pgvector
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs hover:border-[#C3D730] transition flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-[#F4F8D3] text-[#006837] flex items-center justify-center shrink-0 border border-[#D4E27B]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#878787]">
                  Consultas Semánticas
                </span>
                <p className="text-lg font-extrabold text-[#121513] leading-tight mt-0.5">8,492</p>
                <span className="text-[11px] text-slate-500">Últimos 30 días</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs hover:border-[#C3D730] transition flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-200/80">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#878787]">
                  Precisión IA
                </span>
                <p className="text-lg font-extrabold text-blue-700 leading-tight mt-0.5">91.4%</p>
                <span className="text-[11px] font-semibold text-[#006837]">
                  Top-5 ≥ 85%
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs hover:border-[#C3D730] transition flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-[#F0F2EC] text-[#121513] flex items-center justify-center shrink-0 border border-[#DCE1D6]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#878787]">
                  Descargas Seguras
                </span>
                <p className="text-lg font-extrabold text-[#121513] leading-tight mt-0.5">3,120</p>
                <span className="text-[11px] text-slate-500">Dropbox (Solo lectura)</span>
              </div>
            </div>
          </div>

          {/* Accesos rápidos */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link
              href="/admin/documents"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#B2C622] bg-[#C3D730] px-3.5 py-2 text-xs font-bold text-[#121513] shadow-xs hover:bg-[#B2C622] transition"
            >
              <span>Gestionar Documentos</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/admin/explorer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DACF] bg-white px-3.5 py-2 text-xs font-semibold text-[#121513] shadow-xs hover:border-[#C3D730] hover:bg-[#FAFBF8] transition"
            >
              <span>Administrar Carpetas</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        {/* Columna Derecha: Panel Grafito Oscuro con Grilla Punteada (estilo Studio) */}
        <div className="lg:col-span-6 rounded-2xl border border-[#282F2B] bg-uts-dots min-h-[290px] p-6 relative flex items-center justify-center shadow-sm overflow-hidden">
          <div className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-lg border border-[#282F2B] bg-[#1A1F1C]/95 px-2.5 py-1 text-[11px] font-medium text-[#B3B3B3]">
            <span className="h-2 w-2 rounded-full bg-[#C3D730]" aria-hidden="true" />
            <span>pgvector · HNSW</span>
          </div>

          <div className="w-full max-w-sm rounded-xl border border-[#2E3631] bg-[#1A1F1C]/95 backdrop-blur-xs p-5 shadow-2xl text-white">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-lg bg-[#C3D730]/15 border border-[#C3D730]/40 text-[#C3D730] flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
                    />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-white truncate">
                    Repositorio Principal UTS
                  </h2>
                  <p className="text-[11px] text-[#B3B3B3] truncate">
                    PostgreSQL 16 · Dropbox Institucional
                  </p>
                  <p className="text-[10px] font-mono text-[#878787] mt-0.5">
                    embeddings-768d · Solo lectura
                  </p>
                </div>
              </div>

              <span className="rounded-md bg-[#C3D730] px-1.5 py-0.5 text-[10px] font-black text-[#121513] shrink-0">
                UTS
              </span>
            </div>

            <div className="mt-4 pt-3 border-t border-[#282F2B] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#B3B3B3]">
              <span>
                Vector <strong className="text-[#C3D730]">100%</strong>
              </span>
              <span className="text-[#282F2B]">•</span>
              <span>
                Umbral <strong className="text-white">≥ 0.60</strong>
              </span>
              <span className="text-[#282F2B]">•</span>
              <span>
                Auth <strong className="text-white">JWT HS256</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Franja Resumen + Tabla de Auditoría (RF-14) */}
      <div className="rounded-2xl border border-[#E2E7DC] bg-white shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E7DC] bg-[#FAFBF8] px-6 py-4">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <h2 className="text-sm font-bold text-[#121513]">
              Actividad Reciente
            </h2>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span>
                <strong className="text-[#121513] font-bold">8,492</strong> Consultas
              </span>
              <span>
                <strong className="text-[#006837] font-bold">91.4%</strong> Precisión Top-5
              </span>
            </div>
          </div>
          <span className="rounded-full border border-[#D4DACF] bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            Últimos 30 días
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="border-b border-[#E2E7DC] bg-[#F6F8F3] text-[#121513] font-semibold">
              <tr>
                <th className="py-3 px-5">Fecha y Hora</th>
                <th className="py-3 px-5">Tipo de Evento</th>
                <th className="py-3 px-5">Consulta o Documento</th>
                <th className="py-3 px-5 text-right">Resultados</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFE8]">
              <tr className="hover:bg-[#FAFBF8] transition-colors">
                <td className="py-3 px-5 font-mono text-[11px] text-slate-500">Hoy 15:42</td>
                <td className="py-3 px-5">
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold border border-blue-200 text-[10px]">
                    BÚSQUEDA SEMÁNTICA
                  </span>
                </td>
                <td className="py-3 px-5 text-[#121513] font-medium">
                  &ldquo;requisitos de homologacion de materias&rdquo;
                </td>
                <td className="py-3 px-5 text-right font-bold text-[#121513]">7</td>
              </tr>
              <tr className="hover:bg-[#FAFBF8] transition-colors">
                <td className="py-3 px-5 font-mono text-[11px] text-slate-500">Hoy 15:20</td>
                <td className="py-3 px-5">
                  <span className="px-2 py-0.5 rounded-md bg-[#F4F8D3] text-[#006837] font-semibold border border-[#D2DF72] text-[10px]">
                    DESCARGA
                  </span>
                </td>
                <td className="py-3 px-5 text-[#121513] font-medium">
                  MAN-SGC-002 Manual del Sistema de Calidad
                </td>
                <td className="py-3 px-5 text-right font-bold text-[#121513]">1</td>
              </tr>
              <tr className="hover:bg-[#FAFBF8] transition-colors">
                <td className="py-3 px-5 font-mono text-[11px] text-slate-500">Hoy 14:05</td>
                <td className="py-3 px-5">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold border border-slate-200 text-[10px]">
                    BÚSQUEDA CONVENCIONAL
                  </span>
                </td>
                <td className="py-3 px-5 text-[#121513] font-medium">
                  &ldquo;calendario academico 2024&rdquo;
                </td>
                <td className="py-3 px-5 text-right font-bold text-[#121513]">12</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

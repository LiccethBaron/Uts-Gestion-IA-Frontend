'use client';

import React, { useMemo, useState } from 'react';
import {
  DocumentFormat,
  DocumentItem,
  SearchFolderBreadcrumb,
  SearchFolderItem,
  SearchPagination,
} from '../../types/document.types';
import { UseSearchFilters } from '../../hooks/useSearch';
import { getFormatBadgeClasses } from '../../utils/formatters';

type ViewMode = 'grid' | 'list';

interface ConventionalFolderBrowserProps {
  query: string;
  filters: UseSearchFilters;
  currentFolder: SearchFolderItem | null;
  breadcrumbs: SearchFolderBreadcrumb[];
  carpetas: SearchFolderItem[];
  documents: DocumentItem[];
  totalCount: number;
  tiempoRespuestaMs: number | null;
  pagination: SearchPagination | null;
  page: number;
  pageSize: number;
  isLoading: boolean;
  hasInvalidYearInput: boolean;
  error: string | null;
  actionError: string | null;
  onFilterChange: <K extends keyof UseSearchFilters>(
    key: K,
    value: UseSearchFilters[K]
  ) => void;
  onClearDocumentFilters: () => void;
  onClearQueryAndFilters: () => void;
  onNavigateToFolder: (folderId?: string) => void;
  onPageChange: (nextPage: number) => void;
  onPreview: (documentId: string) => void;
  onDownload: (documentId: string) => void;
  onRetry: () => void;
  onDismissActionError: () => void;
}

const FORMAT_OPTIONS: ReadonlyArray<{ value: DocumentFormat | ''; label: string }> = [
  { value: '', label: 'Todos los formatos' },
  { value: 'pdf', label: 'PDF (.pdf)' },
  { value: 'docx', label: 'Word (.docx)' },
  { value: 'doc', label: 'Word 97–2003 (.doc)' },
  { value: 'xlsx', label: 'Excel (.xlsx)' },
  { value: 'xls', label: 'Excel 97–2003 (.xls)' },
];

const TYPE_OPTIONS: readonly string[] = [
  'Todos los tipos',
  'Manual',
  'Procedimiento',
  'Guía',
  'Formato',
  'Matriz',
  'Resolución',
  'Reglamento',
  'Acuerdo',
  'Política',
];

function formatSubfolderCount(count: number): string {
  return count === 1 ? '1 subcarpeta' : `${count} subcarpetas`;
}

function formatDocumentSummary(direct: number, recursive: number): string {
  if (recursive === direct) {
    return direct === 1 ? '1 documento' : `${direct} documentos`;
  }
  const totalLabel = recursive === 1 ? '1 doc. total' : `${recursive} docs. total`;
  const directLabel = direct === 1 ? '1 directo' : `${direct} directos`;
  return `${totalLabel} (${directLabel})`;
}

export const ConventionalFolderBrowser: React.FC<ConventionalFolderBrowserProps> = ({
  query,
  filters,
  currentFolder,
  breadcrumbs,
  carpetas,
  documents,
  totalCount,
  tiempoRespuestaMs,
  pagination,
  page,
  pageSize,
  isLoading,
  hasInvalidYearInput,
  error,
  actionError,
  onFilterChange,
  onClearDocumentFilters,
  onClearQueryAndFilters,
  onNavigateToFolder,
  onPageChange,
  onPreview,
  onDownload,
  onRetry,
  onDismissActionError,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const activeDocFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.formato) count += 1;
    if (filters.tipo) count += 1;
    if (filters.anio?.trim()) count += 1;
    return count;
  }, [filters.formato, filters.tipo, filters.anio]);

  const hasTextSearch = query.trim().length >= 2;
  const hasAnyActiveFilterOrQuery = activeDocFiltersCount > 0 || query.trim().length > 0;
  const canGoUp = Boolean(currentFolder?.carpetaPadreId);

  const totalPages = pagination?.totalPages ?? Math.ceil(totalCount / pageSize);
  const hasPrevPage = pagination?.hasPrevPage ?? page > 1;
  const hasNextPage = pagination?.hasNextPage ?? page < totalPages;
  const rangeStart = totalCount === 0 || documents.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = documents.length === 0 ? 0 : (page - 1) * pageSize + documents.length;

  const handleGoUp = () => {
    if (!currentFolder?.carpetaPadreId) return;
    if (breadcrumbs.length >= 2) {
      const parentCrumb = breadcrumbs[breadcrumbs.length - 2];
      onNavigateToFolder(parentCrumb.carpetaPadreId ? parentCrumb.id : undefined);
      return;
    }
    onNavigateToFolder(currentFolder.carpetaPadreId);
  };

  const handleBreadcrumbClick = (crumb: SearchFolderBreadcrumb) => {
    onNavigateToFolder(crumb.carpetaPadreId ? crumb.id : undefined);
  };

  return (
    <div className="w-full space-y-5">
      {/* Barra superior horizontal: Breadcrumbs, Subir nivel, Filtros compactos y Vista */}
      <section
        aria-label="Navegación y filtros del explorador convencional"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5"
      >
        {/* Fila 1: Navegación jerárquica + selector de vista */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
            {canGoUp && (
              <button
                type="button"
                onClick={handleGoUp}
                aria-label="Subir un nivel de carpeta"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 shrink-0"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 10l7-7m0 0l7 7m-7-7v18"
                  />
                </svg>
                <span>Subir nivel</span>
              </button>
            )}

            <nav aria-label="Ruta de carpetas" className="flex flex-wrap items-center gap-1 text-xs min-w-0">
              {isLoading && breadcrumbs.length === 0 ? (
                <span className="inline-block h-5 w-48 animate-pulse rounded bg-slate-200" />
              ) : breadcrumbs.length > 0 ? (
                breadcrumbs.map((crumb, index) => {
                  const isLast = index === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={crumb.id}>
                      {index > 0 && (
                        <span aria-hidden="true" className="text-slate-300 px-0.5 select-none">
                          /
                        </span>
                      )}
                      {isLast && !hasTextSearch ? (
                        <span
                          aria-current="page"
                          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 font-bold text-emerald-800 border border-emerald-200"
                        >
                          <svg
                            className="w-3.5 h-3.5 text-emerald-700 shrink-0"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                          </svg>
                          <span className="truncate max-w-[240px] sm:max-w-xs">{crumb.nombre}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleBreadcrumbClick(crumb)}
                          aria-current={isLast ? 'page' : undefined}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 transition focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                            isLast
                              ? 'bg-emerald-50 font-bold text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                              : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          {index === 0 && (
                            <svg
                              className="w-3.5 h-3.5 text-emerald-700 shrink-0"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                            </svg>
                          )}
                          <span className="truncate max-w-[180px] sm:max-w-[220px]">
                            {crumb.nombre}
                          </span>
                        </button>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                  <svg
                    className="w-3.5 h-3.5 text-emerald-700 shrink-0"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                  </svg>
                  <span>Base Documental</span>
                </span>
              )}
            </nav>
          </div>

          {/* Selector de vista Cuadrícula / Lista */}
          <div
            role="group"
            aria-label="Seleccionar tipo de vista"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 shrink-0"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                viewMode === 'grid'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                />
              </svg>
              <span>Cuadrícula</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                viewMode === 'list'
                  ? 'bg-white text-emerald-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
              <span>Lista</span>
            </button>
          </div>
        </div>

        {/* Fila 2: Filtros compactos en línea (sin fechas de modificación) + conteos */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-end gap-3">
            {/* Formato */}
            <div className="min-w-[155px]">
              <label
                htmlFor="conv-filter-format"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Formato
              </label>
              <select
                id="conv-filter-format"
                value={filters.formato || ''}
                onChange={(e) =>
                  onFilterChange('formato', (e.target.value as DocumentFormat) || undefined)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              >
                {FORMAT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Tipo Documental */}
            <div className="min-w-[155px]">
              <label
                htmlFor="conv-filter-type"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Tipo Documental
              </label>
              <select
                id="conv-filter-type"
                value={filters.tipo || 'Todos los tipos'}
                onChange={(e) =>
                  onFilterChange(
                    'tipo',
                    e.target.value === 'Todos los tipos' ? undefined : e.target.value
                  )
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              >
                {TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            {/* Año */}
            <div className="w-28">
              <label
                htmlFor="conv-filter-year"
                className="block text-[11px] font-medium text-slate-600 mb-1"
              >
                Año
              </label>
              <input
                id="conv-filter-year"
                type="number"
                min={1980}
                max={2100}
                placeholder="Ej. 2026"
                value={filters.anio ?? ''}
                onChange={(e) => onFilterChange('anio', e.target.value || undefined)}
                className={`w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs text-slate-800 shadow-xs focus:outline-none focus:ring-1 ${
                  hasInvalidYearInput
                    ? 'border-amber-400 focus:border-amber-500 focus:ring-amber-500'
                    : 'border-slate-300 focus:border-emerald-600 focus:ring-emerald-600'
                }`}
              />
            </div>

            {activeDocFiltersCount > 0 && (
              <button
                type="button"
                onClick={onClearDocumentFilters}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <span>Limpiar</span>
                <span className="inline-flex items-center justify-center rounded-full bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {activeDocFiltersCount}
                </span>
              </button>
            )}
          </div>

          {/* Resumen de estado y tiempos */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {isLoading ? (
              <span>Consultando repositorio...</span>
            ) : (
              <>
                <span>
                  <strong className="text-slate-800">{carpetas.length}</strong>{' '}
                  {carpetas.length === 1 ? 'carpeta' : 'carpetas'} ·{' '}
                  <strong className="text-slate-800">{totalCount}</strong>{' '}
                  {totalCount === 1 ? 'documento' : 'documentos'}
                </span>
                {filters.carpetaId && (hasTextSearch || activeDocFiltersCount > 0) && (
                  <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                    Incluye subcarpetas
                  </span>
                )}
                {tiempoRespuestaMs !== null && (
                  <span className="text-[11px] text-slate-400">{tiempoRespuestaMs} ms</span>
                )}
              </>
            )}
          </div>
        </div>

        {hasInvalidYearInput && (
          <p className="text-[11px] text-amber-700">
            Ingresa un año válido de 4 dígitos entre 1980 y 2100.
          </p>
        )}
      </section>

      {/* Mensajes de error */}
      {(error || actionError) && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex flex-wrap items-start justify-between gap-3"
        >
          <div>
            <p className="font-semibold">
              {error
                ? 'No fue posible consultar el explorador documental:'
                : 'No fue posible completar la acción:'}
            </p>
            <p className="mt-1 text-xs">{error ?? actionError}</p>
          </div>
          {error ? (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 transition shrink-0"
            >
              Reintentar
            </button>
          ) : (
            <button
              type="button"
              onClick={onDismissActionError}
              className="text-xs font-semibold hover:underline shrink-0"
            >
              Cerrar
            </button>
          )}
        </div>
      )}

      {/* Estado de carga a ancho completo */}
      {isLoading && (
        <div
          aria-busy="true"
          aria-label="Cargando carpetas y documentos"
          className="space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={`folder-skeleton-${idx}`}
                className="rounded-xl border border-slate-200 bg-white p-4 animate-pulse space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-slate-200 shrink-0" />
                  <div className="h-4 w-2/3 rounded bg-slate-200" />
                </div>
                <div className="h-3 w-3/4 rounded bg-slate-100" />
              </div>
            ))}
          </div>

          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={`doc-skeleton-${idx}`}
                className="rounded-xl border border-slate-200 bg-white p-4 animate-pulse flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1 min-w-[200px]">
                  <div className="h-4 w-1/3 rounded bg-slate-200" />
                  <div className="h-3 w-2/3 rounded bg-slate-100" />
                </div>
                <div className="flex gap-2">
                  <div className="h-8 w-24 rounded-lg bg-slate-200" />
                  <div className="h-8 w-24 rounded-lg bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sección de Carpetas a ancho completo */}
      {!isLoading && !error && carpetas.length > 0 && (
        <section aria-label="Carpetas disponibles" className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              {hasTextSearch
                ? `Carpetas coincidentes (${carpetas.length})`
                : `Carpetas (${carpetas.length})`}
            </h2>
          </div>

          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {carpetas.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => onNavigateToFolder(folder.id)}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-emerald-400 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  <div className="flex items-start gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-700 group-hover:text-white shrink-0">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                      </svg>
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3
                        title={folder.nombre}
                        className="text-sm font-bold text-slate-900 group-hover:text-emerald-800 line-clamp-2 leading-snug"
                      >
                        {folder.nombre}
                      </h3>
                      {hasTextSearch && (
                        <p
                          title={folder.rutaCompleta}
                          className="mt-0.5 truncate text-[11px] font-mono text-slate-400"
                        >
                          {folder.rutaCompleta}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span>{formatSubfolderCount(folder.totalSubcarpetas)}</span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>
                        {formatDocumentSummary(
                          folder.totalDocumentos,
                          folder.totalDocumentosRecursivo
                        )}
                      </span>
                    </div>
                    <svg
                      className="w-3.5 h-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-700 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Carpeta
                    </th>
                    <th scope="col" className="px-4 py-3 whitespace-nowrap">
                      Subcarpetas
                    </th>
                    <th scope="col" className="px-4 py-3 whitespace-nowrap">
                      Documentos
                    </th>
                    <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">
                      Acción
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {carpetas.map((folder) => (
                    <tr
                      key={folder.id}
                      onClick={() => onNavigateToFolder(folder.id)}
                      className="cursor-pointer transition hover:bg-emerald-50/40"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <svg
                            className="w-5 h-5 text-emerald-700 shrink-0"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                          </svg>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">
                              {folder.nombre}
                            </p>
                            {hasTextSearch && (
                              <p className="text-[11px] font-mono text-slate-400 truncate">
                                {folder.rutaCompleta}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {formatSubfolderCount(folder.totalSubcarpetas)}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {formatDocumentSummary(
                          folder.totalDocumentos,
                          folder.totalDocumentosRecursivo
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateToFolder(folder.id);
                          }}
                          className="rounded-md px-2.5 py-1 font-semibold text-emerald-700 hover:bg-emerald-100 transition focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        >
                          Abrir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Sección de Documentos a ancho completo (sin fecha de modificación) */}
      {!isLoading && !error && documents.length > 0 && (
        <section aria-label="Documentos disponibles" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-600">
            <h2 className="font-bold uppercase tracking-wider text-slate-600">
              Documentos ({totalCount})
            </h2>
            <div className="flex items-center gap-3">
              <span>
                Mostrando{' '}
                <strong className="text-slate-900">
                  {rangeStart}–{rangeEnd}
                </strong>{' '}
                de <strong className="text-slate-900">{totalCount}</strong>
              </span>
              {totalPages > 1 && (
                <span>
                  Página {page} de {Math.max(1, totalPages)}
                </span>
              )}
            </div>
          </div>

          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {documents.map((doc) => (
                <article
                  key={doc.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300 hover:shadow-sm"
                >
                  <div>
                    <header className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                          {doc.codigo || 'SIN CÓDIGO'}
                        </span>
                        {doc.esVigente === false && (
                          <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            No Vigente
                          </span>
                        )}
                      </div>
                      <span
                        className={`rounded border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider shrink-0 ${getFormatBadgeClasses(
                          doc.formato
                        )}`}
                      >
                        {doc.formato}
                      </span>
                    </header>

                    <h3 className="mt-2.5 text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                      {doc.nombre}
                    </h3>

                    {doc.descripcion && (
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {doc.descripcion}
                      </p>
                    )}

                    <dl className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      {doc.tipo && (
                        <div>
                          <dt className="inline font-semibold text-slate-700">Tipo:</dt>{' '}
                          <dd className="inline">{doc.tipo}</dd>
                        </div>
                      )}
                      <div>
                        <dt className="inline font-semibold text-slate-700">Año:</dt>{' '}
                        <dd className="inline">{doc.anio > 0 ? doc.anio : 'No registrado'}</dd>
                      </div>
                      <div className="truncate max-w-full" title={doc.rutaCompleta}>
                        <dt className="inline font-semibold text-slate-700">Carpeta:</dt>{' '}
                        <dd className="inline">{doc.carpetaMadre}</dd>
                      </div>
                    </dl>

                    <p
                      title={doc.rutaCompleta}
                      className="mt-1 truncate text-[11px] font-mono text-slate-400"
                    >
                      {doc.rutaCompleta}
                    </p>
                  </div>

                  <footer className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onPreview(doc.id)}
                      aria-label={`Previsualizar ${doc.nombre}`}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400"
                    >
                      Previsualizar
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownload(doc.id)}
                      aria-label={`Descargar ${doc.nombre}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-1"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                        />
                      </svg>
                      <span>Descargar</span>
                    </button>
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Código / Documento
                    </th>
                    <th scope="col" className="px-4 py-3 whitespace-nowrap">
                      Tipo
                    </th>
                    <th scope="col" className="px-4 py-3 whitespace-nowrap">
                      Formato
                    </th>
                    <th scope="col" className="px-4 py-3 whitespace-nowrap">
                      Año
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Carpeta / Ruta
                    </th>
                    <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 max-w-md">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700">
                            {doc.codigo || 'SIN CÓDIGO'}
                          </span>
                          {doc.esVigente === false && (
                            <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                              No Vigente
                            </span>
                          )}
                        </div>
                        <p className="font-semibold text-slate-900 leading-snug">{doc.nombre}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {doc.tipo || '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${getFormatBadgeClasses(
                            doc.formato
                          )}`}
                        >
                          {doc.formato}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {doc.anio > 0 ? doc.anio : 'No registrado'}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="font-medium text-slate-700 truncate">{doc.carpetaMadre}</p>
                        <p
                          title={doc.rutaCompleta}
                          className="text-[11px] font-mono text-slate-400 truncate"
                        >
                          {doc.rutaCompleta}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onPreview(doc.id)}
                            aria-label={`Previsualizar ${doc.nombre}`}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400"
                          >
                            Previsualizar
                          </button>
                          <button
                            type="button"
                            onClick={() => onDownload(doc.id)}
                            aria-label={`Descargar ${doc.nombre}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-1"
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                              />
                            </svg>
                            <span>Descargar</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Paginación */}
          {totalPages > 1 && (
            <nav
              aria-label="Paginación de documentos"
              className="flex items-center justify-center gap-2 pt-2"
            >
              <button
                type="button"
                disabled={!hasPrevPage}
                onClick={() => onPageChange(Math.max(1, page - 1))}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition"
              >
                Anterior
              </button>
              <span className="text-xs text-slate-600 px-2">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={!hasNextPage}
                onClick={() => onPageChange(page + 1)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition"
              >
                Siguiente
              </button>
            </nav>
          )}
        </section>
      )}

      {/* Estado vacío limpio */}
      {!isLoading && !error && carpetas.length === 0 && documents.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
              />
            </svg>
          </div>
          <h3 className="text-sm font-bold text-slate-800">
            {hasAnyActiveFilterOrQuery
              ? 'No se encontraron carpetas ni documentos coincidentes'
              : 'Esta carpeta está vacía'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {hasAnyActiveFilterOrQuery
              ? 'Ajusta el texto de búsqueda o limpia los filtros de formato, tipo documental y año para ver todo el contenido disponible.'
              : 'No hay subcarpetas ni documentos registrados directamente en esta ubicación.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {canGoUp && (
              <button
                type="button"
                onClick={handleGoUp}
                className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-1"
              >
                Subir nivel
              </button>
            )}
            {hasAnyActiveFilterOrQuery && (
              <button
                type="button"
                onClick={onClearQueryAndFilters}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

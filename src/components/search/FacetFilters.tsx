'use client';

import React, { useMemo } from 'react';
import { DocumentFormat, FolderItem } from '../../types/document.types';
import { UseSearchFilters } from '../../hooks/useSearch';

interface FacetFiltersProps {
  filters: UseSearchFilters;
  folders?: FolderItem[];
  isLoadingFolders?: boolean;
  hasInvalidYearInput?: boolean;
  onFilterChange: <K extends keyof UseSearchFilters>(key: K, value: UseSearchFilters[K]) => void;
  onReset: () => void;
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

function formatFolderOptionLabel(folder: FolderItem, rootPath?: string): string {
  const cleanFull = folder.rutaCompleta.replace(/\/+$/, '');
  if (!rootPath) return cleanFull || folder.nombre;
  const cleanRoot = rootPath.replace(/\/+$/, '');
  if (cleanFull.toLowerCase() === cleanRoot.toLowerCase()) {
    return `${folder.nombre} (Raíz)`;
  }
  if (cleanFull.toLowerCase().startsWith(`${cleanRoot.toLowerCase()}/`)) {
    return cleanFull.slice(cleanRoot.length + 1);
  }
  return cleanFull || folder.nombre;
}

export const FacetFilters: React.FC<FacetFiltersProps> = ({
  filters,
  folders = [],
  isLoadingFolders = false,
  hasInvalidYearInput = false,
  onFilterChange,
  onReset,
}) => {
  const rootFolderPath = useMemo(() => {
    const rootCandidates = folders.filter((f) => !f.carpetaPadreId);
    return rootCandidates.length === 1 ? rootCandidates[0].rutaCompleta : undefined;
  }, [folders]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.carpetaId) count += 1;
    if (filters.formato) count += 1;
    if (filters.tipo) count += 1;
    if (filters.anio?.trim()) count += 1;
    return count;
  }, [filters]);

  return (
    <aside
      aria-label="Filtros facetados"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Filtros de Búsqueda
          </h4>
          {activeFiltersCount > 0 && (
            <span className="inline-flex items-center justify-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              {activeFiltersCount}
            </span>
          )}
        </div>
        {activeFiltersCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800 underline focus:outline-none focus:ring-2 focus:ring-emerald-600 rounded"
          >
            Limpiar
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
        {/* Carpeta institucional */}
        <div className="space-y-1.5">
          <label htmlFor="filter-folder" className="block text-xs font-medium text-slate-600">
            Carpeta Institucional
          </label>
          <select
            id="filter-folder"
            value={filters.carpetaId || ''}
            disabled={isLoadingFolders}
            onChange={(e) => {
              const nextFolderId = e.target.value || undefined;
              onFilterChange('carpetaId', nextFolderId);
              if (nextFolderId && !filters.carpetaId) {
                onFilterChange('includeSubfolders', true);
              }
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 shadow-xs disabled:bg-slate-100 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          >
            <option value="">
              {isLoadingFolders ? 'Cargando carpetas...' : 'Todas las carpetas'}
            </option>
            {folders.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {formatFolderOptionLabel(folder, rootFolderPath)}
              </option>
            ))}
          </select>

          {filters.carpetaId && (
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={Boolean(filters.includeSubfolders)}
                onChange={(e) => onFilterChange('includeSubfolders', e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>Incluir subcarpetas</span>
            </label>
          )}
        </div>

        {/* Formato */}
        <div>
          <label htmlFor="filter-format" className="block text-xs font-medium text-slate-600 mb-1">
            Formato de Archivo
          </label>
          <select
            id="filter-format"
            value={filters.formato || ''}
            onChange={(e) =>
              onFilterChange('formato', (e.target.value as DocumentFormat) || undefined)
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          >
            {FORMAT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Tipo de Documento */}
        <div>
          <label htmlFor="filter-type" className="block text-xs font-medium text-slate-600 mb-1">
            Tipo Documental
          </label>
          <select
            id="filter-type"
            value={filters.tipo || 'Todos los tipos'}
            onChange={(e) =>
              onFilterChange(
                'tipo',
                e.target.value === 'Todos los tipos' ? undefined : e.target.value
              )
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 shadow-xs focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          >
            {TYPE_OPTIONS.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        {/* Año */}
        <div>
          <label htmlFor="filter-year" className="block text-xs font-medium text-slate-600 mb-1">
            Año del Documento
          </label>
          <input
            id="filter-year"
            type="number"
            min={1980}
            max={2100}
            placeholder="Ej. 2026"
            value={filters.anio ?? ''}
            onChange={(e) => onFilterChange('anio', e.target.value || undefined)}
            className={`w-full rounded-lg border bg-white px-3 py-2 text-xs text-slate-800 shadow-xs focus:outline-none focus:ring-1 ${
              hasInvalidYearInput
                ? 'border-amber-400 focus:border-amber-500 focus:ring-amber-500'
                : 'border-slate-300 focus:border-emerald-600 focus:ring-emerald-600'
            }`}
          />
          {hasInvalidYearInput && (
            <p className="mt-1 text-[11px] text-amber-700">
              Ingresa un año de 4 dígitos entre 1980 y 2100.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
};

'use client';

import React, { useMemo } from 'react';
import { DocumentFormat, FolderItem } from '../../types/document.types';
import { UseSearchFilters } from '../../hooks/useSearch';
import { FolderHierarchySelector } from '../admin/FolderHierarchySelector';
import { SelectDropdown, SelectDropdownOption } from '../ui/SelectDropdown';
import { Input } from '../ui/Input';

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

const TYPE_DROPDOWN_OPTIONS: ReadonlyArray<SelectDropdownOption> = TYPE_OPTIONS.map((type) => ({
  value: type === 'Todos los tipos' ? '' : type,
  label: type,
}));

export const FacetFilters: React.FC<FacetFiltersProps> = ({
  filters,
  folders = [],
  isLoadingFolders = false,
  hasInvalidYearInput = false,
  onFilterChange,
  onReset,
}) => {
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
        {/* Carpeta institucional en cascada */}
        <div className="sm:col-span-2 lg:col-span-1">
          <FolderHierarchySelector
            idPrefix="search-filter"
            folders={folders}
            isLoading={isLoadingFolders}
            value={filters.carpetaId || ''}
            onChange={(folderId) => {
              const nextFolderId = folderId || undefined;
              onFilterChange('carpetaId', nextFolderId);
              if (nextFolderId && !filters.carpetaId) {
                onFilterChange('includeSubfolders', true);
              }
            }}
            label="Carpeta Institucional"
            emptyLabel="Todas las carpetas"
            allowClear={true}
            columns={1}
            compact={true}
            footerSlot={
              <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(filters.includeSubfolders)}
                  onChange={(e) => onFilterChange('includeSubfolders', e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-emerald-400 text-emerald-700 focus:ring-emerald-600"
                />
                <span>Incluir subcarpetas</span>
              </label>
            }
          />
        </div>

        {/* Formato */}
        <div>
          <label htmlFor="filter-format" className="block text-xs font-medium text-slate-600 mb-1">
            Formato de Archivo
          </label>
          <SelectDropdown
            id="filter-format"
            value={filters.formato || ''}
            onChange={(val) => onFilterChange('formato', (val as DocumentFormat) || undefined)}
            options={FORMAT_OPTIONS}
            ariaLabel="Formato de Archivo"
          />
        </div>

        {/* Tipo de Documento */}
        <div>
          <label htmlFor="filter-type" className="block text-xs font-medium text-slate-600 mb-1">
            Tipo Documental
          </label>
          <SelectDropdown
            id="filter-type"
            value={filters.tipo || ''}
            onChange={(val) => onFilterChange('tipo', val || undefined)}
            options={TYPE_DROPDOWN_OPTIONS}
            ariaLabel="Tipo Documental"
          />
        </div>

        {/* Año */}
        <div>
          <label htmlFor="filter-year" className="block text-xs font-medium text-slate-600 mb-1">
            Año del Documento
          </label>
          <Input
            id="filter-year"
            type="number"
            min={1980}
            max={2100}
            placeholder="Ej. 2026"
            value={filters.anio ?? ''}
            state={hasInvalidYearInput ? 'warning' : 'default'}
            onChange={(e) => onFilterChange('anio', e.target.value || undefined)}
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

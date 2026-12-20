'use client';

import React, { useEffect, useState } from 'react';
import { documentService } from '../../services/documentService';
import { useDocuments } from '../../hooks/useDocuments';
import { useAdminMetrics } from '../../hooks/useAdminMetrics';
import { useToast } from '../../hooks/useToast';
import {
  DeleteDocumentResult,
  DocumentFormat,
  DocumentItem,
  DocumentSortBy,
  ExtractionStatus,
  FolderItem,
  ReindexDocumentResponse,
  SortOrder,
} from '../../types/document.types';
import {
  getExtractionStatusMeta,
  getFormatBadgeClasses,
} from '../../utils/formatters';
import { CreateDocumentModal } from './CreateDocumentModal';
import { EditDocumentModal } from './EditDocumentModal';
import { ViewDocumentModal } from './ViewDocumentModal';
import { DeleteDocumentModal } from './DeleteDocumentModal';
import { FolderHierarchySelector } from './FolderHierarchySelector';
import { CopyablePath } from '../ui/CopyablePath';
import { SelectDropdown, SelectDropdownOption } from '../ui/SelectDropdown';
import { Input } from '../ui/Input';

const FORMAT_OPTIONS: readonly DocumentFormat[] = ['pdf', 'docx', 'doc', 'xlsx', 'xls'];

const DOCUMENT_TYPE_OPTIONS = [
  'Manual',
  'Procedimiento',
  'Guía',
  'Formato',
  'Resolución',
  'Reglamento',
  'Acuerdo',
  'Política',
] as const;

const EXTRACTION_STATUS_OPTIONS: ReadonlyArray<{
  value: ExtractionStatus;
  label: string;
}> = [
    { value: 'VECTORIZADO', label: 'Vectorizado' },
    { value: 'RECONOCIDO', label: 'Reconocido' },
    { value: 'REINDEXAR', label: 'Pendiente reindexar' },
    { value: 'DESCONOCIDO', label: 'Error lectura / Sin texto' },
  ];

const SORT_OPTIONS: ReadonlyArray<{
  value: `${DocumentSortBy}:${SortOrder}`;
  label: string;
}> = [
    { value: 'createdAt:desc', label: 'Más recientes' },
    { value: 'createdAt:asc', label: 'Más antiguos' },
    { value: 'updatedAt:desc', label: 'Última actualización' },
    { value: 'fechaModificacionDropbox:desc', label: 'Modificado en Dropbox' },
    { value: 'nombre:asc', label: 'Nombre (A–Z)' },
    { value: 'nombre:desc', label: 'Nombre (Z–A)' },
    { value: 'codigoDocumental:asc', label: 'Código (A–Z)' },
    { value: 'anio:desc', label: 'Año (Mayor a menor)' },
    { value: 'anio:asc', label: 'Año (Menor a mayor)' },
  ];

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

const SORT_DROPDOWN_OPTIONS: ReadonlyArray<SelectDropdownOption> = SORT_OPTIONS.map((option) => ({
  value: option.value,
  label: `Ordenar: ${option.label}`,
}));

const FORMAT_DROPDOWN_OPTIONS: ReadonlyArray<SelectDropdownOption> = [
  { value: '', label: 'Todos' },
  ...FORMAT_OPTIONS.map((fmt) => ({ value: fmt, label: `.${fmt.toUpperCase()}` })),
];

const TYPE_DROPDOWN_OPTIONS: ReadonlyArray<SelectDropdownOption> = [
  { value: '', label: 'Todos' },
  ...DOCUMENT_TYPE_OPTIONS.map((typeOption) => ({ value: typeOption, label: typeOption })),
];

const EXTRACTION_DROPDOWN_OPTIONS: ReadonlyArray<SelectDropdownOption> = [
  { value: '', label: 'Todos' },
  ...EXTRACTION_STATUS_OPTIONS.map((statusOption) => ({
    value: statusOption.value,
    label: statusOption.label,
  })),
];

const PAGE_SIZE_DROPDOWN_OPTIONS: ReadonlyArray<SelectDropdownOption> = PAGE_SIZE_OPTIONS.map(
  (size) => ({ value: String(size), label: String(size) })
);

export function AdminDocumentsClient() {
  const {
    documents,
    pagination,
    error: documentsError,
    isLoading: isLoadingDocuments,
    isInitialLoading,
    searchQuery,
    setSearchQuery,
    filters,
    updateFilter,
    resetFilters,
    activeFiltersCount,
    hasInvalidYearInput,
    page,
    setPage,
    limit,
    setLimit,
    refetch,
  } = useDocuments(10);

  const {
    metrics,
    isInitialLoading: isLoadingMetrics,
    refreshMetrics,
  } = useAdminMetrics();
  const toast = useToast();

  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [isLoadingFolders, setIsLoadingFolders] = useState<boolean>(true);
  const [isRefreshingFolders, setIsRefreshingFolders] = useState<boolean>(false);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [viewingDoc, setViewingDoc] = useState<DocumentItem | null>(null);
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<DocumentItem | null>(null);
  const [reindexingId, setReindexingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadFolders = async () => {
      try {
        const tree = await documentService.getFolderTree();
        if (!cancelled) {
          setFolders(tree);
          setIsLoadingFolders(false);
        }
      } catch {
        if (!cancelled) {
          setFolders([]);
          setIsLoadingFolders(false);
        }
      }
    };

    void loadFolders();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefreshFolders = async () => {
    setIsRefreshingFolders(true);
    try {
      const tree = await documentService.getFolderTree({ refresh: true });
      setFolders(tree);
      refetch();
      refreshMetrics();
      toast.success(
        `Repositorio sincronizado desde Dropbox (${tree.length} carpetas disponibles).`
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'No fue posible sincronizar las carpetas desde Dropbox.'
      );
    } finally {
      setIsRefreshingFolders(false);
    }
  };

  const handleDocumentCreated = (createdDoc: DocumentItem) => {
    if (page !== 1) {
      setPage(1);
    } else {
      refetch();
    }
    refreshMetrics();
    toast.success(
      `Documento "${createdDoc.nombre}" creado y vinculado correctamente en Dropbox.`
    );
  };

  const handleDocumentUpdated = (updatedDoc: DocumentItem) => {
    refetch();
    refreshMetrics();
    toast.success(`Metadatos de "${updatedDoc.nombre}" actualizados correctamente.`);
  };

  const handleDocumentDeleted = (deleted: DeleteDocumentResult, message: string) => {
    if (documents.length === 1 && page > 1) {
      setPage(page - 1);
    } else {
      refetch();
    }
    refreshMetrics();
    toast.success(
      message ||
        `Documento "${deleted.nombre}" eliminado de Dropbox y de la base de datos correctamente.`
    );
  };

  const applyReindexFeedback = (docName: string, response: ReindexDocumentResponse) => {
    const { estadoExtraccion, totalVectores, modoEmbedding, mensajeError } = response.data;
    if (estadoExtraccion === 'VECTORIZADO') {
      const modeNote =
        modoEmbedding === 'mock' ? ' (modo simulado: configura GEMINI_API_KEY en el backend)' : '';
      const message = `"${docName}" vectorizado correctamente (${totalVectores} fragmentos)${modeNote}.`;
      if (modoEmbedding === 'mock') {
        toast.warning(message);
      } else {
        toast.success(message);
      }
    } else {
      toast.warning(
        `"${docName}" quedó marcado como DESCONOCIDO: ${
          mensajeError || 'no fue posible extraer texto legible del archivo.'
        }`
      );
    }
    refetch();
    refreshMetrics();
  };

  const handleReindexDocument = async (doc: DocumentItem) => {
    if (reindexingId) return;
    setReindexingId(doc.id);
    try {
      const response = await documentService.triggerReindex(doc.id);
      applyReindexFeedback(doc.nombre, response);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : `No fue posible reindexar el documento "${doc.nombre}".`
      );
    } finally {
      setReindexingId(null);
    }
  };

  const handleSortChange = (rawValue: string) => {
    const [nextSortBy, nextSortOrder] = rawValue.split(':') as [DocumentSortBy, SortOrder];
    updateFilter('sortBy', nextSortBy);
    updateFilter('sortOrder', nextSortOrder);
  };

  const rangeStart =
    pagination.total === 0 || documents.length === 0 ? 0 : pagination.offset + 1;
  const rangeEnd = documents.length === 0 ? 0 : pagination.offset + documents.length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#121513] tracking-tight">
            Documentos
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Catálogo documental, metadatos institucionales y sincronización con Dropbox.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap-reverse items-center justify-between gap-3 rounded-xl border border-[#E2E7DC] bg-white px-4 py-3 shadow-xs">
        <p className="text-xs text-slate-600">
          {isLoadingMetrics ? (
            <span
              className="inline-block h-3.5 w-36 rounded bg-slate-200 align-middle animate-pulse"
              aria-label="Cargando documentos vectorizados"
            />
          ) : (
            <>
              <strong className="font-semibold text-blue-700">
                {metrics?.documentosVectorizados ?? 0}
              </strong>{' '}
              documento(s) vectorizado(s)
            </>
          )}
        </p>
        <div className='flex gap-3'>
          <button
            type="button"
            disabled={isLoadingFolders || isRefreshingFolders}
            onClick={() => void handleRefreshFolders()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DACF] bg-white px-3.5 py-2 text-xs font-semibold text-[#121513] shadow-xs hover:border-[#C3D730] hover:bg-[#FAFBF8] disabled:opacity-50 transition"
          >
            <svg
              className={`w-4 h-4 ${isRefreshingFolders ? 'animate-spin' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>
              {isRefreshingFolders ? 'Sincronizando...' : 'Sincronizar con Dropbox'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#B2C622] bg-[#C3D730] px-3.5 py-2 text-xs font-bold text-[#121513] shadow-xs hover:bg-[#B2C622] transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span>Nuevo Documento</span>
          </button>
        </div>
      </div>

      {/* Barra de búsqueda y filtros (PDG-45) */}
      <section
        aria-label="Filtros y búsqueda de documentos"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5"
      >
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Buscador */}
          <div className="flex-1">
            <label htmlFor="admin-documents-search" className="sr-only">
              Buscar documentos por código, nombre, descripción, tipo o ruta
            </label>
            <Input
              id="admin-documents-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por código, nombre, descripción, tipo o ruta en Dropbox..."
              leadingIcon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              }
            />
          </div>

          {/* Ordenamiento y acciones de filtro */}
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="admin-documents-sort" className="sr-only">
              Ordenar resultados
            </label>
            <div className="min-w-[195px]">
              <SelectDropdown
                id="admin-documents-sort"
                value={`${filters.sortBy}:${filters.sortOrder}`}
                onChange={handleSortChange}
                options={SORT_DROPDOWN_OPTIONS}
                ariaLabel="Ordenar resultados"
                menuMinWidth={210}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                refetch();
                refreshMetrics();
              }}
              disabled={isLoadingDocuments}
              title="Recargar listado de documentos"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition"
            >
              <svg
                className={`w-3.5 h-3.5 ${isLoadingDocuments ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span>Recargar</span>
            </button>

            {activeFiltersCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition"
              >
                <span>Limpiar filtros ({activeFiltersCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Filtros secundarios */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {/* Formato */}
          <div>
            <label
              htmlFor="admin-filter-format"
              className="block text-[11px] font-semibold text-slate-600 mb-1.5"
            >
              Formato
            </label>
            <SelectDropdown
              id="admin-filter-format"
              size="sm"
              value={filters.formato}
              onChange={(val) => updateFilter('formato', val as DocumentFormat | '')}
              options={FORMAT_DROPDOWN_OPTIONS}
              ariaLabel="Formato"
            />
          </div>

          {/* Tipo documental */}
          <div>
            <label
              htmlFor="admin-filter-type"
              className="block text-[11px] font-semibold text-slate-600 mb-1.5"
            >
              Tipo Documental
            </label>
            <SelectDropdown
              id="admin-filter-type"
              size="sm"
              value={filters.tipo}
              onChange={(val) => updateFilter('tipo', val)}
              options={TYPE_DROPDOWN_OPTIONS}
              ariaLabel="Tipo Documental"
            />
          </div>

          {/* Año */}
          <div>
            <label
              htmlFor="admin-filter-year"
              className="block text-[11px] font-semibold text-slate-600 mb-1.5"
            >
              Año
            </label>
            <Input
              id="admin-filter-year"
              type="number"
              fieldSize="sm"
              min={1980}
              max={2100}
              value={filters.anio}
              state={hasInvalidYearInput ? 'warning' : 'default'}
              onChange={(e) => updateFilter('anio', e.target.value)}
              placeholder="Ej. 2025"
            />
          </div>

          {/* Estado de lectura IA */}
          <div>
            <label
              htmlFor="admin-filter-status"
              className="block text-[11px] font-semibold text-slate-600 mb-1.5"
            >
              Lectura IA
            </label>
            <SelectDropdown
              id="admin-filter-status"
              size="sm"
              value={filters.estadoExtraccion}
              onChange={(val) => updateFilter('estadoExtraccion', val as ExtractionStatus | '')}
              options={EXTRACTION_DROPDOWN_OPTIONS}
              ariaLabel="Lectura IA"
            />
          </div>
        </div>

        {/* Selector jerárquico de carpetas en cascada */}
        <FolderHierarchySelector
          idPrefix="admin-filter"
          folders={folders}
          isLoading={isLoadingFolders}
          value={filters.carpetaId}
          onChange={(folderId) => updateFilter('carpetaId', folderId)}
          label="Filtrar por carpeta"
          emptyLabel="Todas las carpetas"
          allowClear={true}
          columns={3}
          footerSlot={
            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-900 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.includeSubfolders}
                onChange={(e) => updateFilter('includeSubfolders', e.target.checked)}
                className="h-3.5 w-3.5 rounded border-emerald-400 text-emerald-700 focus:ring-emerald-600"
              />
              <span>Incluir subcarpetas</span>
            </label>
          }
        />

        {hasInvalidYearInput && (
          <p className="text-[11px] text-amber-700">
            Ingresa un año válido de 4 dígitos entre 1980 y 2100 para aplicar el filtro de año.
          </p>
        )}
      </section>

      {/* Error de carga */}
      {documentsError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-xs text-red-800"
        >
          <div>
            <strong className="font-semibold">Error al cargar los documentos:</strong>{' '}
            {documentsError}
          </div>
          <button
            type="button"
            onClick={refetch}
            className="rounded-lg bg-red-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-red-800 transition shrink-0"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Tabla conectada a GET /api/documents */}
      <div className="rounded-2xl border border-[#E2E7DC] bg-white shadow-xs overflow-hidden">
        {/* Barra superior de resumen */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            {isInitialLoading ? (
              <span>Cargando catálogo documental...</span>
            ) : (
              <span>
                Mostrando{' '}
                <strong className="font-semibold text-slate-900">
                  {rangeStart} – {rangeEnd}{' '}
                </strong>de <strong className="font-semibold text-slate-900">{pagination.total}</strong>{' '} documento(s)
              </span>
            )}
            {isLoadingDocuments && !isInitialLoading && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                <span className="h-2.5 w-2.5 rounded-full border-2 border-emerald-600 border-t-transparent animate-spin" />
                Actualizando...
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="admin-documents-limit" className="text-[11px] text-slate-500">
              Por página:
            </label>
            <div className="w-[72px]">
              <SelectDropdown
                id="admin-documents-limit"
                size="xs"
                value={String(limit)}
                onChange={(val) => setLimit(Number.parseInt(val, 10))}
                options={PAGE_SIZE_DROPDOWN_OPTIONS}
                ariaLabel="Resultados por página"
                menuMinWidth={76}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] table-fixed text-left text-xs text-slate-600">
            <thead className="border-b border-[#E2E7DC] bg-[#F6F8F3] text-[#121513] font-semibold">
              <tr>
                <th className="w-[31%] py-3 px-3">Código / Nombre</th>
                <th className="w-[11%] py-3 px-3">Formato / Tipo</th>
                <th className="w-[15%] py-3 px-3">Carpeta Madre</th>
                <th className="w-[6%] py-3 px-3">Año</th>
                <th className="w-[13%] py-3 px-3">Estado</th>
                <th className="w-[24%] py-3 px-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isInitialLoading ? (
                [1, 2, 3, 4, 5].map((skeletonRow) => (
                  <tr key={skeletonRow} className="animate-pulse">
                    <td className="py-3.5 px-3 space-y-1.5">
                      <div className="h-3.5 w-24 rounded bg-slate-200" />
                      <div className="h-4 w-56 rounded bg-slate-100" />
                    </td>
                    <td className="py-3.5 px-3 space-y-1.5">
                      <div className="h-4 w-12 rounded bg-slate-200" />
                      <div className="h-3 w-20 rounded bg-slate-100" />
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="h-3.5 w-28 rounded bg-slate-100" />
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="h-3.5 w-10 rounded bg-slate-100" />
                    </td>
                    <td className="py-3.5 px-3 space-y-1.5">
                      <div className="h-4 w-20 rounded bg-slate-200" />
                      <div className="h-3 w-16 rounded bg-slate-100" />
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <div className="h-6 w-14 rounded bg-slate-100" />
                        <div className="h-6 w-10 rounded bg-slate-100" />
                        <div className="h-6 w-12 rounded bg-slate-100" />
                        <div className="h-6 w-14 rounded bg-slate-100" />
                      </div>
                    </td>
                  </tr>
                ))
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center">
                    <div className="mx-auto max-w-md space-y-2.5">
                      <p className="text-sm font-semibold text-slate-800">
                        {activeFiltersCount > 0
                          ? 'No se encontraron documentos con los filtros aplicados'
                          : 'Aún no hay documentos registrados en la base documental'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {activeFiltersCount > 0
                          ? 'Prueba ajustando el término de búsqueda, la carpeta o los filtros seleccionados.'
                          : 'Registra tu primer documento institucional para vincularlo con Dropbox e indexarlo.'}
                      </p>
                      <div className="pt-1">
                        {activeFiltersCount > 0 ? (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                          >
                            Limpiar filtros
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIsCreateModalOpen(true)}
                            className="inline-flex items-center rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
                          >
                            Nuevo Documento
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                documents.map((doc) => {
                  const statusMeta = getExtractionStatusMeta(doc.estadoExtraccion);
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3 align-top overflow-hidden">
                        <span className="block truncate font-mono text-[11px] font-bold text-emerald-800">
                          {doc.codigo}
                        </span>
                        <p
                          className="text-slate-900 font-semibold mt-0.5 leading-snug break-words [overflow-wrap:anywhere] line-clamp-2"
                          title={doc.nombre}
                        >
                          {doc.nombre}
                        </p>
                        <div className="mt-0.5">
                          <CopyablePath
                            path={doc.rutaCompleta}
                            className="text-[10px] font-mono text-slate-400"
                          />
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top overflow-hidden">
                        <span
                          className={`inline-block uppercase font-bold text-[10px] px-1.5 py-0.5 rounded border ${getFormatBadgeClasses(
                            doc.formato
                          )}`}
                        >
                          {doc.formato}
                        </span>
                        <span
                          className="block truncate text-[11px] text-slate-500 mt-1"
                          title={doc.tipo || 'Sin tipo'}
                        >
                          {doc.tipo || 'Sin tipo'}
                        </span>
                      </td>
                      <td className="py-3 px-3 align-top text-[11px] text-slate-700 overflow-hidden">
                        <span className="block truncate font-medium" title={doc.carpetaMadre}>
                          {doc.carpetaMadre}
                        </span>
                      </td>
                      <td className="py-3 px-3 align-top text-[11px] font-medium whitespace-nowrap">
                        {doc.anio > 0 ? doc.anio : '—'}
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        {doc.totalVectores !== undefined && (
                          <span className="block text-[10px] text-slate-500 mt-1">
                            {doc.totalVectores} fragmento(s)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={reindexingId !== null}
                            onClick={() => void handleReindexDocument(doc)}
                            aria-label={`Reindexar ${doc.nombre}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium border border-emerald-200 bg-emerald-50/80 text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed transition"
                          >
                            {reindexingId === doc.id && (
                              <span
                                className="h-2.5 w-2.5 rounded-full border-2 border-emerald-700 border-t-transparent animate-spin"
                                aria-hidden="true"
                              />
                            )}
                            <span>{reindexingId === doc.id ? 'Indexando...' : 'Reindexar'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewingDoc(doc)}
                            aria-label={`Ver detalle de ${doc.nombre}`}
                            className="px-2 py-1 rounded text-[11px] font-medium border border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100 transition"
                          >
                            Ver
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingDoc(doc)}
                            aria-label={`Editar ${doc.nombre}`}
                            className="px-2 py-1 rounded text-[11px] font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingDoc(doc)}
                            aria-label={`Eliminar ${doc.nombre}`}
                            className="px-2 py-1 rounded text-[11px] font-medium border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        {!isInitialLoading && pagination.total > 0 && (
          <nav
            aria-label="Paginación de documentos"
            className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600"
          >
            <span>
              Página <strong className="font-semibold text-slate-900">{pagination.page}</strong> de{' '}
              <strong className="font-semibold text-slate-900">
                {Math.max(1, pagination.totalPages)}
              </strong>
            </span>

            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                disabled={!pagination.hasPrevPage || isLoadingDocuments}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={!pagination.hasNextPage || isLoadingDocuments}
                onClick={() => setPage((prev) => prev + 1)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Siguiente
              </button>
            </div>
          </nav>
        )}
      </div>

      {/* Modal: Crear Documento */}
      {isCreateModalOpen && (
        <CreateDocumentModal
          isOpen={isCreateModalOpen}
          folders={folders}
          isLoadingFolders={isLoadingFolders}
          isRefreshingFolders={isRefreshingFolders}
          onRefreshFolders={() => void handleRefreshFolders()}
          onClose={() => setIsCreateModalOpen(false)}
          onCreated={handleDocumentCreated}
        />
      )}

      {/* Modal: Ver / Previsualizar Documento (PDG-46) */}
      {viewingDoc && (
        <ViewDocumentModal
          key={viewingDoc.id}
          documentId={viewingDoc.id}
          initialDocument={viewingDoc}
          onClose={() => setViewingDoc(null)}
          onEdit={(doc) => setEditingDoc(doc)}
          onDelete={(doc) => setDeletingDoc(doc)}
          onReindexed={(response) => applyReindexFeedback(viewingDoc.nombre, response)}
        />
      )}

      {/* Modal: Editar Documento */}
      {editingDoc && (
        <EditDocumentModal
          key={editingDoc.id}
          document={editingDoc}
          folders={folders}
          isLoadingFolders={isLoadingFolders}
          isRefreshingFolders={isRefreshingFolders}
          onRefreshFolders={() => void handleRefreshFolders()}
          onClose={() => setEditingDoc(null)}
          onUpdated={handleDocumentUpdated}
        />
      )}

      {/* Modal: Eliminar Documento físicamente en Dropbox y BD (PDG-48) */}
      {deletingDoc && (
        <DeleteDocumentModal
          key={deletingDoc.id}
          document={deletingDoc}
          onClose={() => setDeletingDoc(null)}
          onDeleted={handleDocumentDeleted}
        />
      )}
    </div>
  );
}

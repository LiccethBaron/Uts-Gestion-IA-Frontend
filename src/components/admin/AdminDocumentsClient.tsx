'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { documentService } from '../../services/documentService';
import { useDocuments } from '../../hooks/useDocuments';
import {
  DeleteDocumentResult,
  DocumentFormat,
  DocumentItem,
  DocumentSortBy,
  ExtractionStatus,
  FolderItem,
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
  { value: 'RECONOCIDO', label: 'Reconocido' },
  { value: 'REINDEXAR', label: 'Pendiente reindexar' },
  { value: 'DESCONOCIDO', label: 'Desconocido' },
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

  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [isLoadingFolders, setIsLoadingFolders] = useState<boolean>(true);
  const [isRefreshingFolders, setIsRefreshingFolders] = useState<boolean>(false);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [viewingDoc, setViewingDoc] = useState<DocumentItem | null>(null);
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<DocumentItem | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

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

  const rootFolderPath = useMemo(() => {
    const rootCandidates = folders.filter((f) => !f.carpetaPadreId);
    return rootCandidates.length === 1 ? rootCandidates[0].rutaCompleta : undefined;
  }, [folders]);

  const handleRefreshFolders = async () => {
    setIsRefreshingFolders(true);
    try {
      const tree = await documentService.getFolderTree({ refresh: true });
      setFolders(tree);
      refetch();
      setFeedback({
        type: 'success',
        message: `Repositorio sincronizado desde Dropbox (${tree.length} carpetas disponibles).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No fue posible sincronizar las carpetas desde Dropbox.',
      });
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
    setFeedback({
      type: 'success',
      message: `Documento "${createdDoc.nombre}" creado y vinculado correctamente en Dropbox.`,
    });
  };

  const handleDocumentUpdated = (updatedDoc: DocumentItem) => {
    refetch();
    setFeedback({
      type: 'success',
      message: `Metadatos de "${updatedDoc.nombre}" actualizados correctamente.`,
    });
  };

  const handleDocumentDeleted = (deleted: DeleteDocumentResult, message: string) => {
    if (documents.length === 1 && page > 1) {
      setPage(page - 1);
    } else {
      refetch();
    }
    setFeedback({
      type: 'success',
      message:
        message ||
        `Documento "${deleted.nombre}" eliminado de Dropbox y de la base de datos correctamente.`,
    });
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

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/explorer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DACF] bg-white px-3.5 py-2 text-xs font-semibold text-[#121513] shadow-xs hover:border-[#C3D730] hover:bg-[#FAFBF8] transition"
          >
            <svg className="w-4 h-4 text-[#006837]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
              />
            </svg>
            <span>Gestionar carpetas</span>
          </Link>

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

      {/* Banner de retroalimentación */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-xs ${
            feedback.type === 'success'
              ? 'border-[#D2DF72] bg-[#F4F8D3] text-[#121513]'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-semibold hover:underline shrink-0"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Barra de búsqueda y filtros (PDG-45) */}
      <section
        aria-label="Filtros y búsqueda de documentos"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5"
      >
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Buscador */}
          <div className="relative flex-1">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <label htmlFor="admin-documents-search" className="sr-only">
              Buscar documentos por código, nombre, descripción, tipo o ruta
            </label>
            <input
              id="admin-documents-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por código, nombre, descripción, tipo o ruta en Dropbox..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          {/* Ordenamiento y acciones de filtro */}
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="admin-documents-sort" className="sr-only">
              Ordenar resultados
            </label>
            <select
              id="admin-documents-sort"
              value={`${filters.sortBy}:${filters.sortOrder}`}
              onChange={(e) => handleSortChange(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  Ordenar: {option.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={refetch}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-1">
          {/* Carpeta */}
          <div className="lg:col-span-2 space-y-1.5">
            <label
              htmlFor="admin-filter-folder"
              className="block text-[11px] font-semibold text-slate-600"
            >
              Carpeta
            </label>
            <select
              id="admin-filter-folder"
              value={filters.carpetaId}
              disabled={isLoadingFolders}
              onChange={(e) => updateFilter('carpetaId', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 disabled:bg-slate-100 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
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
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.includeSubfolders}
                  onChange={(e) => updateFilter('includeSubfolders', e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span>Incluir subcarpetas</span>
              </label>
            )}
          </div>

          {/* Formato */}
          <div>
            <label
              htmlFor="admin-filter-format"
              className="block text-[11px] font-semibold text-slate-600 mb-1.5"
            >
              Formato
            </label>
            <select
              id="admin-filter-format"
              value={filters.formato}
              onChange={(e) => updateFilter('formato', e.target.value as DocumentFormat | '')}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="">Todos</option>
              {FORMAT_OPTIONS.map((fmt) => (
                <option key={fmt} value={fmt}>
                  .{fmt.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {/* Tipo documental */}
          <div>
            <label
              htmlFor="admin-filter-type"
              className="block text-[11px] font-semibold text-slate-600 mb-1.5"
            >
              Tipo Documental
            </label>
            <select
              id="admin-filter-type"
              value={filters.tipo}
              onChange={(e) => updateFilter('tipo', e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="">Todos</option>
              {DOCUMENT_TYPE_OPTIONS.map((typeOption) => (
                <option key={typeOption} value={typeOption}>
                  {typeOption}
                </option>
              ))}
            </select>
          </div>

          {/* Año y Estado de lectura */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="admin-filter-year"
                className="block text-[11px] font-semibold text-slate-600 mb-1.5"
              >
                Año
              </label>
              <input
                id="admin-filter-year"
                type="number"
                min={1980}
                max={2100}
                value={filters.anio}
                onChange={(e) => updateFilter('anio', e.target.value)}
                placeholder="Ej. 2025"
                className={`w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 ${
                  hasInvalidYearInput
                    ? 'border-amber-400 focus:border-amber-500 focus:ring-amber-500'
                    : 'border-slate-300 focus:border-emerald-600 focus:ring-emerald-600'
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="admin-filter-status"
                className="block text-[11px] font-semibold text-slate-600 mb-1.5"
              >
                Lectura IA
              </label>
              <select
                id="admin-filter-status"
                value={filters.estadoExtraccion}
                onChange={(e) =>
                  updateFilter('estadoExtraccion', e.target.value as ExtractionStatus | '')
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              >
                <option value="">Todos</option>
                {EXTRACTION_STATUS_OPTIONS.map((statusOption) => (
                  <option key={statusOption.value} value={statusOption.value}>
                    {statusOption.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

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
                  {rangeStart}–{rangeEnd}
                </strong>{' '}
                de <strong className="font-semibold text-slate-900">{pagination.total}</strong>{' '}
                documento(s)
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
            <select
              id="admin-documents-limit"
              value={limit}
              onChange={(e) => setLimit(Number.parseInt(e.target.value, 10))}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="border-b border-[#E2E7DC] bg-[#F6F8F3] text-[#121513] font-semibold">
              <tr>
                <th className="py-3 px-4">Código / Nombre</th>
                <th className="py-3 px-4">Formato / Tipo</th>
                <th className="py-3 px-4">Carpeta Madre</th>
                <th className="py-3 px-4">Año</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isInitialLoading ? (
                [1, 2, 3, 4, 5].map((skeletonRow) => (
                  <tr key={skeletonRow} className="animate-pulse">
                    <td className="py-3.5 px-4 space-y-1.5">
                      <div className="h-3.5 w-24 rounded bg-slate-200" />
                      <div className="h-4 w-56 rounded bg-slate-100" />
                    </td>
                    <td className="py-3.5 px-4 space-y-1.5">
                      <div className="h-4 w-12 rounded bg-slate-200" />
                      <div className="h-3 w-20 rounded bg-slate-100" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-32 rounded bg-slate-100" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-10 rounded bg-slate-100" />
                    </td>
                    <td className="py-3.5 px-4 space-y-1.5">
                      <div className="h-4 w-24 rounded bg-slate-200" />
                      <div className="h-3 w-16 rounded bg-slate-100" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex gap-2">
                        <div className="h-6 w-12 rounded bg-slate-100" />
                        <div className="h-6 w-14 rounded bg-slate-100" />
                        <div className="h-6 w-16 rounded bg-slate-100" />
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
                      <td className="py-3 px-4 max-w-sm">
                        <span className="font-mono text-[11px] font-bold text-emerald-800">
                          {doc.codigo}
                        </span>
                        <p className="text-slate-900 font-semibold mt-0.5 leading-snug">
                          {doc.nombre}
                        </p>
                        <p
                          className="text-[10px] font-mono text-slate-400 truncate mt-0.5"
                          title={doc.rutaCompleta}
                        >
                          {doc.rutaCompleta}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`uppercase font-bold text-[10px] px-1.5 py-0.5 rounded border ${getFormatBadgeClasses(
                            doc.formato
                          )}`}
                        >
                          {doc.formato}
                        </span>
                        <span className="block text-[11px] text-slate-500 mt-1">
                          {doc.tipo || 'Sin tipo'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-700 max-w-[200px]">
                        <span className="block truncate font-medium" title={doc.carpetaMadre}>
                          {doc.carpetaMadre}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[11px] font-medium whitespace-nowrap">
                        {doc.anio > 0 ? doc.anio : '—'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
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
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingDoc(doc)}
                            aria-label={`Ver detalle de ${doc.nombre}`}
                            className="px-2.5 py-1 rounded text-[11px] font-medium border border-blue-200 bg-blue-50/70 text-blue-700 hover:bg-blue-100 transition"
                          >
                            Ver
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingDoc(doc)}
                            aria-label={`Editar ${doc.nombre}`}
                            className="px-2.5 py-1 rounded text-[11px] font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingDoc(doc)}
                            aria-label={`Eliminar ${doc.nombre}`}
                            className="px-2.5 py-1 rounded text-[11px] font-medium border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition"
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
              {documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-[#FAFBF8] transition-colors">
                  <td className="py-3 px-4">
                    <span className="font-mono text-[11px] font-bold text-[#006837]">
                      {doc.codigo}
                    </span>
                    <p className="text-[#121513] font-semibold mt-0.5">{doc.nombre}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span className="uppercase font-bold text-[10px] px-1.5 py-0.5 rounded bg-[#F0F2EC] text-[#121513]">
                      {doc.formato}
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">{doc.tipo}</span>
                  </td>
                  <td className="py-3 px-4 text-[11px] text-slate-700">{doc.carpetaMadre}</td>
                  <td className="py-3 px-4 text-[11px] font-medium">{doc.anio}</td>
                  <td className="py-3 px-4">
                    {doc.estaExcluido ? (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        Excluido de búsqueda
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#F4F8D3] text-[#006837] border border-[#D2DF72]">
                        Visible al público
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingDoc(doc)}
                        className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[#D4DACF] bg-white text-[#121513] hover:border-[#C3D730] hover:bg-[#FAFBF8] transition"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingDoc(doc)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition ${
                          doc.estaExcluido
                            ? 'border-[#B2C622] bg-[#F4F8D3] text-[#006837] hover:bg-[#EAF1BD]'
                            : 'border-amber-300 text-amber-800 hover:bg-amber-50'
                        }`}
                      >
                        {doc.estaExcluido ? 'Restaurar' : 'Excluir'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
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

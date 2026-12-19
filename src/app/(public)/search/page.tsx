'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useSearch } from '../../../hooks/useSearch';
import { SearchBar } from '../../../components/search/SearchBar';
import { FacetFilters } from '../../../components/search/FacetFilters';
import { SearchResultCard } from '../../../components/search/SearchResultCard';
import { SearchSkeleton } from '../../../components/search/SearchSkeleton';
import { ConventionalFolderBrowser } from '../../../components/search/ConventionalFolderBrowser';
import { ViewDocumentModal } from '../../../components/admin/ViewDocumentModal';
import { documentService } from '../../../services/documentService';
import { DocumentItem, FolderItem, SearchMode } from '../../../types/document.types';
import { getSearchModeMeta } from '../../../utils/formatters';

function parseInitialMode(rawMode: string | null): SearchMode {
  if (rawMode === 'semantico' || rawMode === 'convencional' || rawMode === 'hibrido') {
    return rawMode;
  }
  return 'hibrido';
}

function SearchPageContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const initialCarpetaId = searchParams.get('carpetaId') ?? undefined;
  const initialModo = parseInitialMode(searchParams.get('modo'));

  const {
    query,
    setQuery,
    filters,
    updateFilter,
    navigateToFolder,
    clearDocumentFilters,
    resetFilters,
    isConventionalMode,
    results,
    totalCount,
    modoUtilizado,
    umbralSimilitud,
    tiempoRespuestaMs,
    pagination,
    currentFolder,
    breadcrumbs,
    carpetas,
    hasSearchCriteria,
    activeFiltersCount,
    isQueryTooShort,
    hasInvalidYearInput,
    isLoading,
    error,
    page,
    setPage,
    pageSize,
    refetch,
  } = useSearch({
    initialQuery,
    initialCarpetaId,
    initialModo,
    initialIncludeSubfolders: Boolean(initialCarpetaId),
  });

  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [isLoadingFolders, setIsLoadingFolders] = useState<boolean>(true);
  const [previewingDoc, setPreviewingDoc] = useState<DocumentItem | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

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

  const handlePreview = (documentId: string) => {
    setActionError(null);
    const selected = results.find((item) => item.id === documentId);
    if (selected) {
      setPreviewingDoc(selected);
    }
  };

  const handleDownload = async (documentId: string) => {
    setActionError(null);
    try {
      const downloadUrl = await documentService.getDownloadUrl(documentId);
      if (downloadUrl) {
        window.open(downloadUrl, '_blank', 'noopener,noreferrer');
      } else {
        setActionError('Enlace de descarga no disponible en Dropbox para este documento.');
      }
    } catch {
      setActionError('No fue posible solicitar la descarga del documento desde Dropbox.');
    }
  };

  const handleClearConventionalQueryAndFilters = () => {
    setQuery('');
    clearDocumentFilters();
  };

  const totalPages = pagination?.totalPages ?? Math.ceil(totalCount / pageSize);
  const hasPrevPage = pagination?.hasPrevPage ?? page > 1;
  const hasNextPage = pagination?.hasNextPage ?? page < totalPages;
  const rangeStart = totalCount === 0 || results.length === 0 ? 0 : (page - 1) * pageSize + 1;
  const rangeEnd = results.length === 0 ? 0 : (page - 1) * pageSize + results.length;
  const executedModeMeta = modoUtilizado ? getSearchModeMeta(modoUtilizado) : null;

  return (
    <main
      className={`flex-1 w-full mx-auto px-4 sm:px-6 py-8 ${
        isConventionalMode ? 'max-w-7xl' : 'max-w-6xl'
      }`}
    >
      {/* Encabezado y Barra de Búsqueda Principal */}
      <section className="mb-8 text-center sm:text-left">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121513] tracking-tight">
          Buscador Documental
        </h1>
        <p className="mt-1 text-sm text-[#57615A]">
          Consulta reglamentos, manuales, formatos y acuerdos institucionales mediante búsqueda
          híbrida, semántica (IA) o convencional con filtros verificados.
        </p>

        <div className="mt-6">
          <SearchBar
            query={query}
            onQueryChange={setQuery}
            mode={filters.modo}
            onModeChange={(m) => updateFilter('modo', m)}
            isLoading={isLoading}
            isQueryTooShort={isQueryTooShort}
          />
        </div>
      </section>

      {isConventionalMode ? (
        <ConventionalFolderBrowser
          query={query}
          filters={filters}
          currentFolder={currentFolder}
          breadcrumbs={breadcrumbs}
          carpetas={carpetas}
          documents={results}
          totalCount={totalCount}
          tiempoRespuestaMs={tiempoRespuestaMs}
          pagination={pagination}
          page={page}
          pageSize={pageSize}
          isLoading={isLoading}
          hasInvalidYearInput={hasInvalidYearInput}
          error={error}
          actionError={actionError}
          onFilterChange={updateFilter}
          onClearDocumentFilters={clearDocumentFilters}
          onClearQueryAndFilters={handleClearConventionalQueryAndFilters}
          onNavigateToFolder={navigateToFolder}
          onPageChange={setPage}
          onPreview={handlePreview}
          onDownload={handleDownload}
          onRetry={refetch}
          onDismissActionError={() => setActionError(null)}
        />
      ) : (
        /* Grid de Contenido: Filtros Laterales + Lista de Resultados */
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Columna de Filtros Facetados */}
          <div className="lg:col-span-1">
            <FacetFilters
              filters={filters}
              folders={folders}
              isLoadingFolders={isLoadingFolders}
              hasInvalidYearInput={hasInvalidYearInput}
              onFilterChange={updateFilter}
              onReset={resetFilters}
            />
          </div>

          {/* Columna de Resultados */}
          <section className="lg:col-span-3 space-y-4">
            {/* Barra de estado / conteo / modo utilizado */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 px-1">
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  {hasSearchCriteria ? (
                    isLoading ? (
                      'Consultando documentos...'
                    ) : totalCount > 0 ? (
                      <>
                        Mostrando{' '}
                        <strong className="text-slate-900">
                          {rangeStart}–{rangeEnd}
                        </strong>{' '}
                        de <strong className="text-slate-900">{totalCount}</strong> documento(s)
                      </>
                    ) : (
                      'Sin coincidencias para esta consulta'
                    )
                  ) : (
                    'Escribe una consulta o aplica un filtro para explorar la base documental'
                  )}
                </span>

                {!isLoading && executedModeMeta && hasSearchCriteria && (
                  <span
                    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${executedModeMeta.badgeClass}`}
                  >
                    Modo utilizado: {executedModeMeta.shortLabel}
                  </span>
                )}

                {!isLoading && tiempoRespuestaMs !== null && hasSearchCriteria && (
                  <span className="text-[11px] text-slate-400">{tiempoRespuestaMs} ms</span>
                )}
              </div>

              {!isLoading && totalCount > 0 && (
                <span>
                  Página {page} de {Math.max(1, totalPages)}
                </span>
              )}
            </div>

            {/* Mensaje de Error */}
            {(error || actionError) && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex flex-wrap items-start justify-between gap-3"
              >
                <div>
                  <p className="font-semibold">
                    {error
                      ? 'No fue posible completar la búsqueda:'
                      : 'No fue posible completar la acción:'}
                  </p>
                  <p className="mt-1 text-xs">{error ?? actionError}</p>
                </div>
                {error ? (
                  <button
                    type="button"
                    onClick={refetch}
                    className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 transition shrink-0"
                  >
                    Reintentar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActionError(null)}
                    className="text-xs font-semibold hover:underline shrink-0"
                  >
                    Cerrar
                  </button>
                )}
              </div>
            )}

            {/* Estado de Carga */}
            {isLoading && <SearchSkeleton />}

            {/* Estado de Resultados Vacíos */}
            {!isLoading && !error && hasSearchCriteria && results.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                  No se encontraron documentos coincidentes
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {filters.modo === 'semantico'
                    ? `Ningún documento superó el umbral de similitud semántica (${Math.round(
                        umbralSimilitud * 100
                      )}%). Puedes probar el modo Híbrido o Convencional, o ajustar los filtros aplicados.`
                    : 'Intenta reformular tu consulta con términos más generales o verifica los filtros de carpeta, formato, tipo y año.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {filters.modo === 'semantico' && query.trim().length >= 2 && (
                    <button
                      type="button"
                      onClick={() => updateFilter('modo', 'hibrido')}
                      className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
                    >
                      Probar en modo Híbrido
                    </button>
                  )}
                  {activeFiltersCount > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                    >
                      Limpiar filtros
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Estado Inicial (Sin búsqueda ni filtros activos) */}
            {!isLoading && !error && !hasSearchCriteria && (
              <div className="rounded-xl border border-[#E2E7DC] bg-white p-8 text-center shadow-xs">
                <h3 className="text-base font-semibold text-[#121513]">
                  ¿Qué deseas consultar hoy?
                </h3>
                <p className="mt-1.5 text-xs text-[#57615A] max-w-md mx-auto leading-relaxed">
                  Prueba buscando:{' '}
                  <button
                    type="button"
                    onClick={() => setQuery('solicitud de grado')}
                    className="text-[#006837] hover:underline font-semibold"
                  >
                    &ldquo;solicitud de grado&rdquo;
                  </button>
                  ,{' '}
                  <button
                    type="button"
                    onClick={() => setQuery('trabajo de grado')}
                    className="text-[#006837] hover:underline font-semibold"
                  >
                    &ldquo;trabajo de grado&rdquo;
                  </button>{' '}
                  o{' '}
                  <button
                    type="button"
                    onClick={() => setQuery('planeación estratégica')}
                    className="text-[#006837] hover:underline font-semibold"
                  >
                    &ldquo;planeación estratégica&rdquo;
                  </button>
                  . También puedes filtrar directamente por carpeta, formato, tipo o año.
                </p>
              </div>
            )}

            {/* Lista de Resultados */}
            {!isLoading &&
              results.map((doc) => (
                <SearchResultCard
                  key={doc.id}
                  document={doc}
                  searchQuery={query}
                  threshold={umbralSimilitud}
                  onPreview={handlePreview}
                  onDownload={handleDownload}
                />
              ))}

            {/* Paginación */}
            {!isLoading && totalPages > 1 && (
              <nav
                aria-label="Paginación de resultados"
                className="flex items-center justify-center gap-2 pt-4"
              >
                <button
                  type="button"
                  disabled={!hasPrevPage}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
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
                  onClick={() => setPage((prev) => prev + 1)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition"
                >
                  Siguiente
                </button>
              </nav>
            )}
          </section>
        </div>
      )}

      {/* Modal de Previsualización Pública de Solo Lectura (CU03 / Regla IA-01) */}
      {previewingDoc && (
        <ViewDocumentModal
          key={previewingDoc.id}
          documentId={previewingDoc.id}
          initialDocument={previewingDoc}
          allowReindex={false}
          autoOpenPreview={true}
          previewOnly={true}
          onClose={() => setPreviewingDoc(null)}
        />
      )}
    </main>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          <SearchSkeleton />
        </main>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}

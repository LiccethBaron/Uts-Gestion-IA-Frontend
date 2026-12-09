'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { searchService } from '../services/searchService';
import {
  DocumentItem,
  DocumentFormat,
  SearchFolderBreadcrumb,
  SearchFolderItem,
  SearchMode,
  SearchPagination,
  SearchQueryDTO,
} from '../types/document.types';
import { useDebounce } from './useDebounce';
import { env } from '../config/env';

export interface UseSearchFilters {
  tipo?: string;
  formato?: DocumentFormat;
  anio?: string;
  carpetaId?: string;
  includeSubfolders?: boolean;
  modo: SearchMode;
}

export interface UseSearchInitialOptions {
  initialQuery?: string;
  initialCarpetaId?: string;
  initialModo?: SearchMode;
  initialIncludeSubfolders?: boolean;
}

const EMPTY_BREADCRUMBS: SearchFolderBreadcrumb[] = [];
const EMPTY_CARPETAS: SearchFolderItem[] = [];

interface SearchState {
  resolvedKey: string;
  results: DocumentItem[];
  totalCount: number;
  modoUtilizado: SearchMode | null;
  modoSolicitado: SearchMode | null;
  umbralSimilitud: number;
  tiempoRespuestaMs: number | null;
  pagination: SearchPagination | null;
  currentFolder: SearchFolderItem | null;
  breadcrumbs: SearchFolderBreadcrumb[];
  carpetas: SearchFolderItem[];
  error: string | null;
}

const INITIAL_SEARCH_STATE: SearchState = {
  resolvedKey: '',
  results: [],
  totalCount: 0,
  modoUtilizado: null,
  modoSolicitado: null,
  umbralSimilitud: env.SIMILARITY_THRESHOLD,
  tiempoRespuestaMs: null,
  pagination: null,
  currentFolder: null,
  breadcrumbs: EMPTY_BREADCRUMBS,
  carpetas: EMPTY_CARPETAS,
  error: null,
};

function parseValidYear(rawYear?: string): number | undefined {
  if (!rawYear) return undefined;
  const trimmed = rawYear.trim();
  if (!trimmed) return undefined;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(parsed) || parsed < 1980 || parsed > 2100) {
    return undefined;
  }
  return parsed;
}

export function useSearch(options?: UseSearchInitialOptions) {
  const [query, setQueryState] = useState<string>(options?.initialQuery ?? '');
  const [filters, setFilters] = useState<UseSearchFilters>(() => {
    const initialModo = options?.initialModo ?? 'hibrido';
    const hasInitialQuery = Boolean(
      options?.initialQuery && options.initialQuery.trim().length >= 2
    );
    return {
      modo: initialModo,
      carpetaId: options?.initialCarpetaId || undefined,
      includeSubfolders:
        initialModo === 'convencional'
          ? Boolean(options?.initialCarpetaId && hasInitialQuery)
          : options?.initialCarpetaId
            ? (options?.initialIncludeSubfolders ?? true)
            : false,
    };
  });
  const [searchState, setSearchState] = useState<SearchState>(INITIAL_SEARCH_STATE);
  const [page, setPage] = useState<number>(1);
  const [reloadTick, setReloadTick] = useState<number>(0);
  const pageSize = 10;

  const debouncedQuery = useDebounce(query, env.SEARCH_DEBOUNCE_MS);
  const debouncedYear = useDebounce(filters.anio ?? '', env.SEARCH_DEBOUNCE_MS);

  const trimmedQuery = query.trim() === '' ? '' : debouncedQuery.trim();
  const effectiveQuery = trimmedQuery.length >= 2 ? trimmedQuery : undefined;
  const isQueryTooShort = query.trim().length === 1;

  const validYear = parseValidYear(filters.anio?.trim() ? debouncedYear : '');
  const hasInvalidYearInput = Boolean(
    filters.anio?.trim() && parseValidYear(filters.anio) === undefined
  );

  const isConventionalMode = filters.modo === 'convencional';

  const hasDocumentFilters = Boolean(
    filters.tipo || filters.formato || validYear !== undefined
  );

  const hasFacetCriteria = Boolean(hasDocumentFilters || filters.carpetaId);

  const hasSearchCriteria = Boolean(isConventionalMode || effectiveQuery || hasFacetCriteria);

  const requestParams = useMemo<SearchQueryDTO | null>(() => {
    if (!hasSearchCriteria) return null;
    const offset = (page - 1) * pageSize;
    const includeSubfolders = isConventionalMode
      ? Boolean(filters.carpetaId && (effectiveQuery || hasDocumentFilters))
      : filters.carpetaId
        ? Boolean(filters.includeSubfolders)
        : false;

    return {
      q: effectiveQuery,
      tipo: filters.tipo,
      formato: filters.formato,
      anio: validYear,
      carpetaId: filters.carpetaId,
      includeSubfolders,
      modo: filters.modo,
      page,
      limit: pageSize,
      offset,
    };
  }, [
    hasSearchCriteria,
    isConventionalMode,
    effectiveQuery,
    hasDocumentFilters,
    filters.tipo,
    filters.formato,
    validYear,
    filters.carpetaId,
    filters.includeSubfolders,
    filters.modo,
    page,
    pageSize,
  ]);

  const searchKey = useMemo(
    () => (requestParams ? `${JSON.stringify(requestParams)}#${reloadTick}` : ''),
    [requestParams, reloadTick]
  );

  useEffect(() => {
    if (!requestParams || !searchKey) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const fetchResults = async () => {
      try {
        const response = await searchService.searchDocuments(requestParams, {
          signal: controller.signal,
        });
        if (!cancelled) {
          const total =
            response.total ??
            response.pagination?.total ??
            response.count ??
            (response.data ? response.data.length : 0);

          setSearchState({
            resolvedKey: searchKey,
            results: response.data || [],
            totalCount: total,
            modoUtilizado: response.modo ?? requestParams.modo ?? 'hibrido',
            modoSolicitado: response.modoSolicitado ?? requestParams.modo ?? 'hibrido',
            umbralSimilitud: response.umbralSimilitud ?? env.SIMILARITY_THRESHOLD,
            tiempoRespuestaMs: response.tiempoRespuestaMs ?? null,
            pagination: response.pagination ?? null,
            currentFolder: response.currentFolder ?? null,
            breadcrumbs: response.breadcrumbs ?? EMPTY_BREADCRUMBS,
            carpetas: response.carpetas ?? EMPTY_CARPETAS,
            error: null,
          });
        }
      } catch (err) {
        if (cancelled || controller.signal.aborted) {
          return;
        }
        setSearchState({
          resolvedKey: searchKey,
          results: [],
          totalCount: 0,
          modoUtilizado: null,
          modoSolicitado: requestParams.modo ?? 'hibrido',
          umbralSimilitud: env.SIMILARITY_THRESHOLD,
          tiempoRespuestaMs: null,
          pagination: null,
          currentFolder: null,
          breadcrumbs: EMPTY_BREADCRUMBS,
          carpetas: EMPTY_CARPETAS,
          error:
            err instanceof Error
              ? err.message
              : 'Ocurrió un error al ejecutar la búsqueda documental',
        });
      }
    };

    void fetchResults();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [requestParams, searchKey]);

  const setQuery = useCallback((nextQuery: string) => {
    setQueryState(nextQuery);
    setPage(1);
  }, []);

  const updateFilter = useCallback(
    <K extends keyof UseSearchFilters>(key: K, value: UseSearchFilters[K]) => {
      setFilters((prev: UseSearchFilters) => {
        const next: UseSearchFilters = { ...prev, [key]: value };
        if (key === 'carpetaId' && !value) {
          next.includeSubfolders = false;
        }
        if (key === 'modo' && value === 'convencional') {
          const hasDocFilters = Boolean(
            next.tipo || next.formato || parseValidYear(next.anio) !== undefined
          );
          if (!hasDocFilters && query.trim().length < 2) {
            next.includeSubfolders = false;
          }
        }
        return next;
      });
      setPage(1);
    },
    [query]
  );

  const navigateToFolder = useCallback((folderId?: string) => {
    setFilters((prev) => ({
      ...prev,
      carpetaId: folderId || undefined,
      includeSubfolders: false,
    }));
    setQueryState('');
    setPage(1);
  }, []);

  const clearDocumentFilters = useCallback(() => {
    setFilters((prev) => ({
      modo: prev.modo,
      carpetaId: prev.carpetaId,
      includeSubfolders: prev.modo === 'convencional' ? false : prev.includeSubfolders,
    }));
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setFilters((prev) => ({ modo: prev.modo }));
    setPage(1);
  }, []);

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (filters.carpetaId) count += 1;
    if (filters.formato) count += 1;
    if (filters.tipo) count += 1;
    if (filters.anio?.trim()) count += 1;
    return count;
  }, [filters]);

  const isLoading = Boolean(searchKey) && searchState.resolvedKey !== searchKey;
  const isResolvedForCurrentKey = Boolean(searchKey) && searchState.resolvedKey === searchKey;

  return {
    query,
    setQuery,
    filters,
    updateFilter,
    navigateToFolder,
    clearDocumentFilters,
    resetFilters,
    isConventionalMode,
    results: isResolvedForCurrentKey ? searchState.results : [],
    totalCount: isResolvedForCurrentKey ? searchState.totalCount : 0,
    modoUtilizado: isResolvedForCurrentKey ? searchState.modoUtilizado : null,
    modoSolicitado: isResolvedForCurrentKey ? searchState.modoSolicitado : filters.modo,
    umbralSimilitud: isResolvedForCurrentKey
      ? searchState.umbralSimilitud
      : env.SIMILARITY_THRESHOLD,
    tiempoRespuestaMs: isResolvedForCurrentKey ? searchState.tiempoRespuestaMs : null,
    pagination: isResolvedForCurrentKey ? searchState.pagination : null,
    currentFolder: isResolvedForCurrentKey ? searchState.currentFolder : null,
    breadcrumbs: isResolvedForCurrentKey ? searchState.breadcrumbs : EMPTY_BREADCRUMBS,
    carpetas: isResolvedForCurrentKey ? searchState.carpetas : EMPTY_CARPETAS,
    hasSearchCriteria,
    activeFiltersCount,
    isQueryTooShort,
    hasInvalidYearInput,
    isLoading,
    error: isResolvedForCurrentKey ? searchState.error : null,
    page,
    setPage,
    pageSize,
    refetch,
  };
}

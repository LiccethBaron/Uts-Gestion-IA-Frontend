'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { documentService } from '../services/documentService';
import { useDebounce } from './useDebounce';
import {
  DocumentFormat,
  DocumentItem,
  DocumentSortBy,
  DocumentsPagination,
  ExtractionStatus,
  ListDocumentsParams,
  SortOrder,
} from '../types/document.types';

export interface AdminDocumentsFilters {
  carpetaId: string;
  includeSubfolders: boolean;
  formato: DocumentFormat | '';
  tipo: string;
  anio: string;
  estadoExtraccion: ExtractionStatus | '';
  sortBy: DocumentSortBy;
  sortOrder: SortOrder;
}

const DEFAULT_FILTERS: AdminDocumentsFilters = {
  carpetaId: '',
  includeSubfolders: false,
  formato: '',
  tipo: '',
  anio: '',
  estadoExtraccion: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

const DEFAULT_LIMIT = 10;

const EMPTY_PAGINATION: DocumentsPagination = {
  page: 1,
  limit: DEFAULT_LIMIT,
  offset: 0,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

interface DocumentsFetchState {
  resolvedKey: string;
  items: DocumentItem[];
  pagination: DocumentsPagination;
  error: string | null;
}

const INITIAL_FETCH_STATE: DocumentsFetchState = {
  resolvedKey: '',
  items: [],
  pagination: EMPTY_PAGINATION,
  error: null,
};

function parseValidYear(rawYear: string): number | undefined {
  const trimmed = rawYear.trim();
  if (!trimmed) return undefined;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(parsed) || parsed < 1980 || parsed > 2100) {
    return undefined;
  }
  return parsed;
}

/**
 * Hook para listar, buscar, filtrar, ordenar y paginar documentos administrativos (PDG-45).
 */
export function useDocuments(initialLimit: number = DEFAULT_LIMIT) {
  const [searchQuery, setSearchQueryState] = useState<string>('');
  const [filters, setFilters] = useState<AdminDocumentsFilters>(DEFAULT_FILTERS);
  const [page, setPage] = useState<number>(1);
  const [limit, setLimitState] = useState<number>(initialLimit);
  const [reloadTick, setReloadTick] = useState<number>(0);
  const [fetchState, setFetchState] = useState<DocumentsFetchState>(INITIAL_FETCH_STATE);

  const debouncedSearch = useDebounce(searchQuery);
  const debouncedYear = useDebounce(filters.anio);

  const validYear = parseValidYear(debouncedYear);
  const hasInvalidYearInput = Boolean(
    filters.anio.trim() && parseValidYear(filters.anio) === undefined
  );

  const requestParams = useMemo<ListDocumentsParams>(() => {
    const trimmedSearch = debouncedSearch.trim();
    return {
      q: trimmedSearch || undefined,
      carpetaId: filters.carpetaId || undefined,
      includeSubfolders: filters.carpetaId ? filters.includeSubfolders : false,
      formato: filters.formato || undefined,
      tipo: filters.tipo.trim() || undefined,
      anio: validYear,
      estadoExtraccion: filters.estadoExtraccion || undefined,
      page,
      limit,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
    };
  }, [
    debouncedSearch,
    filters.carpetaId,
    filters.includeSubfolders,
    filters.formato,
    filters.tipo,
    validYear,
    filters.estadoExtraccion,
    page,
    limit,
    filters.sortBy,
    filters.sortOrder,
  ]);

  const requestKey = useMemo(
    () => `${JSON.stringify(requestParams)}#${reloadTick}`,
    [requestParams, reloadTick]
  );

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const loadDocuments = async () => {
      try {
        const response = await documentService.getDocuments(requestParams, {
          signal: controller.signal,
        });

        if (!cancelled) {
          setFetchState({
            resolvedKey: requestKey,
            items: response.items,
            pagination: response.pagination,
            error: null,
          });
        }
      } catch (err) {
        if (cancelled || controller.signal.aborted) {
          return;
        }
        setFetchState((prev) => ({
          resolvedKey: requestKey,
          items: prev.items,
          pagination: prev.pagination,
          error:
            err instanceof Error
              ? err.message
              : 'No fue posible cargar el listado de documentos.',
        }));
      }
    };

    void loadDocuments();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [requestKey, requestParams]);

  const setSearchQuery = useCallback((value: string) => {
    setSearchQueryState(value);
    setPage(1);
  }, []);

  const updateFilter = useCallback(
    <K extends keyof AdminDocumentsFilters>(key: K, value: AdminDocumentsFilters[K]) => {
      setFilters((prev) => {
        const next: AdminDocumentsFilters = { ...prev, [key]: value };
        if (key === 'carpetaId' && !value) {
          next.includeSubfolders = false;
        }
        return next;
      });
      setPage(1);
    },
    []
  );

  const setLimit = useCallback((nextLimit: number) => {
    setLimitState(nextLimit);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQueryState('');
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }, []);

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim()) count += 1;
    if (filters.carpetaId) count += 1;
    if (filters.formato) count += 1;
    if (filters.tipo.trim()) count += 1;
    if (filters.anio.trim()) count += 1;
    if (filters.estadoExtraccion) count += 1;
    return count;
  }, [searchQuery, filters]);

  const isLoading = fetchState.resolvedKey !== requestKey;
  const isInitialLoading = fetchState.resolvedKey === '';

  return {
    documents: fetchState.items,
    pagination: fetchState.pagination,
    error: fetchState.resolvedKey === requestKey ? fetchState.error : null,
    isLoading,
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
  };
}

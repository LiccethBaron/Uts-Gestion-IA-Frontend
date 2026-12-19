import { apiClient } from './apiClient';
import { documentService } from './documentService';
import { SearchQueryDTO, SearchResponse, DocumentItem } from '../types/document.types';
import { sanitizeSearchQuery } from '../utils/sanitize';

/**
 * Agrupa resultados por documento conservando el fragmento con mayor score de similitud.
 * Evita tarjetas repetidas y colisiones de claves React como salvaguarda defensiva.
 */
function deduplicateSearchResults(items: DocumentItem[]): DocumentItem[] {
  const bestByDocId = new Map<string, DocumentItem>();

  for (const item of items) {
    const existing = bestByDocId.get(item.id);
    if (!existing || item.scoreSimilitud > existing.scoreSimilitud) {
      bestByDocId.set(item.id, item);
    }
  }

  return Array.from(bestByDocId.values());
}

/**
 * Servicio para el Módulo de Búsqueda y Recuperación Documental (CU01, CU02, RF-01, RF-02, RF-05).
 */
export const searchService = {
  /**
   * Ejecuta búsqueda híbrida, semántica o convencional con filtros facetados y paginación.
   */
  async searchDocuments(
    params: SearchQueryDTO,
    options?: { signal?: AbortSignal }
  ): Promise<SearchResponse> {
    const sanitizedQuery = params.q ? sanitizeSearchQuery(params.q) : '';

    const response = await apiClient.get<SearchResponse>(
      '/search',
      {
        q: sanitizedQuery || undefined,
        modo: params.modo ?? 'hibrido',
        carpetaId: params.carpetaId || undefined,
        includeSubfolders: params.carpetaId
          ? params.includeSubfolders
            ? 'true'
            : 'false'
          : undefined,
        tipo: params.tipo?.trim() || undefined,
        formato: params.formato || undefined,
        anio: params.anio,
        page: params.page,
        limit: params.limit ?? 10,
        offset: params.offset,
      },
      {
        signal: options?.signal,
      }
    );

    const deduplicated = deduplicateSearchResults(response.data ?? []);
    return {
      ...response,
      data: deduplicated,
      count: deduplicated.length,
      total: response.total ?? response.pagination?.total ?? deduplicated.length,
    };
  },

  /**
   * Recupera el detalle completo y metadatos verificados de un documento específico (CU03 / PDG-46).
   */
  async getDocumentDetail(
    documentId: string,
    options?: { signal?: AbortSignal }
  ): Promise<DocumentItem> {
    return documentService.getDocumentDetail(documentId, options);
  },
};

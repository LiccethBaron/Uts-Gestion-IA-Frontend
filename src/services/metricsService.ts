import { apiClient } from './apiClient';
import type {
  AdminMetricsApiResponse,
  AdminMetricsData,
  AiHealthApiResponse,
  AiHealthCheckResult,
} from '../types/metrics.types';

const AI_HEALTH_TIMEOUT_MS = 20000;

/**
 * Servicio HTTP para métricas institucionales, estado de pgvector/HNSW (PDG-21)
 * y diagnóstico de conectividad del motor de embeddings IA (PDG-20).
 */
export const metricsService = {
  /**
   * Obtiene métricas del repositorio, estado de pgvector/HNSW y configuración IA.
   */
  async getMetrics(options?: { signal?: AbortSignal }): Promise<AdminMetricsData> {
    const response = await apiClient.get<AdminMetricsApiResponse>('/admin/metrics', undefined, {
      signal: options?.signal,
    });
    return response.data;
  },

  /**
   * Ejecuta una prueba real de conectividad contra la API de embeddings y verifica pgvector/HNSW.
   */
  async checkAiHealth(): Promise<AiHealthCheckResult> {
    const response = await apiClient.get<AiHealthApiResponse>('/admin/ai-health', undefined, {
      timeoutMs: AI_HEALTH_TIMEOUT_MS,
    });
    return response.data;
  },
};

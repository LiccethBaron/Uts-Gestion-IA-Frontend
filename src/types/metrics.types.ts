/**
 * Tipos estrictos para métricas administrativas, estado de pgvector/HNSW (PDG-21)
 * y diagnóstico del motor de embeddings IA (PDG-20).
 */

export interface VectorStoreStatus {
  pgvectorInstalled: boolean;
  pgvectorVersion: string | null;
  hnswIndexReady: boolean;
  embeddingDimension: number;
}

export interface AiConfigSummary {
  model: string;
  dimension: number;
  apiKeyConfigured: boolean;
  similarityThreshold: number;
}

export interface AdminMetricsData {
  totalDocumentos: number;
  totalCarpetas: number;
  totalLogsRegistrados: number;
  totalFragmentosVectorizados: number;
  documentosVectorizados: number;
  vectorStore: VectorStoreStatus;
  aiConfig: AiConfigSummary;
}

export interface AdminMetricsApiResponse {
  success: boolean;
  data: AdminMetricsData;
}

export type AiEngineMode = 'live' | 'mock';

export interface AiHealthCheckResult {
  ok: boolean;
  mode: AiEngineMode;
  model: string;
  dimension: number;
  latencyMs: number;
  pgvectorInstalled: boolean;
  hnswIndexReady: boolean;
  checkedAt: string;
  error?: string;
}

export interface AiHealthApiResponse {
  success: boolean;
  data: AiHealthCheckResult;
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../services/apiClient';
import { metricsService } from '../services/metricsService';
import type { AdminMetricsData, AiHealthCheckResult } from '../types/metrics.types';

interface MetricsFetchState {
  resolvedTick: number;
  data: AdminMetricsData | null;
  error: string | null;
}

const INITIAL_METRICS_STATE: MetricsFetchState = {
  resolvedTick: -1,
  data: null,
  error: null,
};

export function useAdminMetrics() {
  const [reloadTick, setReloadTick] = useState<number>(0);
  const [metricsState, setMetricsState] = useState<MetricsFetchState>(INITIAL_METRICS_STATE);

  const [isCheckingAi, setIsCheckingAi] = useState<boolean>(false);
  const [aiHealth, setAiHealth] = useState<AiHealthCheckResult | null>(null);
  const [aiHealthError, setAiHealthError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const loadMetrics = async () => {
      try {
        const data = await metricsService.getMetrics({ signal: controller.signal });
        if (!cancelled) {
          setMetricsState({
            resolvedTick: reloadTick,
            data,
            error: null,
          });
        }
      } catch (err) {
        if (cancelled || controller.signal.aborted) return;
        setMetricsState((prev) => ({
          resolvedTick: reloadTick,
          data: prev.data,
          error:
            err instanceof Error
              ? err.message
              : 'No fue posible consultar las métricas del repositorio.',
        }));
      }
    };

    void loadMetrics();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [reloadTick]);

  const refreshMetrics = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  const runAiHealthCheck = useCallback(async (): Promise<AiHealthCheckResult | null> => {
    setIsCheckingAi(true);
    setAiHealthError(null);
    try {
      const result = await metricsService.checkAiHealth();
      setAiHealth(result);
      // Refrescar métricas para mantener sincronizados los contadores y el estado HNSW/pgvector
      setReloadTick((prev) => prev + 1);
      return result;
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setAiHealthError(
          'El endpoint GET /api/admin/ai-health no está disponible en el servidor backend.'
        );
      } else {
        setAiHealthError(
          err instanceof Error
            ? err.message
            : 'No fue posible ejecutar la prueba de conectividad de IA.'
        );
      }
      return null;
    } finally {
      setIsCheckingAi(false);
    }
  }, []);

  const isLoading = metricsState.resolvedTick !== reloadTick;
  const isInitialLoading = isLoading && metricsState.data === null;

  return {
    metrics: metricsState.data,
    metricsError: metricsState.error,
    isLoading,
    isInitialLoading,
    refreshMetrics,
    aiHealth,
    aiHealthError,
    isCheckingAi,
    runAiHealthCheck,
  };
}

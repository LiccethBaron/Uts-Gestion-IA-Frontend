'use client';

import React from 'react';
import Link from 'next/link';
import { useAdminMetrics } from '../../hooks/useAdminMetrics';
import { formatLocalizedDateTime } from '../../utils/formatters';

function formatNumber(value: number): string {
  return new Intl.NumberFormat('es-CO').format(value);
}

export function AdminDashboardClient() {
  const {
    metrics,
    metricsError,
    isLoading,
    isInitialLoading,
    refreshMetrics,
    aiHealth,
    aiHealthError,
    isCheckingAi,
    runAiHealthCheck,
  } = useAdminMetrics();

  const totalDocumentos = metrics?.totalDocumentos ?? 0;
  const documentosVectorizados = metrics?.documentosVectorizados ?? 0;
  const totalCarpetas = metrics?.totalCarpetas ?? 0;
  const totalFragmentos = metrics?.totalFragmentosVectorizados ?? 0;
  const totalLogs = metrics?.totalLogsRegistrados ?? 0;

  const vectorPercent =
    totalDocumentos > 0 ? Math.round((documentosVectorizados / totalDocumentos) * 100) : 0;

  const pgvectorInstalled = aiHealth?.pgvectorInstalled ?? metrics?.vectorStore.pgvectorInstalled ?? false;
  const hnswIndexReady = aiHealth?.hnswIndexReady ?? metrics?.vectorStore.hnswIndexReady ?? false;
  const pgvectorVersion = metrics?.vectorStore.pgvectorVersion ?? null;
  const embeddingModel = aiHealth?.model ?? metrics?.aiConfig.model ?? 'gemini-embedding-001';
  const embeddingDimension = aiHealth?.dimension ?? metrics?.aiConfig.dimension ?? 768;
  const apiKeyConfigured = metrics?.aiConfig.apiKeyConfigured ?? false;
  const similarityThreshold = metrics?.aiConfig.similarityThreshold ?? 0.6;

  const isInfraHealthy = Boolean(metrics && pgvectorInstalled && hnswIndexReady);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Bloque Superior 2 Columnas: Métricas Institucionales + Lienzo Punteado Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Columna Izquierda: Identidad + Cuadrícula 2x2 de Indicadores */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#121513] tracking-tight">
                  Panel Principal
                </h1>
                {isInitialLoading ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    Consultando...
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isInfraHealthy
                        ? 'bg-[#121513] text-[#C3D730]'
                        : 'bg-amber-100 text-amber-900 border border-amber-300'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isInfraHealthy ? 'bg-[#C3D730]' : 'bg-amber-500'
                      }`}
                      aria-hidden="true"
                    />
                    {isInfraHealthy ? 'Operativo' : 'Revisión pendiente'}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                Estado del repositorio institucional, almacén vectorial pgvector y motor de
                embeddings IA.
              </p>
            </div>

            <button
              type="button"
              onClick={refreshMetrics}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DACF] bg-white px-3 py-1.5 text-xs font-semibold text-[#121513] shadow-xs hover:border-[#C3D730] hover:bg-[#FAFBF8] disabled:opacity-50 transition"
            >
              <svg
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span>Actualizar</span>
            </button>
          </div>

          {metricsError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
            >
              <span>
                <strong>Error al cargar métricas:</strong> {metricsError}
              </span>
              <button
                type="button"
                onClick={refreshMetrics}
                className="rounded-md bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-800 transition"
              >
                Reintentar
              </button>
            </div>
          )}

          {/* Grid 2x2 estilo tarjetas de estado con caja de ícono */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* KPI 1: Documentos */}
            <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs hover:border-[#C3D730] transition flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-[#121513] text-[#C3D730] flex items-center justify-center shrink-0 border border-[#282F2B]">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="7" cy="9" r="1.8" />
                  <circle cx="12" cy="9" r="1.8" />
                  <circle cx="17" cy="9" r="1.8" />
                  <circle cx="7" cy="15" r="1.8" />
                  <circle cx="12" cy="15" r="1.8" />
                  <circle cx="17" cy="15" r="1.8" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#878787]">
                  Documentos Registrados
                </span>
                {isInitialLoading ? (
                  <div className="mt-1.5 h-5 w-16 rounded bg-slate-200 animate-pulse" />
                ) : (
                  <p className="text-lg font-extrabold text-[#121513] leading-tight mt-0.5">
                    {formatNumber(totalDocumentos)}
                  </p>
                )}
                <span className="text-[11px] font-semibold text-[#006837]">
                  {isInitialLoading
                    ? 'Calculando...'
                    : `${vectorPercent}% vectorizados (${formatNumber(documentosVectorizados)})`}
                </span>
              </div>
            </div>

            {/* KPI 2: Fragmentos en pgvector */}
            <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs hover:border-[#C3D730] transition flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 border border-blue-200/80">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#878787]">
                  Fragmentos Vectoriales
                </span>
                {isInitialLoading ? (
                  <div className="mt-1.5 h-5 w-16 rounded bg-slate-200 animate-pulse" />
                ) : (
                  <p className="text-lg font-extrabold text-blue-700 leading-tight mt-0.5">
                    {formatNumber(totalFragmentos)}
                  </p>
                )}
                <span className="text-[11px] text-slate-500">
                  Almacén pgvector ({embeddingDimension}d)
                </span>
              </div>
            </div>

            {/* KPI 3: Carpetas */}
            <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs hover:border-[#C3D730] transition flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-[#F4F8D3] text-[#006837] flex items-center justify-center shrink-0 border border-[#D4E27B]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                  />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#878787]">
                  Carpetas Institucionales
                </span>
                {isInitialLoading ? (
                  <div className="mt-1.5 h-5 w-16 rounded bg-slate-200 animate-pulse" />
                ) : (
                  <p className="text-lg font-extrabold text-[#121513] leading-tight mt-0.5">
                    {formatNumber(totalCarpetas)}
                  </p>
                )}
                <span className="text-[11px] text-slate-500">Sincronizadas con Dropbox</span>
              </div>
            </div>

            {/* KPI 4: Auditoría */}
            <div className="rounded-xl border border-[#E2E7DC] bg-white p-4 shadow-xs hover:border-[#C3D730] transition flex items-center gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-[#F0F2EC] text-[#121513] flex items-center justify-center shrink-0 border border-[#DCE1D6]">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#878787]">
                  Eventos de Auditoría
                </span>
                {isInitialLoading ? (
                  <div className="mt-1.5 h-5 w-16 rounded bg-slate-200 animate-pulse" />
                ) : (
                  <p className="text-lg font-extrabold text-[#121513] leading-tight mt-0.5">
                    {formatNumber(totalLogs)}
                  </p>
                )}
                <span className="text-[11px] text-slate-500">Trazabilidad inmutable</span>
              </div>
            </div>
          </div>

          {/* Accesos rápidos */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link
              href="/admin/documents"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#B2C622] bg-[#C3D730] px-3.5 py-2 text-xs font-bold text-[#121513] shadow-xs hover:bg-[#B2C622] transition"
            >
              <span>Gestionar Documentos</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/admin/explorer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DACF] bg-white px-3.5 py-2 text-xs font-semibold text-[#121513] shadow-xs hover:border-[#C3D730] hover:bg-[#FAFBF8] transition"
            >
              <span>Administrar Carpetas</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        {/* Columna Derecha: Panel Grafito Oscuro con Grilla Punteada (estilo Studio) */}
        <div className="lg:col-span-6 rounded-2xl border border-[#282F2B] bg-uts-dots min-h-[300px] p-6 relative flex flex-col items-center justify-center shadow-sm overflow-hidden">
          {/* Indicador superior derecho de pgvector / HNSW */}
          <div className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-lg border border-[#282F2B] bg-[#1A1F1C]/95 px-2.5 py-1 text-[11px] font-medium text-[#B3B3B3]">
            <span
              className={`h-2 w-2 rounded-full ${
                pgvectorInstalled && hnswIndexReady ? 'bg-[#C3D730]' : 'bg-amber-400'
              }`}
              aria-hidden="true"
            />
            <span>
              {pgvectorInstalled
                ? `pgvector${pgvectorVersion ? ` v${pgvectorVersion}` : ''} · ${
                    hnswIndexReady ? 'HNSW Activo' : 'HNSW Pendiente'
                  }`
                : 'pgvector sin detectar'}
            </span>
          </div>

          {/* Tarjeta central de topología e infraestructura IA */}
          <div className="w-full max-w-md rounded-xl border border-[#2E3631] bg-[#1A1F1C]/95 backdrop-blur-xs p-5 shadow-2xl text-white mt-6 sm:mt-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-lg bg-[#C3D730]/15 border border-[#C3D730]/40 text-[#C3D730] flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.8}
                      d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
                    />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-white truncate">
                    Repositorio Principal UTS
                  </h2>
                  <p className="text-[11px] text-[#B3B3B3] truncate">
                    PostgreSQL 16 · Dropbox Institucional
                  </p>
                  <p className="text-[10px] font-mono text-[#878787] mt-0.5 truncate">
                    {embeddingModel} · {embeddingDimension}d
                  </p>
                </div>
              </div>

              <span className="rounded-md bg-[#C3D730] px-1.5 py-0.5 text-[10px] font-black text-[#121513] shrink-0">
                UTS
              </span>
            </div>

            {/* Telemetría de Vector Store e IA */}
            <div className="mt-4 pt-3 border-t border-[#282F2B] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#B3B3B3]">
              <span>
                HNSW{' '}
                <strong className={hnswIndexReady ? 'text-[#C3D730]' : 'text-amber-400'}>
                  {isInitialLoading ? '...' : hnswIndexReady ? 'Listo' : 'Pendiente'}
                </strong>
              </span>
              <span className="text-[#282F2B]">•</span>
              <span>
                Umbral <strong className="text-white">≥ {similarityThreshold.toFixed(2)}</strong>
              </span>
              <span className="text-[#282F2B]">•</span>
              <span>
                API IA{' '}
                <strong className={apiKeyConfigured ? 'text-[#C3D730]' : 'text-amber-400'}>
                  {isInitialLoading ? '...' : apiKeyConfigured ? 'Live' : 'Simulado'}
                </strong>
              </span>
            </div>

            {/* Acción bajo demanda: Probar conexión IA (PDG-20 + PDG-21) */}
            <div className="mt-4 pt-3 border-t border-[#282F2B] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#B3B3B3]">
                  Diagnóstico de embeddings e índice
                </span>
                <button
                  type="button"
                  disabled={isCheckingAi}
                  onClick={() => void runAiHealthCheck()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C3D730]/50 bg-[#C3D730]/15 px-3 py-1.5 text-[11px] font-bold text-[#C3D730] hover:bg-[#C3D730] hover:text-[#121513] disabled:opacity-50 transition"
                >
                  {isCheckingAi && (
                    <span
                      className="h-3 w-3 rounded-full border-2 border-current border-t-transparent animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>{isCheckingAi ? 'Probando IA...' : 'Probar conexión IA'}</span>
                </button>
              </div>

              {aiHealthError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/40 bg-red-950/60 px-3 py-2 text-[11px] text-red-200"
                >
                  {aiHealthError}
                </div>
              )}

              {aiHealth && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`rounded-lg border px-3 py-2 text-[11px] space-y-1 ${
                    aiHealth.ok && aiHealth.mode === 'live'
                      ? 'border-[#C3D730]/40 bg-[#C3D730]/10 text-slate-100'
                      : 'border-amber-400/40 bg-amber-950/50 text-amber-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span
                      className={
                        aiHealth.ok && aiHealth.mode === 'live'
                          ? 'text-[#C3D730]'
                          : 'text-amber-300'
                      }
                    >
                      {aiHealth.ok && aiHealth.mode === 'live'
                        ? 'Conectividad IA y pgvector verificados'
                        : aiHealth.ok && aiHealth.mode === 'mock'
                          ? 'Modo simulado activo (falta GEMINI_API_KEY)'
                          : 'Diagnóstico completado con observaciones'}
                    </span>
                    <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-black/30">
                      {aiHealth.mode} · {aiHealth.latencyMs}ms
                    </span>
                  </div>
                  <p className="text-[10px] font-mono text-[#B3B3B3]">
                    {aiHealth.model} ({aiHealth.dimension}d) ·{' '}
                    {formatLocalizedDateTime(aiHealth.checkedAt)}
                  </p>
                  {aiHealth.error && (
                    <p className="text-[11px] text-amber-200">{aiHealth.error}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Panel de Estado Técnico de Infraestructura IA y Almacén Vectorial */}
      <div className="rounded-2xl border border-[#E2E7DC] bg-white shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E7DC] bg-[#FAFBF8] px-6 py-4">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
            <h2 className="text-sm font-bold text-[#121513]">
              Estado del Almacén Vectorial y Motor de Embeddings
            </h2>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span>
                <strong className="text-[#121513] font-bold">
                  {formatNumber(documentosVectorizados)}/{formatNumber(totalDocumentos)}
                </strong>{' '}
                Documentos con vectores
              </span>
              <span>
                <strong className="text-blue-700 font-bold">
                  {formatNumber(totalFragmentos)}
                </strong>{' '}
                Chunks en pgvector
              </span>
            </div>
          </div>
          <span className="rounded-full border border-[#D4DACF] bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600">
            Dimensión {embeddingDimension}d · Coseno HNSW
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#ECEFE8] text-xs">
          <div className="p-5 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#878787]">
              Extensión pgvector
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold border ${
                  pgvectorInstalled
                    ? 'bg-[#F4F8D3] text-[#006837] border-[#D2DF72]'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {isInitialLoading
                  ? 'Consultando...'
                  : pgvectorInstalled
                    ? `Instalada${pgvectorVersion ? ` (v${pgvectorVersion})` : ''}`
                    : 'No detectada'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Almacenamiento nativo de embeddings vectoriales en PostgreSQL.
            </p>
          </div>

          <div className="p-5 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#878787]">
              Índice HNSW (Coseno)
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold border ${
                  hnswIndexReady
                    ? 'bg-[#F4F8D3] text-[#006837] border-[#D2DF72]'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {isInitialLoading ? 'Consultando...' : hnswIndexReady ? 'Activo' : 'Pendiente'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Acelera consultas aproximadas de similitud coseno en documento_vector.
            </p>
          </div>

          <div className="p-5 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#878787]">
              Servicio de Embeddings IA
            </span>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold border ${
                  apiKeyConfigured
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {isInitialLoading
                  ? 'Consultando...'
                  : apiKeyConfigured
                    ? `API Activa (${embeddingModel})`
                    : 'Modo simulado (sin API Key)'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Umbral mínimo de relevancia semántica configurado en ≥ {similarityThreshold.toFixed(2)}.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

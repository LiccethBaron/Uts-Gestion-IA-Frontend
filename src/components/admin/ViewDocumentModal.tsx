'use client';

import React, { useEffect, useRef, useState } from 'react';
import { documentService } from '../../services/documentService';
import { DocumentItem, ReindexDocumentResponse } from '../../types/document.types';
import {
  formatLocalizedDateTime,
  getExtractionStatusMeta,
  getFormatBadgeClasses,
} from '../../utils/formatters';
import { CopyablePath } from '../ui/CopyablePath';

interface ViewDocumentModalProps {
  documentId: string;
  initialDocument?: DocumentItem;
  onClose: () => void;
  onEdit?: (doc: DocumentItem) => void;
  onDelete?: (doc: DocumentItem) => void;
  onReindexed?: (response: ReindexDocumentResponse) => void;
  allowReindex?: boolean;
  autoOpenPreview?: boolean;
  previewOnly?: boolean;
}

interface PreviewFetchState {
  resolvedKey: string;
  data: DocumentItem | null;
  error: string | null;
}

const INITIAL_PREVIEW_STATE: PreviewFetchState = {
  resolvedKey: '',
  data: null,
  error: null,
};

type PreviewViewerMode = 'primary' | 'google';

export const ViewDocumentModal: React.FC<ViewDocumentModalProps> = ({
  documentId,
  initialDocument,
  onClose,
  onReindexed,
  allowReindex = true,
  autoOpenPreview = false,
  previewOnly = false,
}) => {
  const [reloadTick, setReloadTick] = useState(0);
  const [previewState, setPreviewState] = useState<PreviewFetchState>(INITIAL_PREVIEW_STATE);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [isReindexing, setIsReindexing] = useState(false);
  const [reindexFeedback, setReindexFeedback] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const [isPreviewOpen, setIsPreviewOpen] = useState(autoOpenPreview);
  const [isPreparingPreview, setIsPreparingPreview] = useState(false);
  const [isIframeLoading, setIsIframeLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [cachedTempUrl, setCachedTempUrl] = useState<string | null>(null);
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [viewerMode, setViewerMode] = useState<PreviewViewerMode>('primary');

  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);
  const hasAutoOpenedPreviewRef = useRef(false);

  const requestKey = `${documentId}#${reloadTick}`;

  useEffect(() => {
    return () => {
      if (pdfBlobUrlRef.current) {
        URL.revokeObjectURL(pdfBlobUrlRef.current);
        pdfBlobUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (previewOnly && initialDocument) {
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const loadPreview = async () => {
      try {
        const freshDoc = await documentService.getDocumentDetail(documentId, {
          signal: controller.signal,
        });
        if (!cancelled) {
          setPreviewState({
            resolvedKey: requestKey,
            data: freshDoc,
            error: null,
          });
        }
      } catch (err) {
        if (cancelled || controller.signal.aborted) return;
        setPreviewState({
          resolvedKey: requestKey,
          data: null,
          error:
            err instanceof Error
              ? err.message
              : 'No fue posible cargar el detalle del documento desde el servidor.',
        });
      }
    };

    void loadPreview();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [documentId, requestKey, previewOnly, initialDocument]);

  const isLoading = !(previewOnly && initialDocument) && previewState.resolvedKey !== requestKey;
  const fetchError = previewState.resolvedKey === requestKey ? previewState.error : null;
  const resolvedDoc =
    previewState.resolvedKey === requestKey && previewState.data
      ? previewState.data
      : (initialDocument ?? null);

  const extractionMeta = getExtractionStatusMeta(resolvedDoc?.estadoExtraccion);
  const readings = resolvedDoc?.documentosLectura ?? [];

  const ensureTempUrl = async (docId: string, forceRefresh = false): Promise<string> => {
    if (!forceRefresh && cachedTempUrl) {
      return cachedTempUrl;
    }
    const url = await documentService.getDownloadUrl(docId);
    if (!url) {
      throw new Error('No se obtuvo un enlace temporal desde Dropbox.');
    }
    setCachedTempUrl(url);
    return url;
  };

  const handleDownload = async () => {
    if (!resolvedDoc || isDownloading) return;
    setDownloadError(null);
    setIsDownloading(true);

    try {
      const downloadUrl = await ensureTempUrl(resolvedDoc.id);
      window.open(downloadUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? err.message
          : 'No fue posible generar el enlace de descarga segura desde Dropbox.'
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleReindex = async () => {
    if (!resolvedDoc || isReindexing) return;
    setReindexFeedback(null);
    setIsReindexing(true);

    try {
      const response = await documentService.triggerReindex(resolvedDoc.id);
      const { estadoExtraccion, totalVectores, modoEmbedding, mensajeError } = response.data;
      if (estadoExtraccion === 'VECTORIZADO') {
        const modeNote =
          modoEmbedding === 'mock' ? ' (modo simulado: falta GEMINI_API_KEY en el backend)' : '';
        setReindexFeedback({
          type: modoEmbedding === 'mock' ? 'warning' : 'success',
          message: `Vectorización completada (${totalVectores} fragmentos)${modeNote}.`,
        });
      } else {
        setReindexFeedback({
          type: 'warning',
          message: `Marcado como DESCONOCIDO: ${
            mensajeError || 'no fue posible extraer texto legible del documento.'
          }`,
        });
      }
      setReloadTick((prev) => prev + 1);
      onReindexed?.(response);
    } catch (err) {
      setReindexFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No fue posible reindexar el documento en este momento.',
      });
    } finally {
      setIsReindexing(false);
    }
  };

  const openAndLoadPreview = async (
    forceReload = false,
    requestedMode: PreviewViewerMode = viewerMode
  ) => {
    if (!resolvedDoc || isPreparingPreview) return;

    setIsPreviewOpen(true);
    setPreviewError(null);
    bodyScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });

    const isPdf = resolvedDoc.formato === 'pdf';
    const hasReadySource =
      !forceReload &&
      Boolean(cachedTempUrl) &&
      (requestedMode === 'google' || !isPdf || Boolean(pdfBlobUrl));

    if (hasReadySource) {
      setViewerMode(requestedMode);
      if (!isPdf || requestedMode === 'google') {
        setIsIframeLoading(true);
      }
      return;
    }

    setIsPreparingPreview(true);
    try {
      const tempUrl = await ensureTempUrl(resolvedDoc.id, forceReload);

      if (isPdf && requestedMode === 'primary') {
        try {
          const response = await fetch(tempUrl);
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          const buffer = await response.arrayBuffer();
          const blob = new Blob([buffer], { type: 'application/pdf' });
          const nextBlobUrl = URL.createObjectURL(blob);

          if (pdfBlobUrlRef.current) {
            URL.revokeObjectURL(pdfBlobUrlRef.current);
          }
          pdfBlobUrlRef.current = nextBlobUrl;
          setPdfBlobUrl(nextBlobUrl);
          setViewerMode('primary');
          setIsIframeLoading(false);
        } catch {
          // Fallback automático a Google Docs Viewer si el navegador bloquea fetch directo al PDF
          setViewerMode('google');
          setIsIframeLoading(true);
        }
      } else {
        setViewerMode(requestedMode);
        setIsIframeLoading(true);
      }
    } catch (err) {
      setPreviewError(
        err instanceof Error
          ? err.message
          : 'No fue posible preparar la previsualización del documento desde Dropbox.'
      );
      setIsIframeLoading(false);
    } finally {
      setIsPreparingPreview(false);
    }
  };

  const handleTogglePreview = () => {
    if (isPreviewOpen) {
      setIsPreviewOpen(false);
      return;
    }
    void openAndLoadPreview(false, viewerMode);
  };

  const handleSwitchViewerMode = (nextMode: PreviewViewerMode) => {
    if (nextMode === viewerMode) return;
    if (nextMode === 'primary' && resolvedDoc?.formato === 'pdf' && !pdfBlobUrl) {
      void openAndLoadPreview(false, 'primary');
      return;
    }
    setViewerMode(nextMode);
    setIsIframeLoading(nextMode === 'google' || resolvedDoc?.formato !== 'pdf');
  };

  useEffect(() => {
    if (!autoOpenPreview || !resolvedDoc || hasAutoOpenedPreviewRef.current) {
      return;
    }
    const timer = window.setTimeout(() => {
      hasAutoOpenedPreviewRef.current = true;
      void openAndLoadPreview(false, 'primary');
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpenPreview, resolvedDoc?.id]);

  const iframeSrc = (() => {
    if (!cachedTempUrl || !resolvedDoc) return null;
    if (viewerMode === 'google') {
      return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(cachedTempUrl)}`;
    }
    if (resolvedDoc.formato === 'pdf') {
      return (
        pdfBlobUrl ??
        `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(cachedTempUrl)}`
      );
    }
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(cachedTempUrl)}`;
  })();

  const primaryViewerLabel = resolvedDoc?.formato === 'pdf' ? 'Visor PDF' : 'Visor Office';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="view-document-modal-title"
    >
      <div
        className={`w-full ${
          isPreviewOpen ? 'max-w-5xl' : 'max-w-2xl'
        } rounded-2xl border border-[#E2E7DC] bg-white shadow-xl my-6 overflow-hidden transition-[max-width] duration-200`}
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800">
                {resolvedDoc?.codigo ?? 'Cargando...'}
              </span>
              {resolvedDoc && (
                <>
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getFormatBadgeClasses(
                      resolvedDoc.formato
                    )}`}
                  >
                    .{resolvedDoc.formato}
                  </span>
                  {!previewOnly && (
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-bold ${extractionMeta.badgeClass}`}
                    >
                      {extractionMeta.label}
                    </span>
                  )}
                </>
              )}
              {isLoading && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-emerald-600 border-t-transparent animate-spin" />
                  Consultando detalle...
                </span>
              )}
            </div>
            <h2
              id="view-document-modal-title"
              className="mt-2 text-base font-bold text-slate-900 leading-snug break-words"
            >
              {resolvedDoc?.nombre ?? 'Detalle del Documento'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de vista previa"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 shrink-0 transition"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Contenido */}
        <div
          ref={bodyScrollRef}
          className="p-6 space-y-5 max-h-[78vh] overflow-y-auto"
        >
          {/* Panel desplegable de previsualización del archivo */}
          {isPreviewOpen && resolvedDoc && (
            <section
              aria-label="Previsualización del documento"
              className="rounded-xl border border-[#282F2B] bg-[#121513] overflow-hidden shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#282F2B] bg-[#121513] px-4 py-2.5 text-xs text-slate-200">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2 w-2 rounded-full bg-[#C3D730] shrink-0" aria-hidden="true" />
                  <span className="font-semibold text-white truncate">
                    Vista previa · .{resolvedDoc.formato.toUpperCase()}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div
                    role="group"
                    aria-label="Seleccionar visor de previsualización"
                    className="inline-flex rounded-lg border border-[#282F2B] bg-[#1A1F1C] p-0.5 text-[11px]"
                  >
                    <button
                      type="button"
                      onClick={() => handleSwitchViewerMode('primary')}
                      className={`rounded-md px-2 py-1 font-semibold transition ${
                        viewerMode === 'primary'
                          ? 'bg-[#C3D730] text-[#121513]'
                          : 'text-[#B3B3B3] hover:text-white'
                      }`}
                    >
                      {primaryViewerLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchViewerMode('google')}
                      className={`rounded-md px-2 py-1 font-semibold transition ${
                        viewerMode === 'google'
                          ? 'bg-[#C3D730] text-[#121513]'
                          : 'text-[#B3B3B3] hover:text-white'
                      }`}
                    >
                      Visor alternativo
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isPreparingPreview}
                    onClick={() => void openAndLoadPreview(true, viewerMode)}
                    title="Recargar previsualización"
                    className="rounded-lg border border-[#282F2B] bg-[#1A1F1C] px-2.5 py-1 text-[11px] font-medium text-[#B3B3B3] hover:border-[#C3D730]/70 hover:text-white disabled:opacity-50 transition"
                  >
                    Recargar
                  </button>
                </div>
              </div>

              <div className="relative h-[60vh] min-h-[380px] bg-slate-100">
                {previewError ? (
                  <div className="flex h-full flex-col items-center justify-center p-6 text-center bg-white">
                    <div className="max-w-md space-y-3">
                      <p className="text-sm font-bold text-red-800">
                        No fue posible mostrar la previsualización
                      </p>
                      <p className="text-xs text-slate-600">{previewError}</p>
                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void openAndLoadPreview(true, viewerMode)}
                          className="rounded-lg border border-[#B2C622] bg-[#C3D730] px-3.5 py-1.5 text-xs font-bold text-[#121513] hover:bg-[#B2C622] transition"
                        >
                          Reintentar
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDownload()}
                          className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                        >
                          Descargar archivo
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {(isPreparingPreview || isIframeLoading) && (
                      <div
                        role="status"
                        aria-live="polite"
                        className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-white/90 backdrop-blur-[1px]"
                      >
                        <span className="h-7 w-7 rounded-full border-3 border-[#006837] border-t-transparent animate-spin" />
                        <p className="text-xs font-semibold text-[#121513]">
                          Cargando previsualización del documento...
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Si tarda o no carga en pantalla, prueba cambiar a{' '}
                          {viewerMode === 'primary' ? 'Visor alternativo' : primaryViewerLabel}.
                        </p>
                      </div>
                    )}

                    {iframeSrc && (
                      <iframe
                        key={`${viewerMode}-${iframeSrc}`}
                        src={iframeSrc}
                        title={`Previsualización de ${resolvedDoc.nombre}`}
                        onLoad={() => setIsIframeLoading(false)}
                        className="h-full w-full border-0 bg-white"
                      />
                    )}
                  </>
                )}
              </div>
            </section>
          )}
          {fetchError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
            >
              <div>
                <strong className="font-semibold">Error al consultar vista previa:</strong>{' '}
                {fetchError}
              </div>
              <button
                type="button"
                onClick={() => setReloadTick((prev) => prev + 1)}
                className="rounded-lg bg-red-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-red-800 transition shrink-0"
              >
                Reintentar
              </button>
            </div>
          )}

          {downloadError && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
            >
              <strong className="font-semibold">Descarga no disponible:</strong> {downloadError}
            </div>
          )}

          {!previewOnly && (!resolvedDoc && isLoading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-16 rounded-xl bg-slate-100" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[1, 2, 3, 4, 5, 6].map((item) => (
                  <div key={item} className="h-14 rounded-lg bg-slate-100" />
                ))}
              </div>
              <div className="h-24 rounded-xl bg-slate-100" />
            </div>
          ) : resolvedDoc ? (
            <>
              {/* Descripción */}
              <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Descripción Institucional
                </h3>
                <p className="mt-1.5 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                  {resolvedDoc.descripcion.trim() ||
                    'Este documento no cuenta con una descripción registrada.'}
                </p>
              </section>

              {/* Metadatos principales */}
              <section aria-label="Metadatos del documento">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Metadatos e Indexación
                </h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <dt className="text-[11px] font-medium text-slate-500">Carpeta Madre</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {resolvedDoc.carpetaMadre}
                    </dd>
                    {resolvedDoc.carpetaRuta && (
                      <dd className="mt-0.5 font-mono text-[10px] text-slate-500 break-all">
                        {resolvedDoc.carpetaRuta}
                      </dd>
                    )}
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <dt className="text-[11px] font-medium text-slate-500">Tipo Documental</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {resolvedDoc.tipo || 'Sin clasificar'}
                    </dd>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <dt className="text-[11px] font-medium text-slate-500">Año del Documento</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {resolvedDoc.anio > 0 ? resolvedDoc.anio : 'No registrado'}
                    </dd>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <dt className="text-[11px] font-medium text-slate-500">
                      Fragmentos Vectorizados (IA)
                    </dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {resolvedDoc.totalVectores !== undefined
                        ? `${resolvedDoc.totalVectores} fragmento(s) indexado(s)`
                        : 'Sin información de vectores'}
                    </dd>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <dt className="text-[11px] font-medium text-slate-500">
                      Modificación en Dropbox
                    </dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {formatLocalizedDateTime(resolvedDoc.fechaModificacionDropbox)}
                    </dd>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white p-3">
                    <dt className="text-[11px] font-medium text-slate-500">
                      Registro y Actualización
                    </dt>
                    <dd className="mt-0.5 text-[11px] text-slate-700">
                      Creado: {formatLocalizedDateTime(resolvedDoc.createdAt)}
                    </dd>
                    <dd className="mt-0.5 text-[11px] text-slate-500">
                      Editado: {formatLocalizedDateTime(resolvedDoc.updatedAt)}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Información técnica en Dropbox */}
              <section
                aria-label="Ubicación e integridad en Dropbox"
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs"
              >
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Vínculo en Dropbox e Integridad
                </h3>

                <div>
                  <span className="text-[11px] font-medium text-slate-500">
                    Ruta Canónica en Dropbox
                  </span>
                  <div className="mt-0.5">
                    <CopyablePath
                      path={resolvedDoc.rutaCompleta}
                      wrap={true}
                      className="font-mono text-[11px] text-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-[11px] font-medium text-slate-500">Dropbox File ID</span>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-700 break-all">
                      {resolvedDoc.dropboxFileId || 'No disponible'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-slate-500">
                      Hash de Contenido (SHA-256)
                    </span>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-700 break-all">
                      {resolvedDoc.hashContenido || 'No disponible'}
                    </p>
                  </div>
                </div>
              </section>

              {/* Historial de lectura / extracción */}
              <section aria-label="Historial de lectura y extracción">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Estado de Lectura y Extracción ({readings.length})
                </h3>
                {readings.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-3 text-xs text-slate-500">
                    {isLoading
                      ? 'Cargando registros de lectura...'
                      : 'No hay registros de extracción asociados a este documento.'}
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                    {readings.map((reading) => {
                      const statusMeta = getExtractionStatusMeta(reading.estadoExtraccion);
                      return (
                        <li
                          key={reading.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded border px-2 py-0.5 text-[10px] font-bold ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500">
                              Hash: {reading.hashContenido.slice(0, 14)}…
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500">
                            {formatLocalizedDateTime(reading.fechaCambio)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
              No se encontró información disponible para este documento.
            </div>
          ))}
        </div>

        {/* Pie de modal con acciones */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            {resolvedDoc && (
              <>
                {!previewOnly && (
                  <button
                    type="button"
                    disabled={isPreparingPreview}
                    aria-expanded={isPreviewOpen}
                    onClick={handleTogglePreview}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold shadow-xs disabled:opacity-50 transition ${
                      isPreviewOpen
                        ? 'border-[#282F2B] bg-[#121513] text-[#C3D730] hover:bg-[#1A1F1C]'
                        : 'border-[#B2C622] bg-[#C3D730] text-[#121513] hover:bg-[#B2C622]'
                    }`}
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                    <span>
                      {isPreparingPreview
                        ? 'Cargando vista previa...'
                        : isPreviewOpen
                          ? 'Ocultar previsualización'
                          : 'Previsualizar documento'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isDownloading}
                  onClick={() => void handleDownload()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#006837] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#00522B] disabled:opacity-50 transition"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                  <span>{isDownloading ? 'Generando enlace...' : 'Descargar desde Dropbox'}</span>
                </button>

                {allowReindex && (
                  <button
                    type="button"
                    disabled={isReindexing}
                    onClick={() => void handleReindex()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 shadow-xs hover:bg-blue-100 disabled:opacity-50 transition"
                  >
                    {isReindexing && (
                      <span
                        className="h-3 w-3 rounded-full border-2 border-blue-700 border-t-transparent animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>{isReindexing ? 'Reindexando...' : 'Reindexar IA'}</span>
                  </button>
                )}
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
          >
            Cerrar
          </button>
        </div>

        {reindexFeedback && (
          <div
            role={reindexFeedback.type === 'error' ? 'alert' : 'status'}
            className={`border-t px-6 py-2.5 text-xs ${
              reindexFeedback.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : reindexFeedback.type === 'warning'
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {reindexFeedback.message}
          </div>
        )}
      </div>
    </div>
  );
};

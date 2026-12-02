'use client';

import React, { useEffect, useState } from 'react';
import { documentService } from '../../services/documentService';
import { DocumentItem } from '../../types/document.types';
import {
  formatLocalizedDateTime,
  getExtractionStatusMeta,
  getFormatBadgeClasses,
} from '../../utils/formatters';

interface ViewDocumentModalProps {
  documentId: string;
  initialDocument?: DocumentItem;
  onClose: () => void;
  onEdit?: (doc: DocumentItem) => void;
  onDelete?: (doc: DocumentItem) => void;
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

export const ViewDocumentModal: React.FC<ViewDocumentModalProps> = ({
  documentId,
  initialDocument,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [reloadTick, setReloadTick] = useState(0);
  const [previewState, setPreviewState] = useState<PreviewFetchState>(INITIAL_PREVIEW_STATE);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const requestKey = `${documentId}#${reloadTick}`;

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
  }, [documentId, requestKey]);

  const isLoading = previewState.resolvedKey !== requestKey;
  const fetchError = previewState.resolvedKey === requestKey ? previewState.error : null;
  const resolvedDoc =
    previewState.resolvedKey === requestKey && previewState.data
      ? previewState.data
      : (initialDocument ?? null);

  const extractionMeta = getExtractionStatusMeta(resolvedDoc?.estadoExtraccion);
  const readings = resolvedDoc?.documentosLectura ?? [];

  const handleDownload = async () => {
    if (!resolvedDoc || isDownloading) return;
    setDownloadError(null);
    setIsDownloading(true);

    try {
      const downloadUrl = await documentService.getDownloadUrl(resolvedDoc.id);
      if (!downloadUrl) {
        setDownloadError('No se obtuvo un enlace temporal de descarga desde Dropbox.');
        return;
      }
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="view-document-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-xl my-8 overflow-hidden">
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
                  <span
                    className={`rounded border px-2 py-0.5 text-[10px] font-bold ${extractionMeta.badgeClass}`}
                  >
                    {extractionMeta.label}
                  </span>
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
              {resolvedDoc?.nombre ?? 'Detalle del Documento (PDG-46)'}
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
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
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

          {!resolvedDoc && isLoading ? (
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
                  <p className="mt-0.5 font-mono text-[11px] text-slate-800 break-all">
                    {resolvedDoc.rutaCompleta}
                  </p>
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
          )}
        </div>

        {/* Pie de modal con acciones */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex flex-wrap items-center gap-2">
            {resolvedDoc && (
              <button
                type="button"
                disabled={isDownloading}
                onClick={() => void handleDownload()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50 transition"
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
            )}

            {resolvedDoc && onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(resolvedDoc);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Editar metadatos
              </button>
            )}

            {resolvedDoc && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(resolvedDoc);
                }}
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition"
              >
                Eliminar
              </button>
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
      </div>
    </div>
  );
};

import { DocumentFormat, SearchMode } from '../types/document.types';
import { env } from '../config/env';

/**
 * Convierte un score de similitud coseno (0.0 a 1.0) en formato de porcentaje legible.
 */
export function formatSimilarityScore(score: number): string {
  if (typeof score !== 'number' || isNaN(score)) return '0%';
  const percentage = Math.max(0, Math.min(100, score * 100));
  return `${percentage.toFixed(1)}%`;
}

/**
 * Devuelve la clasificación cualitativa y clases Tailwind asociadas al umbral de IA.
 * Regla IA-02: score < 0.60 se considera baja afinidad.
 */
export function getSimilarityLevel(
  score: number,
  threshold: number = env.SIMILARITY_THRESHOLD
): {
  label: string;
  badgeClass: string;
  progressClass: string;
} {
  if (score >= 0.85) {
    return {
      label: 'Alta afinidad',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      progressClass: 'bg-emerald-600',
    };
  }
  if (score >= threshold) {
    return {
      label: 'Afinidad moderada',
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
      progressClass: 'bg-blue-600',
    };
  }
  return {
    label: 'Baja afinidad',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    progressClass: 'bg-slate-400',
  };
}

/**
 * Devuelve etiqueta legible y estilos para el modo de búsqueda utilizado por el motor.
 */
export function getSearchModeMeta(mode?: SearchMode): {
  label: string;
  shortLabel: string;
  badgeClass: string;
} {
  switch (mode) {
    case 'hibrido':
      return {
        label: 'Híbrida (IA + Texto)',
        shortLabel: 'Híbrida',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      };
    case 'semantico':
      return {
        label: 'Semántica (IA Vectorial)',
        shortLabel: 'Semántica',
        badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
      };
    case 'convencional':
    default:
      return {
        label: 'Convencional (Palabras clave / Filtros)',
        shortLabel: 'Convencional',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      };
  }
}

/**
 * Devuelve colores Tailwind según el formato del documento (RF-09).
 */
export function getFormatBadgeClasses(format: DocumentFormat): string {
  switch (format) {
    case 'pdf':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'docx':
    case 'doc':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'xlsx':
    case 'xls':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
}

/**
 * Formatea fechas ISO a formato institucional en español.
 */
export function formatLocalizedDate(isoDate?: string): string {
  if (!isoDate) return 'Fecha no registrada';
  try {
    return new Intl.DateTimeFormat('es-CO', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

/**
 * Formatea fechas y horas ISO a formato institucional legible en español.
 */
export function formatLocalizedDateTime(isoDate?: string): string {
  if (!isoDate) return 'No registrada';
  try {
    return new Intl.DateTimeFormat('es-CO', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

/**
 * Devuelve etiqueta y clases Tailwind para el estado de lectura/extracción del documento.
 */
export function getExtractionStatusMeta(status?: string): {
  label: string;
  badgeClass: string;
} {
  switch (status?.toUpperCase()) {
    case 'VECTORIZADO':
      return {
        label: 'Vectorizado',
        badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
      };
    case 'RECONOCIDO':
      return {
        label: 'Reconocido',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 'REINDEXAR':
      return {
        label: 'Pendiente reindexar',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'DESCONOCIDO':
      return {
        label: 'Error lectura / Sin texto',
        badgeClass: 'bg-red-50 text-red-700 border-red-200',
      };
    default:
      return {
        label: 'Sin lectura',
        badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      };
  }
}


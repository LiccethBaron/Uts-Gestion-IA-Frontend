/**
 * Tipos de datos para el dominio documental y búsqueda semántica UTS.
 * Conforme al Documento de Arquitectura y Especificación Técnica (RF-01, RF-02, RF-04, RF-07, RF-08).
 */

export type DocumentFormat = 'pdf' | 'docx' | 'xlsx' | 'doc' | 'xls';

export type SearchMode = 'hibrido' | 'semantico' | 'convencional';

export type AffinityLevel = 'ALTA' | 'MEDIA' | 'BAJA';

export interface SearchRelevanceDetail {
  scoreSimilitud: number;
  scoreSemantico: number | null;
  scoreLexico: number | null;
  cumpleUmbral: boolean;
  nivelAfinidad: AffinityLevel;
}

export type ExtractionStatus = 'VECTORIZADO' | 'RECONOCIDO' | 'DESCONOCIDO' | 'REINDEXAR';

export type DocumentSortBy =
  | 'createdAt'
  | 'updatedAt'
  | 'nombre'
  | 'codigoDocumental'
  | 'anio'
  | 'fechaModificacionDropbox';

export type SortOrder = 'asc' | 'desc';

export interface DocumentReadingRecord {
  id: string;
  documentoId: string;
  estadoExtraccion: ExtractionStatus | string;
  hashContenido: string;
  fechaCambio: string;
  fechaCreacion: string;
}

export interface DocumentFolderSummary {
  id: string;
  carpetaPadreId?: string | null;
  dropboxId?: string;
  nombre: string;
  rutaCompleta: string;
  createdAt?: string;
}

export interface DocumentMetadataItem {
  id: string;
  documentoId: string;
  clave: string;
  valor: string;
  estadoExtraccion: 'RECONOCIDO' | 'DESCONOCIDO';
}

export interface DocumentItem {
  id: string;
  codigo: string;
  codigoDocumental?: string | null;
  nombre: string;
  descripcion: string;
  formato: DocumentFormat;
  tipo?: string;
  anio: number;
  rutaCompleta: string;
  carpetaMadre: string;
  carpetaId?: string;
  carpetaRuta?: string;
  carpeta?: DocumentFolderSummary;
  dropboxFileId?: string;
  hashContenido?: string;
  estaExcluido: boolean;
  esVigente: boolean;
  scoreSimilitud: number;
  fragmentoTexto?: string | null;
  extractoVerificado?: string | null;
  numeroChunk?: number | null;
  justificacion?: string;
  evidenciaSuficiente?: boolean;
  modoCoincidencia?: SearchMode;
  relevancia?: SearchRelevanceDetail;
  estadoExtraccion?: ExtractionStatus | string;
  documentosLectura?: DocumentReadingRecord[];
  totalVectores?: number;
  fechaModificacionDropbox?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ListDocumentsParams {
  q?: string;
  carpetaId?: string;
  includeSubfolders?: boolean;
  tipo?: string;
  formato?: DocumentFormat;
  anio?: number;
  estadoExtraccion?: ExtractionStatus;
  page?: number;
  limit?: number;
  offset?: number;
  sortBy?: DocumentSortBy;
  sortOrder?: SortOrder;
}

export interface DocumentsPagination {
  page: number;
  limit: number;
  offset: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ListDocumentsResponse {
  items: DocumentItem[];
  total: number;
  count: number;
  pagination: DocumentsPagination;
}

export interface DeleteDocumentOptions {
  confirmCodigo?: string;
  confirmNombre?: string;
}

export interface DeleteDocumentResult {
  id: string;
  codigoDocumental: string | null;
  nombre: string;
  rutaCompleta: string;
  dropboxDeleted: boolean;
}

export interface DeleteDocumentResponse {
  success: boolean;
  message: string;
  data: DeleteDocumentResult;
}

export type ReindexEmbeddingMode = 'live' | 'mock';

export interface ReindexDocumentData {
  documentoId: string;
  estadoExtraccion: 'VECTORIZADO' | 'DESCONOCIDO';
  totalVectores: number;
  chunksGenerados: number;
  modoEmbedding: ReindexEmbeddingMode;
  mensajeError?: string;
}

export interface ReindexDocumentResponse {
  success: boolean;
  message: string;
  data: ReindexDocumentData;
}

export interface SearchQueryDTO {
  q?: string;
  tipo?: string;
  formato?: DocumentFormat;
  anio?: number;
  carpetaId?: string;
  includeSubfolders?: boolean;
  page?: number;
  limit?: number;
  offset?: number;
  modo?: SearchMode;
}

export interface SearchPagination {
  page: number;
  limit: number;
  offset: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface SearchAppliedFilters {
  q: string | null;
  modo: SearchMode;
  carpetaId: string | null;
  includeSubfolders: boolean;
  tipo: string | null;
  formato: DocumentFormat | null;
  anio: number | null;
}

export interface SearchFolderBreadcrumb {
  id: string;
  carpetaPadreId: string | null;
  nombre: string;
  rutaCompleta: string;
}

export interface SearchFolderItem extends SearchFolderBreadcrumb {
  totalSubcarpetas: number;
  totalDocumentos: number;
  totalDocumentosRecursivo: number;
}

export interface SearchResponse {
  success: boolean;
  modo?: SearchMode;
  modoSolicitado?: SearchMode;
  umbralSimilitud?: number;
  count: number;
  total?: number;
  pagination?: SearchPagination;
  filters?: SearchAppliedFilters;
  currentFolder?: SearchFolderItem | null;
  breadcrumbs?: SearchFolderBreadcrumb[];
  carpetas?: SearchFolderItem[];
  data: DocumentItem[];
  tiempoRespuestaMs?: number;
}

export interface FolderItem {
  id: string;
  carpetaPadreId?: string | null;
  dropboxId: string;
  nombre: string;
  rutaCompleta: string;
  createdAt?: string;
  totalSubcarpetas?: number;
  totalDocumentos?: number;
  subcarpetas?: FolderItem[];
}

export interface CreateFolderPayload {
  nombre: string;
  carpetaPadreId?: string;
}

export interface UpdateFolderPayload {
  nombre?: string;
  carpetaPadreId?: string;
}

export interface FolderMutationResponse {
  success: boolean;
  message: string;
  data?: FolderItem;
}

export interface AuditLogItem {
  id: string;
  usuarioId?: string | null;
  documentoId?: string | null;
  tipoEvento: 'BUSQUEDA_CONVENCIONAL' | 'BUSQUEDA_SEMANTICA' | 'DESCARGA';
  terminoBusqueda?: string;
  resultadosObtenidos: number;
  createdAt: string;
}

export interface SyncLogItem {
  id: string;
  fechaInicio: string;
  fechaFin?: string;
  estado: 'EXITOSO' | 'FALLIDO' | 'PARCIAL';
  totalDetectados: number;
  totalProcesados: number;
  totalFallidos: number;
}

export interface CreateDocumentPayload {
  carpetaId: string;
  codigoDocumental?: string | null;
  nombre: string;
  descripcion: string;
  formato: DocumentFormat;
  tipo: string;
  anio: number;
  file?: File | null;
  dropboxFileId?: string;
  rutaCompleta?: string;
  hashContenido?: string;
}

export interface UpdateDocumentMetadataPayload {
  carpetaId?: string;
  codigoDocumental?: string | null;
  nombre?: string;
  descripcion?: string;
  tipo?: string;
  anio?: number;
  formato?: DocumentFormat;
  file?: File | null;
  dropboxFileId?: string;
  rutaCompleta?: string;
  hashContenido?: string;
}

export interface BackendDocumentRecord {
  id: string;
  carpetaId: string;
  codigoDocumental: string | null;
  dropboxFileId: string;
  nombre: string;
  descripcion: string | null;
  formato: string;
  tipo: string | null;
  anio: number | null;
  rutaCompleta: string;
  hashContenido?: string;
  fechaModificacionDropbox?: string;
  createdAt?: string;
  updatedAt?: string;
  carpeta?: DocumentFolderSummary;
  documentosLectura?: DocumentReadingRecord[];
  _count?: {
    documentosVector: number;
  };
}

export interface DropboxFolderFileItem {
  id: string;
  name: string;
  pathDisplay: string;
  size: number;
  serverModified: string;
  contentHash?: string;
  yaVinculado: boolean;
}


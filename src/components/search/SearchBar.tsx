'use client';

import React from 'react';
import { SearchMode } from '../../types/document.types';

interface SearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  mode: SearchMode;
  onModeChange: (mode: SearchMode) => void;
  isLoading?: boolean;
  isQueryTooShort?: boolean;
}

const MODE_OPTIONS: ReadonlyArray<{
  value: SearchMode;
  label: string;
  description: string;
}> = [
  {
    value: 'hibrido',
    label: 'Híbrida (IA + Texto)',
    description: 'Combina similitud semántica con coincidencia exacta en metadatos y contenido',
  },
  {
    value: 'semantico',
    label: 'Semántica (IA)',
    description: 'Búsqueda vectorial por significado (umbral mínimo 60%)',
  },
  {
    value: 'convencional',
    label: 'Convencional',
    description: 'Búsqueda directa por palabras clave, código y filtros sin requerir vectores',
  },
];

function getPlaceholderForMode(mode: SearchMode): string {
  switch (mode) {
    case 'hibrido':
      return 'Escribe una pregunta en lenguaje natural, palabra clave o código (ej. "solicitud de grado", "F-DC-125")...';
    case 'semantico':
      return 'Describe en lenguaje natural lo que necesitas (ej. "requisitos de trabajo de grado en modalidad investigación")...';
    case 'convencional':
      return 'Busca por palabras clave, código documental, nombre oficial o descripción...';
  }
}

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  onQueryChange,
  mode,
  onModeChange,
  isLoading = false,
  isQueryTooShort = false,
}) => {
  return (
    <div className="w-full space-y-3">
      {/* Contenedor del Input */}
      <div className="relative flex items-center">
        <label htmlFor="public-document-search" className="sr-only">
          Buscar documentos institucionales UTS
        </label>

        {/* Icono de Lupa */}
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>

        <input
          id="public-document-search"
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={getPlaceholderForMode(mode)}
          aria-describedby={isQueryTooShort ? 'search-min-length-hint' : undefined}
          className="w-full rounded-xl border border-[#D4DACF] bg-white py-3.5 pl-11 pr-24 text-sm text-[#121513] placeholder:text-[#878787] shadow-xs transition focus:border-[#006837] focus:outline-none focus:ring-2 focus:ring-[#C3D730]/50"
        />

        {/* Indicador de carga o limpiar */}
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 gap-2">
          {isLoading && (
            <svg
              className="w-5 h-5 animate-spin text-[#006837]"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-label="Buscando documentos"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          )}

          {query && !isLoading && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              className="rounded p-1 text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              title="Borrar consulta"
              aria-label="Borrar consulta"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      {isQueryTooShort && (
        <p id="search-min-length-hint" className="text-xs text-amber-700 px-1">
          Escribe al menos 2 caracteres para ejecutar la búsqueda por texto.
        </p>
      )}

      {/* Selector de Modo de Búsqueda */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 px-1">
        <span className="font-medium">Modo de consulta:</span>
        <div
          role="group"
          aria-label="Seleccionar modo de búsqueda"
          className="inline-flex flex-wrap rounded-lg border border-[#E2E7DC] bg-[#ECEFE8] p-0.5 gap-0.5"
        >
          {MODE_OPTIONS.map((option) => {
            const isSelected = mode === option.value;
            const isAiMode = option.value === 'hibrido' || option.value === 'semantico';
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                title={option.description}
                onClick={() => onModeChange(option.value)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1 font-semibold transition focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
                  isSelected
                    ? isAiMode
                      ? 'bg-[#121513] text-[#C3D730] shadow-xs'
                      : 'bg-white text-[#121513] shadow-xs'
                    : 'text-slate-600 hover:text-[#121513]'
                }`}
              >
                {isAiMode && (
                  <span
                    aria-hidden="true"
                    className={`w-2 h-2 rounded-full ${
                      isSelected ? 'bg-[#C3D730] animate-pulse' : 'bg-emerald-600/60'
                    }`}
                  />
                )}
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

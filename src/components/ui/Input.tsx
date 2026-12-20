'use client';

import React from 'react';

export type FieldVisualState = 'default' | 'error' | 'warning';
export type FieldSize = 'sm' | 'md' | 'lg';

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  fieldSize?: FieldSize;
  state?: FieldVisualState;
  hasError?: boolean;
  leadingIcon?: React.ReactNode;
  trailingSlot?: React.ReactNode;
  containerClassName?: string;
}

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  fieldSize?: FieldSize;
  state?: FieldVisualState;
  hasError?: boolean;
}

function getFieldStateClasses(state: FieldVisualState): string {
  if (state === 'error') {
    return 'border-red-400 hover:border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20';
  }
  if (state === 'warning') {
    return 'border-amber-400 hover:border-amber-500 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20';
  }
  return 'border-slate-300 hover:border-[#9EB08E] focus:border-[#006837] focus:ring-2 focus:ring-[#006837]/15';
}

function getFieldSizeClasses(size: FieldSize): string {
  if (size === 'sm') {
    return 'px-2.5 py-1.5 text-xs rounded-lg';
  }
  if (size === 'lg') {
    return 'px-3.5 py-2.5 text-sm rounded-lg';
  }
  return 'px-3 py-2 text-xs rounded-lg';
}

const BASE_FIELD_CLASSES =
  'w-full border bg-white text-[#121513] placeholder:text-slate-400 shadow-xs transition outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400';

/**
 * Input de texto reutilizable alineado visualmente con SelectDropdown (Modo Mixto UTS).
 */
export const Input: React.FC<InputProps> = ({
  fieldSize = 'md',
  state,
  hasError = false,
  leadingIcon,
  trailingSlot,
  containerClassName = '',
  className = '',
  ...rest
}) => {
  const resolvedState: FieldVisualState = state ?? (hasError ? 'error' : 'default');
  const paddingLeftClass = leadingIcon
    ? fieldSize === 'sm'
      ? 'pl-8'
      : fieldSize === 'lg'
        ? 'pl-10'
        : 'pl-9'
    : '';
  const paddingRightClass = trailingSlot ? 'pr-9' : '';

  const inputElement = (
    <input
      aria-invalid={resolvedState === 'error' ? true : rest['aria-invalid']}
      className={`${BASE_FIELD_CLASSES} ${getFieldSizeClasses(fieldSize)} ${getFieldStateClasses(
        resolvedState
      )} ${paddingLeftClass} ${paddingRightClass} ${className}`}
      {...rest}
    />
  );

  if (!leadingIcon && !trailingSlot) {
    return inputElement;
  }

  return (
    <div className={`relative ${containerClassName}`}>
      {leadingIcon && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400"
          aria-hidden="true"
        >
          {leadingIcon}
        </div>
      )}
      {inputElement}
      {trailingSlot && (
        <div className="absolute inset-y-0 right-0 flex items-center pr-2">{trailingSlot}</div>
      )}
    </div>
  );
};

/**
 * Textarea reutilizable alineado visualmente con SelectDropdown e Input (Modo Mixto UTS).
 */
export const Textarea: React.FC<TextareaProps> = ({
  fieldSize = 'md',
  state,
  hasError = false,
  className = '',
  ...rest
}) => {
  const resolvedState: FieldVisualState = state ?? (hasError ? 'error' : 'default');

  return (
    <textarea
      aria-invalid={resolvedState === 'error' ? true : rest['aria-invalid']}
      className={`${BASE_FIELD_CLASSES} ${getFieldSizeClasses(fieldSize)} ${getFieldStateClasses(
        resolvedState
      )} ${className}`}
      {...rest}
    />
  );
};

'use client';

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface SelectDropdownOption {
  value: string;
  label: string;
  badge?: string;
  description?: string;
  disabled?: boolean;
}

export interface SelectDropdownProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: ReadonlyArray<SelectDropdownOption>;
  placeholder?: string;
  disabled?: boolean;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  size?: 'xs' | 'sm' | 'md';
  hasError?: boolean;
  leadingIcon?: React.ReactNode;
  className?: string;
  menuMinWidth?: number;
}

interface MenuPosition {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: 'bottom' | 'top';
}

function normalizeForMatch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function computeMenuPosition(
  triggerEl: HTMLElement,
  menuMinWidth?: number
): MenuPosition {
  const rect = triggerEl.getBoundingClientRect();
  const viewportPadding = 12;
  const gap = 6;
  const preferredMaxHeight = 256;

  const spaceBelow = window.innerHeight - rect.bottom - viewportPadding - gap;
  const spaceAbove = rect.top - viewportPadding - gap;
  const placement: 'bottom' | 'top' =
    spaceBelow >= 190 || spaceBelow >= spaceAbove ? 'bottom' : 'top';

  const availableHeight = placement === 'bottom' ? spaceBelow : spaceAbove;
  const maxHeight = Math.max(120, Math.min(preferredMaxHeight, availableHeight));

  const desiredWidth = Math.max(rect.width, menuMinWidth ?? 0);
  const maxAllowedWidth = Math.max(140, window.innerWidth - viewportPadding * 2);
  const width = Math.min(desiredWidth, maxAllowedWidth);
  const left = Math.max(
    viewportPadding,
    Math.min(rect.left, window.innerWidth - width - viewportPadding)
  );

  if (placement === 'bottom') {
    return {
      top: rect.bottom + gap,
      left,
      width,
      maxHeight,
      placement,
    };
  }

  return {
    bottom: window.innerHeight - rect.top + gap,
    left,
    width,
    maxHeight,
    placement,
  };
}

/**
 * Dropdown accesible y reutilizable con identidad visual Modo Mixto UTS.
 * Renderiza la lista mediante Portal con posicionamiento inteligente para no recortarse dentro de modales.
 */
export const SelectDropdown: React.FC<SelectDropdownProps> = ({
  id,
  value,
  onChange,
  options,
  placeholder = 'Seleccionar...',
  disabled = false,
  ariaLabel,
  ariaLabelledBy,
  size = 'md',
  hasError = false,
  leadingIcon,
  className = '',
  menuMinWidth,
}) => {
  const generatedId = useId();
  const triggerId = id ?? `uts-select-${generatedId}`;
  const listboxId = `${triggerId}-listbox`;

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const typeaheadRef = useRef<{ buffer: string; timer: number | null }>({
    buffer: '',
    timer: null,
  });

  const [isOpen, setIsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);

  const selectedIndex = useMemo(
    () => options.findIndex((opt) => opt.value === value),
    [options, value]
  );
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const findNextEnabledIndex = useCallback(
    (startIndex: number, direction: 1 | -1): number => {
      if (options.length === 0) return -1;
      for (let step = 0; step < options.length; step++) {
        const candidate = (startIndex + direction * step + options.length) % options.length;
        if (!options[candidate].disabled) {
          return candidate;
        }
      }
      return -1;
    },
    [options]
  );

  const closeMenu = useCallback((returnFocus = false) => {
    setIsOpen(false);
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const openMenu = useCallback(
    (preferredIndex?: number) => {
      if (disabled || !triggerRef.current) return;
      setMenuPosition(computeMenuPosition(triggerRef.current, menuMinWidth));
      const initialIndex =
        preferredIndex !== undefined
          ? preferredIndex
          : selectedIndex >= 0 && !options[selectedIndex]?.disabled
            ? selectedIndex
            : findNextEnabledIndex(0, 1);
      setHighlightedIndex(initialIndex);
      setIsOpen(true);
    },
    [disabled, findNextEnabledIndex, menuMinWidth, options, selectedIndex]
  );

  const selectOptionAt = useCallback(
    (index: number) => {
      const option = options[index];
      if (!option || option.disabled) return;
      onChange(option.value);
      closeMenu(true);
    },
    [closeMenu, onChange, options]
  );

  // Cerrar con clic externo y reposicionar en resize/scroll de contenedores padres
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (
        target &&
        (triggerRef.current?.contains(target) || listboxRef.current?.contains(target))
      ) {
        return;
      }
      closeMenu(false);
    };

    const handleReposition = (event?: Event) => {
      if (
        event?.target instanceof Node &&
        listboxRef.current &&
        listboxRef.current.contains(event.target)
      ) {
        return;
      }
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        closeMenu(false);
        return;
      }
      setMenuPosition(computeMenuPosition(triggerRef.current, menuMinWidth));
    };

    const handleWindowKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeMenu(true);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('keydown', handleWindowKeyDown, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('keydown', handleWindowKeyDown, true);
    };
  }, [closeMenu, isOpen, menuMinWidth]);

  // Mantener visible la opción resaltada al navegar con teclado
  useEffect(() => {
    if (!isOpen || highlightedIndex < 0) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIndex, isOpen]);

  // Limpiar temporizador de búsqueda por teclado al desmontar
  useEffect(() => {
    const currentTypeahead = typeaheadRef.current;
    return () => {
      if (currentTypeahead.timer !== null) {
        window.clearTimeout(currentTypeahead.timer);
      }
    };
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else {
          const next = findNextEnabledIndex(highlightedIndex + 1, 1);
          if (next >= 0) setHighlightedIndex(next);
        }
        return;
      }
      case 'ArrowUp': {
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else {
          const prev = findNextEnabledIndex(
            highlightedIndex <= 0 ? options.length - 1 : highlightedIndex - 1,
            -1
          );
          if (prev >= 0) setHighlightedIndex(prev);
        }
        return;
      }
      case 'Home': {
        if (!isOpen) return;
        event.preventDefault();
        const first = findNextEnabledIndex(0, 1);
        if (first >= 0) setHighlightedIndex(first);
        return;
      }
      case 'End': {
        if (!isOpen) return;
        event.preventDefault();
        const last = findNextEnabledIndex(options.length - 1, -1);
        if (last >= 0) setHighlightedIndex(last);
        return;
      }
      case 'Enter':
      case ' ': {
        event.preventDefault();
        if (!isOpen) {
          openMenu();
        } else if (highlightedIndex >= 0) {
          selectOptionAt(highlightedIndex);
        }
        return;
      }
      case 'Tab': {
        if (isOpen) {
          closeMenu(false);
        }
        return;
      }
      default: {
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const state = typeaheadRef.current;
          state.buffer += normalizeForMatch(event.key);
          if (state.timer !== null) {
            window.clearTimeout(state.timer);
          }
          state.timer = window.setTimeout(() => {
            state.buffer = '';
            state.timer = null;
          }, 500);

          const matchedIndex = options.findIndex(
            (opt) => !opt.disabled && normalizeForMatch(opt.label).startsWith(state.buffer)
          );
          if (matchedIndex >= 0) {
            if (isOpen) {
              setHighlightedIndex(matchedIndex);
            } else {
              onChange(options[matchedIndex].value);
            }
          }
        }
      }
    }
  };

  const sizeClasses =
    size === 'xs'
      ? 'px-2 py-1 text-[11px] gap-1.5 rounded-md'
      : size === 'sm'
        ? 'px-2.5 py-1.5 text-xs gap-2 rounded-lg'
        : 'px-3 py-2 text-xs gap-2 rounded-lg';

  const borderClasses = hasError
    ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
    : isOpen
      ? 'border-[#006837] ring-2 ring-[#006837]/15'
      : 'border-slate-300 hover:border-[#9EB08E] focus:border-[#006837] focus:ring-2 focus:ring-[#006837]/15';

  const activeDescendantId =
    isOpen && highlightedIndex >= 0 ? `${listboxId}-opt-${highlightedIndex}` : undefined;

  return (
    <>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={activeDescendantId}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        disabled={disabled}
        onClick={() => {
          if (isOpen) {
            closeMenu(false);
          } else {
            openMenu();
          }
        }}
        onKeyDown={handleKeyDown}
        className={`flex w-full items-center justify-between border bg-white text-left shadow-xs transition outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${sizeClasses} ${borderClasses} ${className}`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {leadingIcon && <span className="shrink-0 text-slate-400">{leadingIcon}</span>}
          <span
            className={`truncate ${
              selectedOption && selectedOption.value !== ''
                ? 'font-medium text-[#121513]'
                : 'text-slate-600'
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-1.5">
          {selectedOption?.badge && (
            <span className="hidden sm:inline-flex items-center rounded-md bg-[#F4F8D3] border border-[#D4E27B] px-1.5 py-0.5 text-[10px] font-semibold text-[#006837]">
              {selectedOption.badge}
            </span>
          )}
          <svg
            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
              isOpen ? 'rotate-180 text-[#006837]' : 'text-slate-400'
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </span>
      </button>

      {isOpen &&
        menuPosition &&
        createPortal(
          <div
            ref={listboxRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: 'fixed',
              top: menuPosition.top,
              bottom: menuPosition.bottom,
              left: menuPosition.left,
              width: menuPosition.width,
              maxHeight: menuPosition.maxHeight,
            }}
            className="z-[70] overflow-y-auto rounded-xl border border-[#DCE3D3] bg-white p-1.5 shadow-xl shadow-slate-900/15 animate-dropdown-in"
          >
            {options.length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-500">Sin opciones disponibles</p>
            ) : (
              options.map((option, index) => {
                const isSelected = option.value === value;
                const isHighlighted = index === highlightedIndex;
                return (
                  <button
                    key={`${option.value}-${index}`}
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    id={`${listboxId}-opt-${index}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={option.disabled}
                    onMouseEnter={() => {
                      if (!option.disabled) setHighlightedIndex(index);
                    }}
                    onClick={() => selectOptionAt(index)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition outline-none disabled:cursor-not-allowed disabled:opacity-45 ${
                      isSelected
                        ? 'bg-[#F4F8D3] text-[#006837] font-semibold'
                        : isHighlighted
                          ? 'bg-[#F6F8F3] text-[#121513]'
                          : 'text-slate-700 hover:bg-[#F6F8F3]'
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate leading-snug">{option.label}</span>
                      {option.description && (
                        <span className="mt-0.5 block truncate font-mono text-[10px] font-normal text-slate-500">
                          {option.description}
                        </span>
                      )}
                    </span>

                    <span className="flex shrink-0 items-center gap-1.5">
                      {option.badge && (
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                            isSelected
                              ? 'bg-[#E5F0B5] text-[#006837]'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {option.badge}
                        </span>
                      )}
                      {isSelected && (
                        <svg
                          className="h-3.5 w-3.5 text-[#006837] shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2.5}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>,
          document.body
        )}
    </>
  );
};

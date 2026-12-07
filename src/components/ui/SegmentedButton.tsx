import { type KeyboardEvent, useRef } from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface SegmentedButtonProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

/**
 * Accessible Material 3 SegmentedButton with WAI-ARIA tablist keyboard navigation:
 * roving tabIndex + ArrowLeft/ArrowRight/Home/End (skipping disabled options).
 */
export function SegmentedButton<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: SegmentedButtonProps<T>) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const enabledIndices = options
    .map((o, i) => (o.disabled ? -1 : i))
    .filter((i) => i >= 0);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
    if (enabledIndices.length <= 1) return;
    const pos = enabledIndices.indexOf(currentIdx);
    if (pos === -1) return;

    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = enabledIndices[(pos + 1) % enabledIndices.length];
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (e.key === 'Home') {
      nextIdx = enabledIndices[0];
    } else if (e.key === 'End') {
      nextIdx = enabledIndices[enabledIndices.length - 1];
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const targetOpt = options[nextIdx];
      onChange(targetOpt.value);
      buttonRefs.current[nextIdx]?.focus();
    }
  };

  const hasSelectedEnabled = options.some((o) => o.value === value && !o.disabled);

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={[
        'grid bg-surface-2 rounded-tile p-1 gap-1',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((opt, idx) => {
        const selected = opt.value === value;
        const isTabStop = selected || (!hasSelectedEnabled && idx === enabledIndices[0]);
        return (
          <button
            key={opt.value}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={opt.disabled ? -1 : isTabStop ? 0 : -1}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={[
              'pressable min-h-12 px-1 rounded-sm text-label font-semibold whitespace-nowrap truncate',
              'disabled:opacity-45 disabled:cursor-not-allowed',
              selected ? 'bg-surface text-text shadow-e1' : 'bg-transparent text-text-2',
            ].join(' ')}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

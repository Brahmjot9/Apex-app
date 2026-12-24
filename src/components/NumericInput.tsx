import { useEffect, useState } from 'react';

interface NumericInputProps {
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  integer?: boolean;
  allowEmpty?: boolean;
  placeholder?: string;
  className?: string;
  step?: string;
}

/**
 * Smooth controlled numeric input that lets users freely clear, backspace,
 * and type decimals (e.g. "175" -> "" -> "182.5") without React fighting the cursor.
 */
export function NumericInput({
  value,
  onChange,
  min,
  max,
  integer = false,
  allowEmpty = true,
  placeholder = '',
  className = '',
  step = 'any',
}: NumericInputProps) {
  const formatVal = (v: number | null) => (v === null || Number.isNaN(v) ? '' : String(v));
  const [text, setText] = useState<string>(() => formatVal(value));
  const [focused, setFocused] = useState(false);

  // Sync external changes (unit toggle, copying previous set, cloud pull) when not actively editing
  useEffect(() => {
    if (!focused) {
      setText(formatVal(value));
    }
  }, [value, focused]);

  const commit = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed === '-' || trimmed === '.') {
      if (allowEmpty) onChange(null);
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return;
    let finalVal = integer ? Math.round(parsed) : parsed;
    if (min !== undefined) finalVal = Math.max(min, finalVal);
    if (max !== undefined) finalVal = Math.min(max, finalVal);
    onChange(finalVal);
  };

  return (
    <input
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      data-step={step}
      value={text}
      placeholder={placeholder}
      className={className}
      onFocus={(e) => {
        setFocused(true);
        // Select existing value so typing immediately replaces it if desired
        e.target.select();
      }}
      onChange={(e) => {
        const next = e.target.value;
        // Allow digits and a single decimal point while typing
        const pattern = integer ? /^\d*$/ : /^\d*\.?\d*$/;
        if (!pattern.test(next)) return;
        setText(next);
        if (next === '') {
          if (allowEmpty) onChange(null);
          return;
        }
        if (next.endsWith('.')) return; // wait until decimals are entered
        const num = Number(next);
        if (!Number.isFinite(num)) return;
        if (min !== undefined && num < min) return; // wait for blur before clamping
        if (max !== undefined && num > max) return;
        onChange(integer ? Math.round(num) : num);
      }}
      onBlur={() => {
        setFocused(false);
        if (text.trim() === '') {
          if (allowEmpty) {
            onChange(null);
            setText('');
          } else {
            setText(formatVal(value));
          }
          return;
        }
        commit(text);
        const num = Number(text);
        if (Number.isFinite(num)) {
          let finalVal = integer ? Math.round(num) : num;
          if (min !== undefined) finalVal = Math.max(min, finalVal);
          if (max !== undefined) finalVal = Math.min(max, finalVal);
          setText(String(finalVal));
        } else {
          setText(formatVal(value));
        }
      }}
    />
  );
}

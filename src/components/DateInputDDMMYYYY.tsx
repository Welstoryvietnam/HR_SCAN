import React, { useEffect, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { formatDateDDMMYYYY, normalizeDateForInput } from '../utils/dateFormat';

interface DateInputDDMMYYYYProps {
  value?: string;
  onChange: (value: string) => void;
  outputFormat?: 'iso' | 'dmy';
  placeholder?: string;
  disabled?: boolean;
  title?: string;
  className?: string;
  ariaLabel?: string;
}

export const DateInputDDMMYYYY: React.FC<DateInputDDMMYYYYProps> = ({
  value = '',
  onChange,
  outputFormat = 'iso',
  placeholder = 'dd/mm/yyyy',
  disabled = false,
  title,
  className = '',
  ariaLabel,
}) => {
  const [text, setText] = useState(() => formatDateDDMMYYYY(value));
  const hiddenPickerRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setText(formatDateDDMMYYYY(value));
  }, [value]);

  const emitNormalized = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      onChange('');
      return;
    }
    const iso = normalizeDateForInput(trimmed);
    if (!iso) return;
    onChange(outputFormat === 'dmy' ? formatDateDDMMYYYY(iso) : iso);
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setText(next);
    if (!next.trim()) {
      onChange('');
      return;
    }
    if (/^\d{1,2}[/-]\d{1,2}[/-]\d{4}$/.test(next.trim()) || /^\d{4}[/-]\d{1,2}[/-]\d{1,2}$/.test(next.trim())) {
      emitNormalized(next);
    }
  };

  const handleBlur = () => {
    if (!text.trim()) {
      onChange('');
      return;
    }
    const iso = normalizeDateForInput(text);
    if (iso) {
      const formatted = formatDateDDMMYYYY(iso);
      setText(formatted);
      onChange(outputFormat === 'dmy' ? formatted : iso);
    } else {
      setText(formatDateDDMMYYYY(value));
    }
  };

  const openPicker = () => {
    if (disabled || !hiddenPickerRef.current) return;
    const picker = hiddenPickerRef.current as HTMLInputElement & { showPicker?: () => void };
    if (typeof picker.showPicker === 'function') {
      try {
        picker.showPicker();
        return;
      } catch {
        // fallback below
      }
    }
    picker.focus();
    picker.click();
  };

  return (
    <div className="relative flex items-center w-full">
      <input
        type="text"
        value={text}
        disabled={disabled}
        title={title}
        aria-label={ariaLabel}
        placeholder={placeholder}
        onChange={handleTextChange}
        onBlur={handleBlur}
        className={`w-full pr-7 ${className}`}
      />
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled}
        onClick={openPicker}
        title={title || 'Chọn ngày (dd/mm/yyyy)'}
        className="absolute right-1.5 text-slate-400 hover:text-[#1a73e8] disabled:opacity-40 p-0.5 cursor-pointer disabled:cursor-not-allowed"
      >
        <Calendar className="w-3.5 h-3.5" />
      </button>
      <input
        ref={hiddenPickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        value={normalizeDateForInput(value)}
        onChange={(e) => {
          const iso = e.target.value;
          setText(formatDateDDMMYYYY(iso));
          onChange(outputFormat === 'dmy' ? formatDateDDMMYYYY(iso) : iso);
        }}
        className="sr-only pointer-events-none"
      />
    </div>
  );
};

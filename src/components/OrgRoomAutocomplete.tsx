import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, ChevronDown } from 'lucide-react';

export interface OrgRoomOption {
  phong: string;
  ban: string;
  khoi: string;
}

export function normalizeVietnameseSearchText(text: string): string {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function filterOrgRoomOptions(
  options: OrgRoomOption[],
  query: string,
  limit = 30
): OrgRoomOption[] {
  const q = normalizeVietnameseSearchText(query);
  if (!q) return options.slice(0, limit);
  const startsWith: OrgRoomOption[] = [];
  const contains: OrgRoomOption[] = [];
  for (const item of options) {
    const phongNorm = normalizeVietnameseSearchText(item.phong);
    const fullNorm = normalizeVietnameseSearchText(`${item.phong} ${item.ban} ${item.khoi}`);
    if (phongNorm.startsWith(q)) {
      startsWith.push(item);
    } else if (fullNorm.includes(q)) {
      contains.push(item);
    }
  }
  return [...startsWith, ...contains].slice(0, limit);
}

interface OrgRoomAutocompleteProps {
  value: string;
  options: OrgRoomOption[];
  onChangeText: (text: string) => void;
  onSelectOption: (opt: OrgRoomOption) => void;
  placeholder?: string;
  className?: string;
}

export const OrgRoomAutocomplete: React.FC<OrgRoomAutocompleteProps> = ({
  value,
  options,
  onChangeText,
  onSelectOption,
  placeholder = 'Gõ tên bếp / phòng...',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const suggestions = useMemo(
    () => filterOrgRoomOptions(options, value, 30),
    [options, value]
  );

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [value]);

  const handlePick = (opt: OrgRoomOption) => {
    onSelectOption(opt);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true);
      return;
    }
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = suggestions[activeIndex] || suggestions[0];
      if (target) handlePick(target);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div className="relative flex items-center">
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChangeText(e.target.value);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full pr-7 ${className}`}
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setOpen((prev) => !prev)}
          className="absolute right-1.5 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
          title="Xem danh sách gợi ý Phòng / Bếp"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg py-1 min-w-[220px]">
          {suggestions.length === 0 ? (
            <div className="px-3 py-2 text-[11px] text-slate-400">
              Không có bếp khớp trong cơ cấu tổ chức (giữ tên gõ tay)
            </div>
          ) : (
            suggestions.map((opt, idx) => {
              const isSelected = opt.phong === value;
              const isHighlighted = idx === activeIndex;
              return (
                <button
                  key={`${opt.khoi}__${opt.ban}__${opt.phong}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handlePick(opt);
                  }}
                  className={`w-full text-left px-3 py-1.5 flex items-start gap-2 transition cursor-pointer ${
                    isHighlighted
                      ? 'bg-blue-50 text-[#1a73e8]'
                      : isSelected
                      ? 'bg-slate-50 text-slate-900'
                      : 'text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate">{opt.phong}</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {opt.khoi} · {opt.ban}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

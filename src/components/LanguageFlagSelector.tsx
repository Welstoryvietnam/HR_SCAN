import React from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { APP_LANGUAGES, AppLanguage } from '../i18n/translations';

export const CountryFlagIcon: React.FC<{ code: AppLanguage; className?: string }> = ({
  code,
  className = 'w-6 h-4',
}) => {
  if (code === 'vi') {
    // Vietnam Flag
    return (
      <svg viewBox="0 0 30 20" className={`${className} rounded-[3px] shadow-2xs shrink-0`} aria-hidden="true">
        <rect width="30" height="20" fill="#DA251D" />
        <polygon
          fill="#FFCD00"
          points="15,4.2 16.45,8.65 21.15,8.65 17.35,11.4 18.8,15.85 15,13.1 11.2,15.85 12.65,11.4 8.85,8.65 13.55,8.65"
        />
      </svg>
    );
  }

  if (code === 'en') {
    // United Kingdom Flag (Union Jack)
    return (
      <svg viewBox="0 0 30 20" className={`${className} rounded-[3px] shadow-2xs shrink-0`} aria-hidden="true">
        <clipPath id="uk-flag-clip">
          <rect width="30" height="20" rx="2" />
        </clipPath>
        <g clipPath="url(#uk-flag-clip)">
          <rect width="30" height="20" fill="#012169" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" strokeWidth="4" />
          <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" strokeWidth="2" />
          <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" strokeWidth="3.6" />
        </g>
      </svg>
    );
  }

  // South Korea Flag (Taegeukgi)
  return (
    <svg viewBox="0 0 30 20" className={`${className} rounded-[3px] shadow-2xs shrink-0 border border-slate-200/80`} aria-hidden="true">
      <rect width="30" height="20" fill="#FFFFFF" />
      {/* Taegeuk */}
      <circle cx="15" cy="10" r="4.4" fill="#CD2E3A" />
      <path d="M10.6,10 A4.4,4.4 0 0,0 19.4,10 A2.2,2.2 0 0,0 15,10 A2.2,2.2 0 0,1 10.6,10 Z" fill="#0047A0" />
      {/* 4 Trigrams (simplified crisp strokes) */}
      <g stroke="#111827" strokeWidth="0.95" strokeLinecap="butt">
        {/* Top-left (Geon: 3 solid) */}
        <line x1="5.2" y1="6.4" x2="8.4" y2="3.2" />
        <line x1="6.3" y1="7.5" x2="9.5" y2="4.3" />
        <line x1="7.4" y1="8.6" x2="10.6" y2="5.4" />
        {/* Bottom-right (Gon: 3 broken) */}
        <line x1="19.4" y1="14.6" x2="20.8" y2="13.2" />
        <line x1="21.2" y1="12.8" x2="22.6" y2="11.4" />
        <line x1="20.5" y1="15.7" x2="21.9" y2="14.3" />
        <line x1="22.3" y1="13.9" x2="23.7" y2="12.5" />
        <line x1="21.6" y1="16.8" x2="23.0" y2="15.4" />
        <line x1="23.4" y1="15.0" x2="24.8" y2="13.6" />
        {/* Top-right (Gam) */}
        <line x1="21.6" y1="3.2" x2="24.8" y2="6.4" />
        <line x1="20.5" y1="4.3" x2="21.9" y2="5.7" />
        <line x1="22.3" y1="6.1" x2="23.7" y2="7.5" />
        <line x1="19.4" y1="5.4" x2="22.6" y2="8.6" />
        {/* Bottom-left (Ri) */}
        <line x1="7.4" y1="11.4" x2="10.6" y2="14.6" />
        <line x1="6.3" y1="12.5" x2="7.7" y2="13.9" />
        <line x1="8.1" y1="14.3" x2="9.5" y2="15.7" />
        <line x1="5.2" y1="13.6" x2="8.4" y2="16.8" />
      </g>
    </svg>
  );
};

interface LanguageFlagSelectorProps {
  variant?: 'login' | 'header';
}

export const LanguageFlagSelector: React.FC<LanguageFlagSelectorProps> = ({ variant = 'header' }) => {
  const { language, setLanguage, t } = useLanguage();

  if (variant === 'login') {
    return (
      <div className="space-y-1.5" role="group" aria-label={t('lang.select')}>
        <div className="grid grid-cols-3 gap-2">
          {APP_LANGUAGES.map((item) => {
            const isActive = language === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => setLanguage(item.code)}
                title={item.countryName[language]}
                className={`flex items-center justify-center gap-2 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 border-blue-600 text-blue-800 ring-2 ring-blue-600/20 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                <CountryFlagIcon code={item.code} className="w-6 h-4" />
                <span className="truncate">{item.nativeLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className="inline-flex items-center bg-slate-100 p-0.5 sm:p-1 rounded-xl border border-slate-200 gap-0.5 shrink-0"
      role="group"
      aria-label={t('lang.select')}
    >
      {APP_LANGUAGES.map((item) => {
        const isActive = language === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLanguage(item.code)}
            title={`${item.nativeLabel} (${item.countryName[language]})`}
            className={`inline-flex items-center gap-1.5 px-1.5 py-1 sm:px-2 rounded-lg text-[11px] font-bold transition cursor-pointer ${
              isActive
                ? 'bg-white text-blue-700 shadow-2xs ring-1 ring-slate-200'
                : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
            }`}
          >
            <CountryFlagIcon code={item.code} className="w-4.5 h-3 sm:w-5 sm:h-3.5" />
            <span className="hidden lg:inline">{item.shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
};

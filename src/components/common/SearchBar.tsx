import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Scheme } from '../../types';
import { useI18n } from '../../i18n/useI18n';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (query: string) => void;
  placeholder?: string;
  suggestions?: Scheme[];
  onSelectSuggestion?: (scheme: Scheme) => void;
  size?: 'hero' | 'standard';
  ariaLabel?: string;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder,
  suggestions = [],
  onSelectSuggestion,
  size = 'standard',
  ariaLabel,
}: SearchBarProps) {
  const { t, categoryLabel } = useI18n();
  const resolvedPlaceholder = placeholder ?? t('searchHero');
  const resolvedAria = ariaLabel ?? t('searchAria');
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const filteredSuggestions =
    value.trim().length >= 2
      ? suggestions
          .filter((s) =>
            `${s.name} ${s.categoryName} ${s.ministry} ${s.stateName ?? ''}`
              .toLowerCase()
              .includes(value.trim().toLowerCase())
          )
          .slice(0, 5)
      : [];

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFocused(false);
    onSubmit(value.trim());
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <form
        onSubmit={handleFormSubmit}
        role="search"
        className={`flex items-center bg-white border border-[#E5E7EF] shadow-sm focus-within:border-[#22256F] focus-within:ring-3 focus-within:ring-[#22256F]/10 transition-all ${
          size === 'hero' ? 'rounded-2xl p-1.5 pl-4' : 'rounded-xl p-1 pl-3.5'
        }`}
      >
        <Search className="w-5 h-5 text-[#68718A] shrink-0 mr-2.5" aria-hidden="true" />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          placeholder={resolvedPlaceholder}
          aria-label={resolvedAria}
          className={`w-full bg-transparent text-[#252A42] placeholder:text-[#68718A] focus:outline-none ${
            size === 'hero' ? 'py-2.5 text-[15px]' : 'py-2 text-sm'
          }`}
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search query"
            className="p-1.5 text-[#68718A] hover:text-[#252A42] rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <button
          type="submit"
          className={`bg-[#22256F] text-white font-semibold hover:bg-[#171B54] shrink-0 whitespace-nowrap ml-1.5 ${
            size === 'hero' ? 'px-6 py-2.5 rounded-xl text-sm' : 'px-4 py-2 rounded-lg text-sm'
          }`}
        >
          {t('searchButton')}
        </button>
      </form>

      {/* Live Search Suggestions */}
      {focused && filteredSuggestions.length > 0 && onSelectSuggestion && (
        <ul
          role="listbox"
          aria-label="Matching scheme suggestions"
          className="absolute left-0 right-0 mt-2 bg-white border border-[#E5E7EF] rounded-xl shadow-lg overflow-hidden z-30 divide-y divide-[#E5E7EF]"
        >
          {filteredSuggestions.map((scheme) => (
            <li key={scheme.id} role="option">
              <button
                type="button"
                onClick={() => {
                  setFocused(false);
                  onSelectSuggestion(scheme);
                }}
                className="w-full text-left px-4 py-3 hover:bg-[#FFFCF7] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#252A42] truncate">{scheme.name}</p>
                  <p className="text-xs text-[#68718A] truncate">
                    {categoryLabel(scheme.categorySlug, scheme.categoryName)} ·{' '}
                    {scheme.schemeType === 'State' ? scheme.stateName : t('central')}
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#22256F] shrink-0">{t('viewDetails')}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

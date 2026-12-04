import React, { useState, useRef, useEffect } from 'react';
import { useI18n } from '../../context/I18nContext';
import { ChevronDown, Check } from 'lucide-react';
import type { Language } from '../../types/i18n';

interface LanguageSwitcherProps {
  compact?: boolean;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ compact = false }) => {
  const { language, setLanguage, availableLanguages, currentLanguageOption } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (code: Language) => {
    setLanguage(code);
    setIsOpen(false);
  };

  return (
    <div className="language-switcher-container" ref={dropdownRef}>
      <button
        type="button"
        className={`language-switcher-btn ${compact ? 'btn-compact' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Select Language"
      >
        <span className="lang-flag" aria-hidden="true">
          {currentLanguageOption.flag}
        </span>
        {!compact && <span className="lang-name">{currentLanguageOption.nativeLabel}</span>}
        <ChevronDown size={14} className={`lang-chevron ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <ul className="language-dropdown-menu" role="listbox">
          {availableLanguages.map((opt) => {
            const isSelected = opt.code === language;
            return (
              <li key={opt.code} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  className={`language-menu-item ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => handleSelect(opt.code)}
                >
                  <span className="lang-flag">{opt.flag}</span>
                  <span className="lang-label">{opt.nativeLabel}</span>
                  {isSelected && <Check size={16} className="lang-check" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

import React from 'react';
import { useI18n } from '../../context/I18nContext';
import { navigateTo } from '../../routes/navigate';
import { ChevronLeft, ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: React.ReactNode;
  isCurrent?: boolean;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items, className = '' }) => {
  const { direction, t } = useI18n();

  const SeparatorIcon = direction === 'rtl' ? ChevronLeft : ChevronRight;

  return (
    <nav aria-label="Breadcrumb" className={`breadcrumb-nav ${className}`}>
      <ol className="breadcrumb-list">
        {/* Home Root */}
        <li className="breadcrumb-item">
          <a
            href="/"
            className="breadcrumb-link"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('/');
            }}
            title={t.nav.home}
          >
            <Home size={14} className="breadcrumb-home-icon" />
            <span>{t.nav.home}</span>
          </a>
        </li>

        {items.map((item, index) => {
          const isLast = index === items.length - 1 || item.isCurrent;

          return (
            <React.Fragment key={`${item.label}-${index}`}>
              <li className="breadcrumb-separator-item" aria-hidden="true">
                <SeparatorIcon size={14} className="breadcrumb-separator" />
              </li>

              <li className={`breadcrumb-item ${isLast ? 'is-current' : ''}`}>
                {isLast || !item.href ? (
                  <span className="breadcrumb-current" aria-current={isLast ? 'page' : undefined}>
                    {item.icon && <span className="breadcrumb-item-icon">{item.icon}</span>}
                    <span>{item.label}</span>
                  </span>
                ) : (
                  <a
                    href={item.href}
                    className="breadcrumb-link"
                    onClick={(e) => {
                      e.preventDefault();
                      navigateTo(item.href!);
                    }}
                  >
                    {item.icon && <span className="breadcrumb-item-icon">{item.icon}</span>}
                    <span>{item.label}</span>
                  </a>
                )}
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
};

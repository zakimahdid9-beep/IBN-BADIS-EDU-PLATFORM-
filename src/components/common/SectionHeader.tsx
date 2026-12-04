import React from 'react';
import { Badge } from './Badge';

interface SectionHeaderProps {
  tag?: string;
  title: string;
  subtitle?: string;
  align?: 'center' | 'start';
  tagVariant?: 'gold' | 'purple';
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  tag,
  title,
  subtitle,
  align = 'center',
  tagVariant = 'purple',
  className = '',
}) => {
  return (
    <div className={`section-header text-${align} ${className}`}>
      {tag && (
        <div className="section-header-tag-wrap">
          <Badge variant={tagVariant}>{tag}</Badge>
        </div>
      )}
      <h2 className="section-header-title">{title}</h2>
      {subtitle && <p className="section-header-subtitle">{subtitle}</p>}
    </div>
  );
};

import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'gold-border' | 'purple-glow' | 'solid';
  interactive?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  interactive = false,
  className = '',
  ...props
}) => {
  const classes = `card card-${variant} ${interactive ? 'card-interactive' : ''} ${className}`;
  return (
    <div className={classes} {...props}>
      {children}
    </div>
  );
};

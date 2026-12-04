import React from 'react';

interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  narrow?: boolean;
}

export const Container: React.FC<ContainerProps> = ({
  children,
  narrow = false,
  className = '',
  ...props
}) => {
  return (
    <div className={`${narrow ? 'container-narrow' : 'container'} ${className}`} {...props}>
      {children}
    </div>
  );
};

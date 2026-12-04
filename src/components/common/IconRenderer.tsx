import React from 'react';
import {
  Award,
  Compass,
  GraduationCap,
  BookOpen,
  TrendingUp,
  Sparkles,
  Atom,
  Binary,
  Calculator,
  ScrollText,
  Languages,
  Microscope,
  Sigma,
  Zap,
  Book,
  Pencil,
  Users,
  BookOpenCheck,
  CheckSquare,
  Trophy,
  Sparkle,
} from 'lucide-react';

const iconMap: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Award,
  Compass,
  GraduationCap,
  BookOpen,
  TrendingUp,
  Sparkles,
  Atom,
  Binary,
  Calculator,
  ScrollText,
  Languages,
  Microscope,
  Sigma,
  Zap,
  Book,
  Pencil,
  Users,
  BookOpenCheck,
  CheckSquare,
  Trophy,
  Sparkle,
};

interface IconRendererProps {
  name: string;
  className?: string;
  size?: number;
}

export const IconRenderer: React.FC<IconRendererProps> = ({ name, className = '', size = 20 }) => {
  const IconComponent = iconMap[name] || Sparkles;
  return <IconComponent className={className} size={size} aria-hidden="true" />;
};

// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — SEED MATERIALS & COVER GENERATOR
// All mock/dummy data removed per instructions: only real teacher-published content is shown
// ==============================================================================

import type { TeacherMaterial } from '../types/material';

// Helper to create an SVG Data URI cover with vibrant gradients and subject title
export const createSubjectCover = (subject: string, title: string, category: 'درس' | 'تمارين'): string => {
  const isExercise = category === 'تمارين';
  const color1 = isExercise ? '#b45309' : '#5b21b6';
  const color2 = isExercise ? '#f59e0b' : '#8b5cf6';
  const badgeBg = isExercise ? 'rgba(245, 158, 11, 0.3)' : 'rgba(124, 58, 237, 0.3)';
  const badgeBorder = isExercise ? '#f59e0b' : '#a78bfa';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${color1}" />
        <stop offset="100%" stop-color="${color2}" />
      </linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#grad)" rx="16" />
    <circle cx="560" cy="80" r="140" fill="white" opacity="0.06" />
    <circle cx="80" cy="300" r="120" fill="black" opacity="0.15" />
    <g transform="translate(40, 40)">
      <rect width="110" height="32" rx="16" fill="${badgeBg}" stroke="${badgeBorder}" stroke-width="1.5" />
      <text x="55" y="21" font-family="sans-serif" font-size="14" font-weight="bold" fill="#ffffff" text-anchor="middle">${category}</text>
      <text x="560" y="24" font-family="sans-serif" font-size="16" font-weight="bold" fill="rgba(255,255,255,0.85)" text-anchor="end">${subject}</text>
    </g>
    <g transform="translate(40, 160)">
      <text x="0" y="30" font-family="sans-serif" font-size="24" font-weight="800" fill="#ffffff">${title.slice(0, 36)}</text>
      <text x="0" y="70" font-family="sans-serif" font-size="15" fill="rgba(255,255,255,0.8)">المنصة التعليمية جيل ابن باديس</text>
    </g>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

// Initial Seed Materials is empty: Only real teacher-published content is shown to students
export const INITIAL_SEED_MATERIALS: TeacherMaterial[] = [];

export interface NavigationLink {
  id: string;
  href: string;
  labelKey: keyof typeof import('../i18n/ar').arTranslations.nav;
}

export const mainNavigationLinks: NavigationLink[] = [
  { id: 'home', href: '#hero', labelKey: 'home' },
  { id: 'subjects', href: '#subjects', labelKey: 'subjects' },
  { id: 'teachers', href: '#teachers', labelKey: 'teachers' },
  { id: 'about', href: '#about', labelKey: 'aboutUs' },
];

export const futureRoutes = {
  login: '/login',
  register: '/register',
  dashboard: '/dashboard',
  branches: '/branches',
  specializations: '/specializations',
  subjects: '/subjects',
  units: '/units',
  lessons: '/lessons',
  exercises: '/exercises',
};

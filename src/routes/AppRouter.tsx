import React, { useState, useEffect } from 'react';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { ProfilePage } from '../pages/ProfilePage';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { TeacherDashboardPage } from '../pages/TeacherDashboardPage';
import { TeacherLoginPage } from '../pages/TeacherLoginPage';
import { SubjectPage } from '../pages/SubjectPage';
import { StagePage } from '../pages/StagePage';
import { StaffPortalPage } from '../pages/staff/StaffPortalPage';

interface AppRouterProps {
  renderLandingPage: () => React.ReactNode;
}

export const AppRouter: React.FC<AppRouterProps> = ({ renderLandingPage }) => {
  const getResolvedPath = () => {
    const hash = window.location.hash;
    if (hash === '#login' || hash === '#/login') return '/login';
    if (hash === '#register' || hash === '#/register') return '/register';
    if (hash === '#profile' || hash === '#/profile') return '/profile';
    if (hash === '#admin' || hash === '#/admin') return '/admin';
    if (hash === '#teacher' || hash === '#/teacher') return '/teacher';
    if (hash === '#teacher-login' || hash === '#/teacher-login') return '/teacher-login';
    if (hash === '#staff' || hash === '#/staff') return '/staff';
    if (hash === '#staff/teacher' || hash === '#/staff/teacher') return '/staff/teacher';
    if (hash === '#staff/admin' || hash === '#/staff/admin') return '/staff/admin';
    if (hash.startsWith('#staff/') || hash.startsWith('#/staff/')) return '/staff';
    if (hash.startsWith('#/stage/')) return hash.slice(1);
    if (hash.startsWith('#stage/')) return '/' + hash.slice(1);
    if (hash === '#stage' || hash === '#/stage' || hash === '#stages' || hash === '#/stages') return '/stage/secondary';
    return window.location.pathname;
  };

  const [currentPath, setCurrentPath] = useState(getResolvedPath);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(getResolvedPath());
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);

    // Global interceptor for links to ensure fluid SPA navigation without dead ends
    const handleDocumentClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (!target) return;
      const href = target.getAttribute('href');
      if (!href) return;

      // Handle hash links when user is on an inner route (e.g. /profile or /subject)
      if (href.startsWith('#')) {
        const sectionId = href.slice(1);
        if (window.location.pathname !== '/') {
          e.preventDefault();
          window.history.pushState({}, '', '/' + href);
          setCurrentPath('/');
          setTimeout(() => {
            const el = document.getElementById(sectionId);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth' });
            } else {
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }, 100);
        } else {
          const el = document.getElementById(sectionId);
          if (el) {
            e.preventDefault();
            window.history.pushState({}, '', href);
            el.scrollIntoView({ behavior: 'smooth' });
          }
        }
        return;
      }

      // Handle root hash links like /#subjects or /#hero
      if (href.startsWith('/#')) {
        const sectionId = href.slice(2);
        e.preventDefault();
        window.history.pushState({}, '', '/' + (sectionId ? '#' + sectionId : ''));
        setCurrentPath('/');
        setTimeout(() => {
          if (sectionId) {
            const el = document.getElementById(sectionId);
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 100);
        return;
      }

      // Intercept click on internal absolute links starting with '/'
      if (href.startsWith('/') && !href.startsWith('//')) {
        e.preventDefault();
        window.history.pushState({}, '', href);
        setCurrentPath(getResolvedPath());
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    document.addEventListener('click', handleDocumentClick);

    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
      document.removeEventListener('click', handleDocumentClick);
    };
  }, []);

  // Handle dynamic /stage/:stage routes
  if (currentPath.startsWith('/stage/')) {
    const stageId = decodeURIComponent(currentPath.slice('/stage/'.length));
    return <StagePage stageId={stageId} />;
  }

  // Handle dynamic /subject/:id routes
  if (currentPath.startsWith('/subject/')) {
    const subjectId = decodeURIComponent(currentPath.slice('/subject/'.length));
    return <SubjectPage subjectId={subjectId} />;
  }

  // Handle specific routes
  switch (currentPath) {
    case '/login':
      return <LoginPage />;
    case '/register':
      return <RegisterPage />;
    case '/profile':
    case '/dashboard':
      return <ProfilePage />;
    case '/staff':
    case '/staff/':
      return <StaffPortalPage key="staff-hub" />;
    case '/staff/teacher':
      return <StaffPortalPage key="staff-teacher" initialEntryMode="teacher" />;
    case '/staff/admin':
      return <StaffPortalPage key="staff-admin" initialEntryMode="admin" />;
    case '/teacher':
    case '/teacher-dashboard':
      return <TeacherDashboardPage />;
    case '/teacher-login':
      return <TeacherLoginPage />;
    case '/admin':
      return <AdminDashboardPage />;
    case '/stage':
    case '/stages':
      return <StagePage stageId="secondary" />;
    case '/subject':
    case '/subjects':
      return <StagePage stageId="secondary" />;
    case '/lessons':
      return <SubjectPage initialTab="lessons" />;
    case '/exercises':
      return <SubjectPage initialTab="exercises" />;
    case '/branches':
    case '/specializations':
    case '/units':
      return <SubjectPage />;
    default:
      return <>{renderLandingPage()}</>;
  }
};

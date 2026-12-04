import React, { useState } from 'react';
import { I18nProvider } from './context/I18nContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { TopBar } from './components/layout/TopBar';
import { Footer } from './components/layout/Footer';
import { HeroSection } from './components/sections/HeroSection';
import { SubjectsSection } from './components/sections/SubjectsSection';
import { AboutSection } from './components/sections/AboutSection';
import { AppRouter } from './routes/AppRouter';
import { AdminCodeModal } from './components/common/AdminCodeModal';

const LandingPageContent: React.FC = () => {
  return (
    <main id="main-content">
      <HeroSection />
      <SubjectsSection />
      <AboutSection />
    </main>
  );
};

const MainApp: React.FC = () => {
  const [isAdminCodeModalOpen, setIsAdminCodeModalOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState(() => {
    const p = window.location.pathname;
    const h = window.location.hash;
    if (h === '#staff' || h === '#/staff' || h.startsWith('#staff/') || h.startsWith('#/staff/')) return '/staff';
    return p;
  });

  React.useEffect(() => {
    const handleLocationChange = () => {
      const p = window.location.pathname;
      const h = window.location.hash;
      if (h === '#staff' || h === '#/staff' || h.startsWith('#staff/') || h.startsWith('#/staff/')) {
        setCurrentPath('/staff');
      } else {
        setCurrentPath(p);
      }
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  React.useEffect(() => {
    const handleOpenAdmin = () => {
      setIsAdminCodeModalOpen(true);
    };
    window.addEventListener('open_admin_code_modal', handleOpenAdmin);
    return () => window.removeEventListener('open_admin_code_modal', handleOpenAdmin);
  }, []);

  React.useEffect(() => {
    const isStaffRoute = currentPath.startsWith('/staff');
    document.documentElement.classList.toggle('staff-mode', isStaffRoute);
    return () => {
      document.documentElement.classList.remove('staff-mode');
    };
  }, [currentPath]);

  // Isolated Private Staff Portal View
  if (currentPath.startsWith('/staff')) {
    return (
      <div className="staff-portal-root">
        <AppRouter renderLandingPage={() => <LandingPageContent />} />
      </div>
    );
  }

  return (
    <div className="app-root">
      {/* Top Announcement Bar with contact, year, location */}
      <TopBar />

      {/* Admin Code Gate Modal (Code: 1602) */}
      <AdminCodeModal
        isOpen={isAdminCodeModalOpen}
        onClose={() => setIsAdminCodeModalOpen(false)}
      />

      {/* App Router handling Landing Page or Protected Inner Routes */}
      <AppRouter renderLandingPage={() => <LandingPageContent />} />

      {/* Platform Footer with Links */}
      <Footer />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>
          <MainApp />
        </AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
};

export default App;


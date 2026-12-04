import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { Home, BookOpen, GraduationCap, PhoneCall, Sparkles, User, type LucideIcon } from 'lucide-react';
import { futureRoutes } from '../../data/navigation';
import { schoolInfo } from '../../data/schoolInfo';

interface MobileNavItem {
  id: string;
  name: string;
  url: string;
  icon: LucideIcon;
  targetSection?: string;
}

export const MobileBottomNav: React.FC = () => {
  const { t } = useI18n();
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('home');

  const navItems = useMemo<MobileNavItem[]>(() => [
    {
      id: 'home',
      name: t.nav.home,
      url: '/#hero',
      icon: Home,
      targetSection: 'hero',
    },
    {
      id: 'subjects',
      name: t.nav.subjects,
      url: '/#subjects',
      icon: BookOpen,
      targetSection: 'subjects',
    },
    {
      id: 'auth',
      name: isAuthenticated ? t.nav.profile : t.nav.register,
      url: isAuthenticated ? '/profile' : futureRoutes.register,
      icon: isAuthenticated ? User : Sparkles,
    },
    {
      id: 'teachers',
      name: t.nav.teachers,
      url: '/#teachers',
      icon: GraduationCap,
      targetSection: 'teachers',
    },
    {
      id: 'contact',
      name: t.nav.contact,
      url: `tel:${schoolInfo.phonePrimaryRaw}`,
      icon: PhoneCall,
    },
  ], [t, isAuthenticated]);

  useEffect(() => {
    const updateActiveTab = () => {
      const pathname = window.location.pathname;
      const hash = window.location.hash.replace('#', '');

      if (pathname === '/profile' || pathname === '/dashboard') {
        setActiveTab('auth');
        return;
      }
      if (pathname === '/register') {
        setActiveTab('auth');
        return;
      }
      if (pathname.startsWith('/subject/') || pathname === '/subjects') {
        setActiveTab('subjects');
        return;
      }

      if (pathname === '/' || pathname === '') {
        if (hash) {
          const matched = navItems.find((i) => i.targetSection === hash);
          if (matched) {
            setActiveTab(matched.id);
            return;
          }
        }

        const sections = ['hero', 'subjects', 'teachers'];
        const scrollPosition = window.scrollY + 200;

        for (const sec of sections) {
          const el = document.getElementById(sec);
          if (el) {
            const top = el.offsetTop;
            const height = el.offsetHeight;
            if (scrollPosition >= top && scrollPosition < top + height) {
              const matched = navItems.find((i) => i.targetSection === sec);
              if (matched) {
                setActiveTab(matched.id);
                return;
              }
            }
          }
        }

        if (window.scrollY < 200) {
          setActiveTab('home');
        }
      }
    };

    updateActiveTab();
    window.addEventListener('scroll', updateActiveTab, { passive: true });
    window.addEventListener('popstate', updateActiveTab);
    window.addEventListener('hashchange', updateActiveTab);

    return () => {
      window.removeEventListener('scroll', updateActiveTab);
      window.removeEventListener('popstate', updateActiveTab);
      window.removeEventListener('hashchange', updateActiveTab);
    };
  }, [navItems]);

  return (
    <nav className="tubelight-mobile-bottom-nav mobile-only" aria-label="Mobile Navigation">
      <div className="tubelight-mobile-pill-track">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <a
              key={item.id}
              href={item.url}
              onClick={() => setActiveTab(item.id)}
              className={`tubelight-mobile-item ${isActive ? 'is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="tubelight-mobile-icon-wrap">
                <Icon size={19} className="tubelight-mobile-icon" />
              </div>
              <span className="tubelight-mobile-label">{item.name}</span>

              {/* Glowing Lamp for Active Mobile Item */}
              {isActive && (
                <motion.div
                  layoutId="tubelight-mobile-lamp"
                  className="tubelight-mobile-lamp-wrapper"
                  initial={false}
                  transition={{
                    type: 'spring',
                    stiffness: 350,
                    damping: 30,
                  }}
                >
                  <div className="tubelight-lamp-bar">
                    <div className="tubelight-lamp-glow-outer" />
                    <div className="tubelight-lamp-glow-core" />
                    <div className="tubelight-lamp-glow-dot" />
                  </div>
                </motion.div>
              )}
            </a>
          );
        })}
      </div>
    </nav>
  );
};

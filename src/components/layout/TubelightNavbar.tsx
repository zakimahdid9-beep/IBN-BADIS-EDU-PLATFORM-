import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { Home, BookOpen, GraduationCap, Info, User, type LucideIcon } from 'lucide-react';

export interface TubelightNavItem {
  id: string;
  name: string;
  url: string;
  icon: LucideIcon;
  targetPath?: string;
  targetSection?: string;
}

interface TubelightNavbarProps {
  className?: string;
  onItemClick?: () => void;
}

export const TubelightNavbar: React.FC<TubelightNavbarProps> = ({ className = '', onItemClick }) => {
  const { t } = useI18n();
  const { isAuthenticated, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('home');

  // Define navigation items with authentic platform routes and Lucide icons (Zero Emojis)
  const navItems = useMemo<TubelightNavItem[]>(() => {
    const items: TubelightNavItem[] = [
      {
        id: 'home',
        name: t.nav.home,
        url: '/#hero',
        icon: Home,
        targetPath: '/',
        targetSection: 'hero',
      },
      {
        id: 'subjects',
        name: t.nav.subjects,
        url: '/#subjects',
        icon: BookOpen,
        targetPath: '/subjects',
        targetSection: 'subjects',
      },
      {
        id: 'teachers',
        name: t.nav.teachers,
        url: '/#teachers',
        icon: GraduationCap,
        targetPath: '/',
        targetSection: 'teachers',
      },
      {
        id: 'about',
        name: t.nav.aboutUs,
        url: '/#about',
        icon: Info,
        targetPath: '/',
        targetSection: 'about',
      },
    ];

    if (isAuthenticated) {
      items.push({
        id: 'profile',
        name: profile?.firstName ? profile.firstName : t.nav.profile,
        url: '/profile',
        icon: User,
        targetPath: '/profile',
      });
    }

    return items;
  }, [t, isAuthenticated, profile]);

  // Detect active route and scroll position accurately
  useEffect(() => {
    const updateActiveItem = () => {
      const pathname = window.location.pathname;
      const hash = window.location.hash.replace('#', '');

      // Check URL route first
      if (pathname === '/profile' || pathname === '/dashboard') {
        setActiveTab('profile');
        return;
      }
      if (pathname.startsWith('/subject/') || pathname === '/subjects') {
        setActiveTab('subjects');
        return;
      }

      // If on home landing page, determine active section via scroll or hash
      if (pathname === '/' || pathname === '') {
        if (hash) {
          const matching = navItems.find((item) => item.targetSection === hash);
          if (matching) {
            setActiveTab(matching.id);
            return;
          }
        }

        const sections = ['hero', 'subjects', 'teachers', 'about'];
        const scrollPosition = window.scrollY + 180;

        for (const sectionId of sections) {
          const el = document.getElementById(sectionId);
          if (el) {
            const top = el.offsetTop;
            const height = el.offsetHeight;
            if (scrollPosition >= top && scrollPosition < top + height) {
              const matched = navItems.find((item) => item.targetSection === sectionId);
              if (matched) {
                setActiveTab(matched.id);
                return;
              }
            }
          }
        }

        // Default to home on root
        if (window.scrollY < 200) {
          setActiveTab('home');
        }
      }
    };

    let ticking = false;
    const throttledUpdate = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          updateActiveItem();
          ticking = false;
        });
        ticking = true;
      }
    };

    updateActiveItem();
    window.addEventListener('scroll', throttledUpdate, { passive: true });
    window.addEventListener('popstate', updateActiveItem);
    window.addEventListener('hashchange', updateActiveItem);

    return () => {
      window.removeEventListener('scroll', throttledUpdate);
      window.removeEventListener('popstate', updateActiveItem);
      window.removeEventListener('hashchange', updateActiveItem);
    };
  }, [navItems]);

  const handleItemClick = (item: TubelightNavItem) => {
    setActiveTab(item.id);
    if (onItemClick) {
      onItemClick();
    }
  };

  return (
    <nav className={`tubelight-navbar-container ${className}`} aria-label={t.nav.home}>
      <div className="tubelight-pill-track">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <a
              key={item.id}
              href={item.url}
              onClick={() => handleItemClick(item)}
              className={`tubelight-nav-item ${isActive ? 'is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={16} className="tubelight-item-icon" />
              <span className="tubelight-item-text">{item.name}</span>

              {/* Glowing Tubelight Lamp Indicator on Active Tab */}
              {isActive && (
                <motion.div
                  layoutId="tubelight-lamp"
                  className="tubelight-lamp-wrapper"
                  initial={false}
                  transition={{
                    type: 'spring',
                    stiffness: 350,
                    damping: 30,
                  }}
                >
                  {/* Glowing neon lamp bar positioned along top edge */}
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

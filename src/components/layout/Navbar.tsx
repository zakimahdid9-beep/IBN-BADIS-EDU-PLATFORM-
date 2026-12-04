import React, { useState, useEffect } from 'react';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { ThemeSwitcher } from '../common/ThemeSwitcher';
import { Button } from '../common/Button';
import { TubelightNavbar } from './TubelightNavbar';
import { futureRoutes } from '../../data/navigation';
import { adminAuth } from '../../services/adminAuth';
import { Menu, X, LogIn, LogOut, User, Sparkles, ShieldCheck, GraduationCap } from 'lucide-react';

interface NavbarProps {
  onOpenMobileMenu: () => void;
  isMobileMenuOpen: boolean;
  onOpenAdminModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenMobileMenu, isMobileMenuOpen, onOpenAdminModal }) => {
  const { t, language } = useI18n();
  const { isAuthenticated, profile, logout } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const next = window.scrollY > 20;
          setIsScrolled((prev) => (prev !== next ? next : prev));
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const schoolTitle =
    language === 'ar'
      ? 'مدرسة جيل ابن باديس'
      : language === 'fr'
      ? 'Génération Ibn Badis'
      : 'Ibn Badis School';

  return (
    <header className={`navbar-header ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="container navbar-inner">
        {/* Brand Logo & Title */}
        <a href="/" className="navbar-brand" aria-label="Ibn Badis Home">
          <div className="navbar-logo-wrap">
            <img
              src="/assets/logo.png"
              alt="شعار مدرسة جيل ابن باديس التعليمية"
              className="navbar-logo-img"
              width="46"
              height="46"
            />
          </div>
          <div className="navbar-brand-text">
            <span className="navbar-brand-name">{schoolTitle}</span>
            <span className="navbar-brand-subtitle">
              {language === 'ar' ? 'التعليمية' : 'Platform'}
            </span>
          </div>
        </a>

        {/* Desktop Tubelight Floating Navigation Links */}
        <div className="desktop-only">
          <TubelightNavbar />
        </div>

        {/* Header Actions: Language, Theme, Login, Register */}
        <div className="navbar-actions">
          {/* Language Selector */}
          <div className="desktop-only">
            <LanguageSwitcher />
          </div>

          {/* Theme Toggle Button */}
          <ThemeSwitcher />

          {/* Teacher Login Entry - دخول الأساتذة */}
          <Button
            href="/teacher-login"
            variant="glass"
            size="sm"
            className="desktop-only"
            leftIcon={<GraduationCap size={15} />}
            style={{
              borderColor: 'var(--border-gold)',
              color: 'var(--color-gold-400)',
              fontWeight: 700,
            }}
          >
            دخول الأساتذة
          </Button>

          {/* Admin Dashboard Entry - Exclusively In the Top Bar (الشريط الفوقاني) */}
          <button
            type="button"
            onClick={() => {
              // Always prompt for admin passcode 1602
              adminAuth.logout();
              if (onOpenAdminModal) {
                onOpenAdminModal();
              } else {
                window.dispatchEvent(new CustomEvent('open_admin_code_modal'));
              }
            }}
            className="navbar-admin-top-btn"
            title={language === 'ar' ? 'لوحة تحكم الإدارة' : 'Admin Dashboard'}
            aria-label={language === 'ar' ? 'لوحة تحكم الإدارة' : 'Admin Dashboard'}
          >
            <ShieldCheck size={16} />
            <span>{language === 'ar' ? 'لوحة الإدارة' : 'Admin'}</span>
          </button>

          {isAuthenticated ? (
            <>
              {/* Teacher Dashboard CTA for teachers */}
              {profile?.role === 'teacher' && (
                <Button
                  href="/teacher"
                  variant="shiny"
                  size="sm"
                  className="navbar-teacher-cta desktop-only"
                  leftIcon={<GraduationCap size={15} />}
                >
                  لوحة الأستاذ
                </Button>
              )}

              {/* Profile CTA Button */}
              <Button
                href={profile?.role === 'teacher' ? '/teacher' : profile?.role === 'admin' ? '/admin' : '/profile'}
                variant="primary-glow"
                size="sm"
                className="navbar-register-cta"
                leftIcon={profile?.role === 'teacher' ? <GraduationCap size={16} /> : <User size={16} />}
              >
                {profile?.firstName ? `${profile.firstName}` : t.nav.profile}
              </Button>

              {/* Logout Icon Button */}
              <button
                type="button"
                onClick={logout}
                className="navbar-action-btn logout-btn desktop-only"
                title={t.nav.logout}
                aria-label={t.nav.logout}
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <>
              {/* Login Icon / Link */}
              <a
                href={futureRoutes.login}
                className="navbar-action-btn login-btn desktop-only"
                title={t.nav.login}
                aria-label={t.nav.login}
              >
                <LogIn size={18} />
              </a>

              {/* Register CTA Button */}
              <Button
                href={futureRoutes.register}
                variant="shiny"
                size="sm"
                className="navbar-register-cta"
                leftIcon={<Sparkles size={16} />}
              >
                {t.nav.register}
              </Button>
            </>
          )}

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            className="mobile-menu-toggle mobile-only"
            onClick={onOpenMobileMenu}
            aria-label={isMobileMenuOpen ? t.common.close : t.common.mobileMenu}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>
    </header>
  );
};

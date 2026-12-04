import React from 'react';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../context/AuthContext';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { ThemeSwitcher } from '../common/ThemeSwitcher';
import { Button } from '../common/Button';
import { mainNavigationLinks, futureRoutes } from '../../data/navigation';
import { schoolInfo } from '../../data/schoolInfo';
import { X, Phone, LogIn, LogOut, User, Sparkles, MapPin, GraduationCap, ShieldCheck } from 'lucide-react';

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({ isOpen, onClose }) => {
  const { t, language } = useI18n();
  const { isAuthenticated, profile, logout } = useAuth();

  if (!isOpen) return null;

  return (
    <div className="mobile-nav-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="mobile-nav-drawer"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="mobile-nav-header">
          <a href="/" className="mobile-nav-brand" onClick={onClose}>
            <img
              src="/assets/logo.png"
              alt="Logo"
              className="mobile-nav-logo"
              width="36"
              height="36"
            />
            <span className="mobile-nav-title">
              {language === 'ar' ? 'جيل ابن باديس' : 'Ibn Badis'}
            </span>
          </a>

          <div className="mobile-nav-header-actions">
            <ThemeSwitcher />
            <button
              type="button"
              className="mobile-nav-close-btn"
              onClick={onClose}
              aria-label={t.common.close}
            >
              <X size={22} />
            </button>
          </div>
        </div>

        {/* Language Selection */}
        <div className="mobile-nav-lang-bar">
          <span className="mobile-nav-lang-label">{t.common.langToggle}:</span>
          <LanguageSwitcher />
        </div>

        {/* Navigation Links */}
        <nav className="mobile-nav-menu" aria-label="Mobile Navigation">
          <ul>
            {mainNavigationLinks.map((link) => {
              const label = t.nav[link.labelKey];
              return (
                <li key={link.id}>
                  <a
                    href={link.href}
                    className="mobile-nav-link"
                    onClick={onClose}
                  >
                    {label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Auth & CTA Actions */}
        <div className="mobile-nav-actions">
          {isAuthenticated ? (
            <>
              {profile?.role === 'teacher' && (
                <Button
                  href="/teacher"
                  variant="shiny"
                  size="md"
                  fullWidth
                  leftIcon={<GraduationCap size={18} />}
                  onClick={onClose}
                  style={{ marginBottom: '0.5rem' }}
                >
                  لوحة تحكم الأستاذ
                </Button>
              )}

              <Button
                href={profile?.role === 'teacher' ? '/teacher' : profile?.role === 'admin' ? '/admin' : '/profile'}
                variant="primary-glow"
                size="md"
                fullWidth
                leftIcon={profile?.role === 'teacher' ? <GraduationCap size={18} /> : <User size={18} />}
                onClick={onClose}
              >
                {profile?.role === 'teacher' ? `حساب الأستاذ (${profile.firstName})` : profile?.firstName ? `${t.nav.profile} (${profile.firstName})` : t.nav.profile}
              </Button>

              <Button
                type="button"
                variant="secondary-outline"
                size="md"
                fullWidth
                leftIcon={<LogOut size={18} />}
                onClick={() => {
                  logout();
                  onClose();
                }}
              >
                {t.nav.logout}
              </Button>
            </>
          ) : (
            <>
              <Button
                href={futureRoutes.register}
                variant="primary-glow"
                size="md"
                fullWidth
                leftIcon={<Sparkles size={18} />}
                onClick={onClose}
              >
                {t.nav.register}
              </Button>

              <Button
                href={futureRoutes.login}
                variant="secondary-outline"
                size="md"
                fullWidth
                leftIcon={<LogIn size={18} />}
                onClick={onClose}
              >
                {t.nav.login}
              </Button>

              <Button
                href="/teacher-login"
                variant="glass"
                size="md"
                fullWidth
                leftIcon={<GraduationCap size={18} />}
                onClick={onClose}
                style={{
                  borderColor: 'var(--border-gold)',
                  color: 'var(--color-gold-400)',
                  fontWeight: 700,
                  marginTop: '0.5rem',
                }}
              >
                دخول الأساتذة
              </Button>

              <Button
                type="button"
                variant="glass"
                size="md"
                fullWidth
                leftIcon={<ShieldCheck size={18} />}
                onClick={() => {
                  onClose();
                  window.dispatchEvent(new CustomEvent('open_admin_code_modal'));
                }}
                style={{
                  borderColor: 'var(--border-gold)',
                  color: 'var(--color-gold-400)',
                  fontWeight: 700,
                  marginTop: '0.5rem',
                  background: 'rgba(245, 158, 11, 0.1)',
                }}
              >
                لوحة تحكم الإدارة (1602)
              </Button>
            </>
          )}

          {/* Quick Call */}
          <a
            href={`tel:${schoolInfo.phonePrimaryRaw}`}
            className="mobile-nav-call-btn"
          >
            <Phone size={16} />
            <span dir="ltr" className="phone-digits-pure">{schoolInfo.phonePrimary}</span>
          </a>

          {/* School Location */}
          <div className="mobile-nav-location">
            <MapPin size={14} />
            <span>{schoolInfo.locationAr}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

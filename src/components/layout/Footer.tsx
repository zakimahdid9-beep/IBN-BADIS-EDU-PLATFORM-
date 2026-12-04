import React from 'react';
import { useI18n } from '../../context/I18nContext';
import { schoolInfo } from '../../data/schoolInfo';
import { Phone, MapPin, Lock, ExternalLink } from 'lucide-react';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { ThemeSwitcher } from '../common/ThemeSwitcher';
import { adminAuth } from '../../services/adminAuth';
import { navigateTo } from '../../routes/navigate';

// Crisp, lightweight Algerian National Flag SVG (Hoisted Green, White, Red Crescent & Star)
const AlgerianFlag: React.FC<{ width?: number; height?: number }> = ({ width = 19, height = 13 }) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 900 600"
    xmlns="http://www.w3.org/2000/svg"
    style={{
      borderRadius: '3px',
      display: 'inline-block',
      verticalAlign: 'middle',
      boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
      overflow: 'hidden',
    }}
  >
    <defs>
      <mask id="dz-footer-crescent-mask">
        <rect width="900" height="600" fill="white" />
        <circle cx="480" cy="300" r="120" fill="black" />
      </mask>
    </defs>
    {/* Left green half */}
    <rect width="450" height="600" fill="#006233" />
    {/* Right white half */}
    <rect x="450" width="450" height="600" fill="#ffffff" />
    {/* Red crescent with inner cutout revealing background */}
    <circle cx="450" cy="300" r="150" fill="#d21034" mask="url(#dz-footer-crescent-mask)" />
    {/* Red 5-pointed star inside crescent */}
    <polygon
      points="500,240 514,281 557,281 523,307 535,349 500,324 465,349 477,307 443,281 486,281"
      fill="#d21034"
    />
  </svg>
);

export const Footer: React.FC = () => {
  const { t, language } = useI18n();

  const handleAdminFlagClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (adminAuth.isVerified()) {
      navigateTo('/admin');
    } else {
      window.dispatchEvent(new CustomEvent('open_admin_code_modal'));
    }
  };

  const schoolTitle =
    language === 'ar'
      ? schoolInfo.nameAr
      : language === 'fr'
      ? schoolInfo.nameFr
      : schoolInfo.nameEn;

  const locationText =
    language === 'ar'
      ? schoolInfo.locationAr
      : language === 'fr'
      ? schoolInfo.locationFr
      : schoolInfo.locationEn;

  return (
    <footer className="site-footer" id="contact">
      <div className="container footer-container">
        <div className="footer-grid">
          {/* Col 1: Brand & Identity */}
          <div className="footer-col footer-col-brand">
            <div className="footer-brand">
              <img
                src="/assets/logo.png"
                alt="Logo Ibn Badis"
                className="footer-logo-img"
                width="56"
                height="56"
              />
              <div>
                <h3 className="footer-brand-title">{schoolTitle}</h3>
                <span className="footer-brand-motto">
                  {t.hero.tagline}
                </span>
              </div>
            </div>

            <p className="footer-description">{t.footer.description}</p>

            <div className="footer-preferences">
              <LanguageSwitcher />
              <ThemeSwitcher />
            </div>
          </div>

          {/* Col 2: Contact & Social */}
          <div className="footer-col footer-col-contact">
            <h4 className="footer-col-title">{t.footer.contactTitle}</h4>

            <div className="footer-contact-list">
              {/* Location Card */}
              <a
                href={schoolInfo.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-contact-entry"
                title={language === 'ar' ? 'عرض على خرائط Google' : 'View on Google Maps'}
              >
                <div className="footer-contact-icon-box">
                  <MapPin size={16} />
                </div>
                <div className="footer-contact-content">
                  <span className="footer-contact-label">
                    {language === 'ar' ? 'مقر المؤسسة' : language === 'fr' ? 'Adresse' : 'Address'}
                  </span>
                  <span className="footer-contact-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    {locationText}
                    <ExternalLink size={12} style={{ opacity: 0.6 }} />
                  </span>
                </div>
              </a>

              {/* Main Admin Phone */}
              <a
                href={`tel:${schoolInfo.phoneAdministrationRaw}`}
                className="footer-contact-entry"
                title={language === 'ar' ? 'اتصال بإدارة المنصة' : 'Call Administration'}
              >
                <div className="footer-contact-icon-box">
                  <Phone size={16} />
                </div>
                <div className="footer-contact-content">
                  <span className="footer-contact-label">
                    {language === 'ar' ? 'هاتف الإدارة والتسجيل' : language === 'fr' ? 'Administration & Inscriptions' : 'Administration & Enrollment'}
                  </span>
                  <span dir="ltr" className="footer-contact-value phone-digits-pure" style={{ fontWeight: 700 }}>
                    {schoolInfo.phoneAdministration}
                  </span>
                </div>
              </a>

              {/* Secondary Guidance Phone */}
              <a
                href={`tel:${schoolInfo.phoneSecondaryRaw}`}
                className="footer-contact-entry"
                title={language === 'ar' ? 'اتصال بالتوجيه والمتابعة' : 'Call Academic Support'}
              >
                <div className="footer-contact-icon-box">
                  <Phone size={16} />
                </div>
                <div className="footer-contact-content">
                  <span className="footer-contact-label">
                    {language === 'ar' ? 'التوجيه والمتابعة البيداغوجية' : language === 'fr' ? 'Orientation & Suivi' : 'Pedagogical Guidance'}
                  </span>
                  <span dir="ltr" className="footer-contact-value phone-digits-pure">
                    {schoolInfo.phoneSecondary}
                  </span>
                </div>
              </a>
            </div>

            {/* Social Media Links */}
            <div className="footer-social-row">
              <a
                href={schoolInfo.social.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-btn"
                title="Facebook"
                aria-label="Facebook page"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>

              <a
                href={schoolInfo.social.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-btn"
                title="Instagram"
                aria-label="Instagram account"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>

              <a
                href={`https://wa.me/${schoolInfo.whatsappRaw}?text=${encodeURIComponent(
                  'السلام عليكم، أود الاستفسار عن المنصة التعليمية جيل ابن باديس'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-social-btn"
                title="WhatsApp"
                aria-label="WhatsApp account"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Footer Bottom Bar */}
        <div className="footer-bottom-bar">
          <p className="footer-copyright">
            &copy; {new Date().getFullYear()} {schoolInfo.nameAr}. {t.footer.allRightsReserved}.
            <a
              href="/staff"
              style={{
                opacity: 0.5,
                textDecoration: 'none',
                marginInlineStart: '0.85rem',
                fontSize: '0.8rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                color: 'inherit',
              }}
              title="بوابة الطاقم التربوي والإداري"
              aria-label="بوابة الطاقم التربوي والإداري"
            >
              <Lock size={12} style={{ display: 'inline-block', verticalAlign: 'middle' }} />
              <span>بوابة الطاقم</span>
            </a>
          </p>
          <div className="footer-identity-badge">
            <span>{t.footer.algerianIdentity}</span>
            <button
              type="button"
              onClick={handleAdminFlagClick}
              className="footer-flag-admin-btn"
              title="الجمهورية الجزائرية الديمقراطية الشعبية"
              aria-label="لوحة تحكم الإدارة"
            >
              <AlgerianFlag width={19} height={13} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

import React from 'react';
import { useI18n } from '../../context/I18nContext';
import { schoolInfo } from '../../data/schoolInfo';
import { Phone, MapPin, GraduationCap } from 'lucide-react';

export const TopBar: React.FC = () => {
  const { t, language } = useI18n();

  const locationText =
    language === 'ar'
      ? schoolInfo.locationAr
      : language === 'fr'
      ? schoolInfo.locationFr
      : schoolInfo.locationEn;

  return (
    <div className="topbar">
      <div className="container topbar-inner">
        {/* Academic Year Badge */}
        <div className="topbar-badge">
          <GraduationCap size={14} className="topbar-badge-icon" />
          <span className="topbar-badge-text">
            {t.topBar.academicYear}
          </span>
        </div>

        {/* Location & Quick Contact */}
        <div className="topbar-contacts">
          <a
            href={schoolInfo.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="topbar-item topbar-location"
            title="موقع المدرسة على خرائط Google"
          >
            <MapPin size={14} className="topbar-icon" />
            <span>{locationText}</span>
          </a>

          <a href={`tel:${schoolInfo.phoneAdministrationRaw}`} className="topbar-item topbar-phone" title="إدارة المدرسة">
            <Phone size={14} className="topbar-icon" />
            <span dir="ltr" className="phone-digits-pure">{schoolInfo.phoneAdministration}</span>
          </a>

          <a
            href={schoolInfo.social.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="topbar-item topbar-social"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
            <span>{t.topBar.facebook}</span>
          </a>
        </div>
      </div>
    </div>
  );
};

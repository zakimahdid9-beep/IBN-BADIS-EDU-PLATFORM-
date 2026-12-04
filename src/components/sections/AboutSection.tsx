import React from 'react';
import { useI18n } from '../../context/I18nContext';
import { SectionHeader } from '../common/SectionHeader';
import { schoolInfo } from '../../data/schoolInfo';
import { MapPin, Phone, ShieldCheck, Target, GraduationCap } from 'lucide-react';

export const AboutSection: React.FC = () => {
  const { t, language } = useI18n();

  const locationText =
    language === 'ar'
      ? schoolInfo.locationAr
      : language === 'fr'
      ? schoolInfo.locationFr
      : schoolInfo.locationEn;

  return (
    <section className="section about-section" id="about">
      <div className="container">
        <div className="about-grid">
          {/* Text Content Side */}
          <div className="about-content">
            <SectionHeader
              tag={t.about.tag}
              title={t.about.title}
              subtitle={t.about.subtitle}
              align="start"
              tagVariant="gold"
            />

            <div className="about-paragraphs">
              <p className="about-p">{t.about.p1}</p>
              <p className="about-p">{t.about.p2}</p>
              <p className="about-p">{t.about.p3}</p>
            </div>

            {/* Core Values Cards */}
            <div className="about-values-grid">
              <div className="value-item glass-card">
                <div className="value-icon icon-gold">
                  <ShieldCheck size={20} />
                </div>
                <div className="value-body">
                  <h4 className="value-title">
                    {language === 'ar' ? 'الأصالة والريادة' : 'Authenticité & Rigueur'}
                  </h4>
                  <p className="value-desc">
                    {language === 'ar'
                      ? 'مستلهمون من فكر ابن باديس في غرس حب العلم والاجتهاد.'
                      : 'Inspirés par la quête du savoir et le sens du travail assidu.'}
                  </p>
                </div>
              </div>

              <div className="value-item glass-card">
                <div className="value-icon icon-purple">
                  <Target size={20} />
                </div>
                <div className="value-body">
                  <h4 className="value-title">
                    {language === 'ar' ? 'التفوق والامتياز' : 'Excellence & Distinction'}
                  </h4>
                  <p className="value-desc">
                    {language === 'ar'
                      ? 'هدفنا ليس فقط النجاح، بل بلوغ أعلى المراتب في البكالوريا و BEM.'
                      : 'Viser les mentions maximales aux examens officiels.'}
                  </p>
                </div>
              </div>
            </div>

            {/* School Address Box with Google Maps Link */}
            <div className="about-location-box glass-card-gold">
              <div className="location-box-icon">
                <MapPin size={24} className="pin-icon" />
              </div>
              <div className="location-box-info">
                <span className="location-box-title">{t.about.addressTitle}</span>
                <a
                  href={schoolInfo.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="location-box-val location-maps-link"
                  title="عرض على خرائط Google"
                >
                  <span>{locationText}</span>
                  <span className="maps-tag">
                    <MapPin size={12} />
                    <span>خرائط Google</span>
                  </span>
                </a>
                <div className="location-box-contact">
                  <Phone size={14} />
                  <span>هاتف الإدارة: </span>
                  <a href={`tel:${schoolInfo.phoneAdministrationRaw}`} dir="ltr" className="phone-link-gold phone-digits-pure">
                    {schoolInfo.phoneAdministration}
                  </a>
                  <span className="phone-sep">|</span>
                  <span dir="ltr" className="phone-digits-pure">{schoolInfo.phoneSecondary}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Visual Side: Architectural School Crest & Heritage Card */}
          <div className="about-visual">
            <div className="about-card-showcase glass-card">
              <div className="showcase-crest-wrap">
                <img
                  src="/assets/logo.png"
                  alt="شعار جيل ابن باديس"
                  className="showcase-crest"
                  width="130"
                  height="130"
                />
              </div>

              <div className="showcase-badge-pill">
                <GraduationCap size={16} />
                <span>{schoolInfo.nameAr}</span>
              </div>

              <p className="showcase-quote">
                {language === 'ar'
                  ? '« خُذْ لِلْحَيَاةِ سِلَاحَهَا وَخُضِ الخُطُوبَ وَلَا تَهَبْ »'
                  : "« L'Éducation est le bouclier suprême de l'esprit »"}
              </p>
              <span className="showcase-quote-author">
                — {schoolInfo.founderInspiration}
              </span>

              <div className="showcase-stats-row">
                <div className="showcase-stat-col">
                  <span className="stat-num text-gradient-gold">99.2%</span>
                  <span className="stat-lbl">{language === 'ar' ? 'نسبة النجاح' : 'Réussite'}</span>
                </div>
                <div className="stat-col-divider" />
                <div className="showcase-stat-col">
                  <span className="stat-num text-gradient-purple">{schoolInfo.stats.expertTeachers}</span>
                  <span className="stat-lbl">{language === 'ar' ? 'أساتذة نخبويين' : language === 'fr' ? "Enseignants d'Élite" : 'Elite Teachers'}</span>
                </div>
                <div className="stat-col-divider" />
                <div className="showcase-stat-col">
                  <span className="stat-num">BEM + BAC</span>
                  <span className="stat-lbl">{language === 'ar' ? 'تركيز نوعي' : 'Focus'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

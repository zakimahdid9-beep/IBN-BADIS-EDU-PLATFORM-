import React, { useState, useEffect } from 'react';
import { useI18n } from '../../context/I18nContext';
import { schoolInfo } from '../../data/schoolInfo';
import { Phone, Sparkles } from 'lucide-react';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

// Official BAC 2027 approximate target date: First Sunday of June (June 6, 2027 at 08:30 AM)
const BAC_TARGET_TIMESTAMP = new Date('2027-06-06T08:30:00+01:00').getTime();

const calculateBacTimeLeft = (): TimeLeft => {
  const now = Date.now();
  const diff = BAC_TARGET_TIMESTAMP - now;
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 };
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
};

export const HeroSection: React.FC = () => {
  const { t, language } = useI18n();
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(calculateBacTimeLeft);

  // 3D Interactive Tilt & Ambient Hologram Physics
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [sheenPos, setSheenPos] = useState({ x: 50, y: 50 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateBacTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Smooth subtle tilt (-12deg to +12deg)
    const rotX = -((y - centerY) / centerY) * 12;
    const rotY = ((x - centerX) / centerX) * 12;

    setRotateX(rotX);
    setRotateY(rotY);
    setSheenPos({
      x: Math.round((x / rect.width) * 100),
      y: Math.round((y / rect.height) * 100),
    });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setRotateX(0);
    setRotateY(0);
    setSheenPos({ x: 50, y: 50 });
  };

  return (
    <section className="hero-section" id="hero">
      {/* Background ambient lighting */}
      <div className="bg-glow-orb bg-glow-purple hero-glow-1" />
      <div className="bg-glow-orb bg-glow-gold hero-glow-2" />

      <div className="container hero-container">
        <div className="hero-grid">
          {/* Hero Text Content (Right side in Arabic) - Kept exactly as original */}
          <div className="hero-content">
            {/* Season Badge */}
            <div className="hero-badge-wrap">
              <span className="hero-badge">
                <Sparkles size={16} className="badge-sparkle" />
                <span>{t.hero.badge}</span>
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="hero-headline">
              <span className="hero-title-prefix">{t.hero.titleLine1}</span>{' '}
              <span className="hero-title-main text-gradient-gold">
                {t.hero.titleLine2}
              </span>
            </h1>

            {/* Tagline */}
            <p className="hero-tagline">{t.hero.tagline}</p>

            {/* Pedagogical Description */}
            <p className="hero-description">{t.hero.description}</p>

            {/* Quick Call Strip (Administration Info) */}
            <div className="hero-quick-call">
              <a
                href={`tel:${schoolInfo.phoneAdministrationRaw}`}
                className="quick-call-link"
              >
                <span className="quick-call-icon-wrap">
                  <Phone size={16} className="quick-call-icon" />
                </span>
                <span className="quick-call-label">
                  <span>{language === 'ar' ? 'إدارة المنصة:' : language === 'fr' ? 'Administration :' : 'Administration:'}</span>{' '}
                  <span dir="ltr" className="phone-digits-pure">
                    {schoolInfo.phoneAdministration}
                  </span>
                </span>
              </a>
            </div>
          </div>

          {/* Hero Visual Card (Left side): Luxurious 3D Baccalaureate 2027 Countdown Frame */}
          <div className="hero-visual" style={{ perspective: '1200px' }}>
            <div
              className={`hero-countdown-card ${isHovered ? 'is-interacting' : 'is-floating'}`}
              onMouseMove={handleMouseMove}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
              style={{
                transform: isHovered
                  ? `perspective(1200px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.025, 1.025, 1.025)`
                  : undefined,
                transition: isHovered
                  ? 'transform 0.08s ease-out, box-shadow 0.2s ease, border-color 0.2s ease'
                  : 'transform 0.8s ease-in-out, box-shadow 0.8s ease-in-out',
              }}
            >
              {/* Dynamic 3D Specular Light Sheen Reflection */}
              <div
                className="bac-3d-sheen-overlay"
                style={{
                  background: isHovered
                    ? `radial-gradient(circle at ${sheenPos.x}% ${sheenPos.y}%, rgba(245, 158, 11, 0.22) 0%, rgba(245, 158, 11, 0.04) 45%, transparent 70%)`
                    : 'radial-gradient(circle at 50% 30%, rgba(245, 158, 11, 0.12) 0%, transparent 60%)',
                }}
              />

              {/* Card Header: Clean Title */}
              <div className="countdown-card-header">
                <h2 className="countdown-main-title text-gradient-gold">
                  {language === 'ar' ? 'العد التنازلي لبكالوريا 2027' : 'BAC 2027 Countdown'}
                </h2>
              </div>

              {/* 4-Digits Grid (Days, Hours, Minutes, Seconds) */}
              <div className="countdown-digits-grid">
                {/* Days */}
                <div className="countdown-digit-box box-days">
                  <span className="countdown-digit-num">{timeLeft.days}</span>
                  <span className="countdown-digit-label">
                    {language === 'ar' ? 'يوم' : 'Jours'}
                  </span>
                </div>

                {/* Hours */}
                <div className="countdown-digit-box">
                  <span className="countdown-digit-num">
                    {String(timeLeft.hours).padStart(2, '0')}
                  </span>
                  <span className="countdown-digit-label">
                    {language === 'ar' ? 'ساعة' : 'Heures'}
                  </span>
                </div>

                {/* Minutes */}
                <div className="countdown-digit-box">
                  <span className="countdown-digit-num">
                    {String(timeLeft.minutes).padStart(2, '0')}
                  </span>
                  <span className="countdown-digit-label">
                    {language === 'ar' ? 'دقيقة' : 'Minutes'}
                  </span>
                </div>

                {/* Seconds */}
                <div className="countdown-digit-box box-seconds">
                  <span className="countdown-digit-num">
                    {String(timeLeft.seconds).padStart(2, '0')}
                  </span>
                  <span className="countdown-digit-label">
                    {language === 'ar' ? 'ثانية' : 'Secondes'}
                  </span>
                </div>
              </div>

              {/* Motivational Banner (kept text as requested) */}
              <div className="countdown-target-card">
                <Sparkles size={18} style={{ color: 'var(--color-gold-400)', flexShrink: 0 }} />
                <p className="target-desc" style={{ margin: 0, fontSize: '0.85rem', lineHeight: 1.5, color: 'var(--text-secondary)' }}>
                  {language === 'ar'
                    ? 'كل حصة دراسية وتمرين يقرّبك خطوة نحو التخصص الجامعي الذي تحلم به'
                    : 'Every study session brings you closer to your dream university program'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;

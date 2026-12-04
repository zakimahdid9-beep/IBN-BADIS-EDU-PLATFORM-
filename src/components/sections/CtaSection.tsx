import React from 'react';
import { useI18n } from '../../context/I18nContext';
import { Button } from '../common/Button';
import { schoolInfo } from '../../data/schoolInfo';
import { futureRoutes } from '../../data/navigation';
import { Sparkles, Phone, MessageCircle } from 'lucide-react';

export const CtaSection: React.FC = () => {
  const { t } = useI18n();

  return (
    <section className="section cta-section" id="cta">
      <div className="container">
        <div className="cta-box glass-card-gold">
          {/* Ambient lighting inside CTA box */}
          <div className="cta-glow-bg" />

          <div className="cta-badge-wrap">
            <span className="badge-gold">
              <Sparkles size={16} />
              <span>{t.cta.tag}</span>
            </span>
          </div>

          <h2 className="cta-title">{t.cta.title}</h2>
          <p className="cta-description">{t.cta.description}</p>

          <div className="cta-actions">
            <Button
              href={futureRoutes.register}
              variant="shiny"
              size="lg"
              leftIcon={<Sparkles size={20} />}
              className="cta-primary-btn"
            >
              {t.cta.primaryBtn}
            </Button>

            <Button
              href={`tel:${schoolInfo.phonePrimaryRaw}`}
              variant="secondary-outline"
              size="lg"
              leftIcon={<Phone size={18} />}
              className="cta-call-btn"
            >
              <span dir="ltr" className="phone-digits-pure">{schoolInfo.phonePrimary}</span>
            </Button>

            <Button
              href={`https://wa.me/${schoolInfo.whatsappRaw}?text=${encodeURIComponent('السلام عليكم، أود التسجيل في مدرسة جيل ابن باديس')}`}
              variant="glass"
              size="lg"
              leftIcon={<MessageCircle size={18} />}
              className="cta-wa-btn"
            >
              WhatsApp
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

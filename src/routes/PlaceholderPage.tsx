import React from 'react';
import { useI18n } from '../context/I18nContext';
import { Button } from '../components/common/Button';
import { ArrowLeft, ArrowRight, Construction, Sparkles, ShieldCheck } from 'lucide-react';
import { schoolInfo } from '../data/schoolInfo';

interface PlaceholderPageProps {
  routeName: string;
  routePath: string;
}

export const PlaceholderPage: React.FC<PlaceholderPageProps> = ({ routeName, routePath }) => {
  const { t, direction, language } = useI18n();

  const ArrowIcon = direction === 'rtl' ? ArrowRight : ArrowLeft;

  const schoolTitle =
    language === 'ar'
      ? schoolInfo.nameAr
      : language === 'fr'
      ? schoolInfo.nameFr
      : schoolInfo.nameEn;

  return (
    <div className="placeholder-page">
      <div className="container placeholder-container">
        <div className="placeholder-card glass-card">
          <div className="placeholder-icon-wrap">
            <Construction size={48} className="placeholder-icon" />
          </div>

          <div className="placeholder-badge">
            <Sparkles size={14} />
            <span>Phase 1 Boundary — {routePath}</span>
          </div>

          <h1 className="placeholder-title">{routeName}</h1>

          <p className="placeholder-desc">
            {language === 'ar'
              ? `هذه الصفحة (${routeName}) هي جزء من المراحل التطويرية القادمة لمنصة ${schoolTitle}. تم تجهيز البنية التحتية المعمارية والموجهات الخاصة بها في المرحلة الأولى.`
              : `Cette page (${routeName}) fait partie des prochaines phases de développement de la plateforme ${schoolTitle}. La structure architecturale est prête pour l'intégration.`}
          </p>

          <div className="placeholder-info-box">
            <ShieldCheck size={18} className="info-box-icon" />
            <span>
              {language === 'ar'
                ? 'النظام ينتظر البرومت الخاص بالمرحلة القادمة لتفعيل هذه الوحدة بكامل خصائصها.'
                : 'Le système attend les instructions de la prochaine phase pour déployer ce module.'}
            </span>
          </div>

          <div className="placeholder-actions">
            <Button
              href="/"
              variant="primary-glow"
              size="md"
              leftIcon={<ArrowIcon size={18} />}
              onClick={(e) => {
                e.preventDefault();
                window.history.pushState({}, '', '/');
                window.dispatchEvent(new PopStateEvent('popstate'));
              }}
            >
              {t.common.backToHome}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

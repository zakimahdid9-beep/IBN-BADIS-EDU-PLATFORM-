import React, { useState } from 'react';
import { useI18n } from '../../context/I18nContext';
import { SectionHeader } from '../common/SectionHeader';
import { branchTeachersDistribution, eliteTeachers } from '../../data/teachers';
import { Sparkles, GraduationCap, CheckCircle2 } from 'lucide-react';

export const TeachersSection: React.FC = () => {
  const { t, language } = useI18n();
  const [activeBranchId, setActiveBranchId] = useState<string>('sciences-naturelles');

  const currentBranch =
    branchTeachersDistribution.find((b) => b.id === activeBranchId) ||
    branchTeachersDistribution[0];

  return (
    <section className="section teachers-section" id="teachers">
      <div className="container">
        <SectionHeader
          tag={t.teachers.tag}
          title={t.teachers.title}
          subtitle={t.teachers.subtitle}
          tagVariant="gold"
        />

        {/* Branch Filter Tabs — Aligned with Platform Design System */}
        <div className="cycle-filters-container" role="tablist" aria-label="الشعب الدراسية والأساتذة">
          {branchTeachersDistribution.map((branch) => (
            <button
              key={branch.id}
              type="button"
              role="tab"
              aria-selected={activeBranchId === branch.id}
              className={`cycle-chip-btn ${activeBranchId === branch.id ? 'is-active' : ''}`}
              onClick={() => setActiveBranchId(branch.id)}
            >
              {branch.branchName}
            </button>
          ))}
        </div>

        {/* Teachers Grid for Selected Branch */}
        <div className="teachers-grid">
          {currentBranch.items.map((item, idx) => {
            const matchedElite = eliteTeachers.find((tch) => tch.nameAr === item.teacher);
            const title =
              language === 'ar'
                ? matchedElite?.titleAr || `أستاذ مادة ${item.subject}`
                : matchedElite?.titleFr || `Professeur de ${item.subject}`;
            const bio =
              language === 'ar'
                ? matchedElite?.bioAr || `تأطير بيداغوجي متميز ومنهجي في ${item.subject} للتحضير لشهادة البكالوريا.`
                : matchedElite?.bioFr || `Encadrement pédagogique d'excellence en ${item.subject} pour le BAC.`;

            return (
              <div key={`${currentBranch.id}-${item.subject}-${idx}`} className="teacher-card glass-card">
                {/* Teacher Header */}
                <div className="teacher-card-top">
                  <div className="teacher-info" style={{ width: '100%' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        marginBottom: '0.35rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div className="teacher-subject-tag">{item.subject}</div>
                      <span
                        className="badge-gold"
                        style={{
                          fontSize: '0.7rem',
                          padding: '0.15rem 0.5rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                        }}
                      >
                        <Sparkles size={11} />
                        <span>{language === 'ar' ? 'مؤطر معتمد' : 'Encadreur Certifié'}</span>
                      </span>
                    </div>
                    <h3 className="teacher-name">{item.teacher}</h3>
                    <div className="teacher-title">{title}</div>
                  </div>
                </div>

                {/* Teacher Bio & Pedagogical Expertise */}
                <p className="teacher-bio">{bio}</p>

                {/* Teacher Credentials Footer */}
                <div className="teacher-card-footer">
                  <div className="teacher-credential-pill">
                    <GraduationCap size={14} className="credential-icon" />
                    <span>BAC</span>
                  </div>
                  <div className="teacher-verified-status">
                    <CheckCircle2 size={14} className="status-icon" />
                    <span>{language === 'ar' ? 'طاقم معتمد' : 'Corps Certifié'}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

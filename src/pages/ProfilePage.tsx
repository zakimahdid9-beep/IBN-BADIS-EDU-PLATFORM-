import React, { useEffect, useState } from 'react';
import { useI18n } from '../context/I18nContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { IconRenderer } from '../components/common/IconRenderer';
import { curriculumService } from '../services/curriculumService';
import { initialCurriculumSeed, normalizeBranchName } from '../services/localDb';
import { navigateTo } from '../routes/navigate';
import type { BranchSubjectMapping } from '../types/curriculum';
import { announcementService, type PlatformAnnouncement } from '../services/announcementService';
import { liveStreamService, type LiveStream } from '../services/liveStreamService';
import {
  User,
  Mail,
  Phone,
  GraduationCap,
  Calendar,
  CheckCircle2,
  LogOut,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Clock,
  Layers,
  Award,
  ChevronDown,
  ChevronUp,
  Megaphone,
  Radio,
  FileText,
  ExternalLink,
  Download,
} from 'lucide-react';

const getSubjectOptions = (subjectNameAr: string, branchName: string): string[] => {
  const sub = subjectNameAr.trim();
  const branch = branchName.trim();

  // اللغة العربية: "شعر" و"نثر"
  if (sub.includes('العربية')) {
    return ['شعر', 'نثر'];
  }

  // اللغة الإنجليزية: "Unit 1 — Ethics in Business"، "Unit 2 — Safety First"، "Unit 3 — Astronomy"
  if (sub.includes('الإنجليزية') || sub.includes('الانجليزية')) {
    return [
      'Unit 1 — Ethics in Business',
      'Unit 2 — Safety First',
      'Unit 3 — Astronomy',
    ];
  }

  // اللغة الفرنسية: "Unité 1 — Texte historique"، "Unité 2 — Texte argumentatif"، "Unité 3 — Appel"
  if (sub.includes('الفرنسية')) {
    return [
      'Unité 1 — Texte historique',
      'Unité 2 — Texte argumentatif',
      'Unité 3 — Appel',
    ];
  }

  // تسيير واقتصاد:
  if (sub.includes('تسيير واقتصاد') || sub.includes('التسيير')) {
    return [
      'المحاسبة العامة والميزانية',
      'تحليل الاستغلال والتدفقات',
      'إدارة الموارد والتسيير المالي',
    ];
  }

  // الاقتصاد والقانون والمحاسبة:
  if (sub.includes('القانون') || sub.includes('الاقتصاد')) {
    return [
      'الاقتصاد والسياسات المالية',
      'القانون التجاري والمدني وقانون العمل',
      'المحاسبة التحليلية وإعداد الحسابات',
    ];
  }

  // الفلسفة:
  if (sub.includes('الفلسفة')) {
    return [
      'المقالة الفلسفية (المقارنة والجدل)',
      'الاستقصاء بالوضع والدفاع عن الأطروحة',
      'تحليل النصوص الفلسفية ونقد المواقف',
    ];
  }

  // العلوم الطبيعية:
  if (sub.includes('الطبيعية') || sub.includes('العلوم الطبيعية')) {
    return [
      'آليات تركيب البروتين والنشاط الإنزيمي',
      'المناعة (الذات واللاذات والتنسيق المناعي)',
      'الاتصال العصبي والظواهر الكهربائية',
    ];
  }

  // الرياضيات:
  if (sub.includes('الرياضيات')) {
    // لشعبتي تقني رياضي ورياضيات: نفس الخيارات مع إضافة "الأعداد والحساب" بعد المتتاليات
    const isMathOrTechMath =
      branch.includes('تقني رياضي') ||
      (branch.includes('رياضيات') && !branch.includes('علوم'));

    if (isMathOrTechMath) {
      return [
        'الدوال العددية',
        'المتتاليات العددية',
        'الأعداد والحساب',
        'الاحتمالات',
        'الأعداد المركبة',
      ];
    }

    // لشعبة علوم تجريبية وتسيير واقتصاد:
    return [
      'الدوال العددية',
      'المتتاليات العددية',
      'الاحتمالات والإحصاء',
      'الدوال الأسية واللوغاريتمية',
    ];
  }

  return [];
};

const BacCountdownCard: React.FC = () => {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  }>({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    // Official Algerian Baccalaureate Session Date: June 6, 2027 08:00:00
    const targetDate = new Date(2027, 5, 6, 8, 0, 0).getTime();

    const updateCountdown = () => {
      const now = new Date().getTime();
      const difference = targetDate - now;

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);
        setTimeLeft({ days, hours, minutes, seconds });
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      }
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, []);

  const pad = (num: number, size = 2) => String(num).padStart(size, '0');

  return (
    <div className="bac-countdown-card">
      <div className="bac-countdown-header">
        <div className="bac-countdown-title-group">
          <div className="bac-countdown-icon-box">
            <Clock size={22} />
          </div>
          <div>
            <h2 className="bac-countdown-title">الوقت المتبقي للبكالوريا</h2>
            <p className="bac-countdown-subtitle">دورة جوان 2027 — معاً نحو نيل شهادة البكالوريا بتفوّق وامتياز</p>
          </div>
        </div>
        <span className="badge-gold" style={{ fontSize: '0.8rem', padding: '0.35rem 0.85rem' }}>
          <Sparkles size={13} />
          <span>كل ثانية تصنع الفارق</span>
        </span>
      </div>

      <div className="bac-countdown-grid">
        <div className="bac-countdown-tile">
          <span className="bac-countdown-num">{timeLeft.days}</span>
          <span className="bac-countdown-label">يوم</span>
        </div>
        <div className="bac-countdown-tile">
          <span className="bac-countdown-num">{pad(timeLeft.hours)}</span>
          <span className="bac-countdown-label">ساعة</span>
        </div>
        <div className="bac-countdown-tile">
          <span className="bac-countdown-num">{pad(timeLeft.minutes)}</span>
          <span className="bac-countdown-label">دقيقة</span>
        </div>
        <div className="bac-countdown-tile">
          <span className="bac-countdown-num">{pad(timeLeft.seconds)}</span>
          <span className="bac-countdown-label">ثانية</span>
        </div>
      </div>
    </div>
  );
};

export const ProfilePage: React.FC = () => {
  const { t, direction, language } = useI18n();
  const { profile, isAuthenticated, isLoading, logout, updateProfile } = useAuth();

  const [subjects, setSubjects] = useState<BranchSubjectMapping[]>([]);
  const [isLoadingCurriculum, setIsLoadingCurriculum] = useState(false);
  const [isChangingBranch, setIsChangingBranch] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState(profile?.branch || '');
  const [expandedSubjectIds, setExpandedSubjectIds] = useState<Record<string, boolean>>({});

  const [studentAnnouncements, setStudentAnnouncements] = useState<PlatformAnnouncement[]>([]);
  const [branchStreams, setBranchStreams] = useState<LiveStream[]>([]);

  useEffect(() => {
    if (profile?.branch) {
      setStudentAnnouncements(announcementService.getAnnouncementsForStudent(profile.branch));
      const unsubAnn = announcementService.subscribe(() => {
        setStudentAnnouncements(announcementService.getAnnouncementsForStudent(profile.branch));
      });
      return unsubAnn;
    }
  }, [profile?.branch]);

  useEffect(() => {
    if (profile?.branch) {
      setBranchStreams(liveStreamService.getStreamsForBranch(profile.branch));
      const unsubStream = liveStreamService.subscribe(() => {
        setBranchStreams(liveStreamService.getStreamsForBranch(profile.branch));
      });
      return unsubStream;
    }
  }, [profile?.branch]);

  const toggleSubject = (id: string) => {
    setExpandedSubjectIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Route protection: redirect unauthenticated users to /login
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigateTo('/login');
    }
  }, [isAuthenticated, isLoading]);

  const loadBranchCurriculum = (branchName: string) => {
    const targetBranch = normalizeBranchName(branchName);
    const verified = initialCurriculumSeed.filter((s) => s.branchNameAr === targetBranch);
    if (verified.length > 0) {
      setSubjects(verified);
    } else {
      setIsLoadingCurriculum(true);
      curriculumService
        .getSubjectsForBranch(branchName)
        .then((data) => setSubjects(data))
        .catch((err) => console.error('Failed to load curriculum:', err))
        .finally(() => setIsLoadingCurriculum(false));
    }
  };

  // Load dynamic subjects for student's branch immediately
  useEffect(() => {
    if (!profile?.branch) return;
    setSelectedBranch(profile.branch);
    loadBranchCurriculum(profile.branch);
  }, [profile?.branch]);

  const handleBranchChange = async (newBranch: string) => {
    if (!newBranch || newBranch === profile?.branch) return;
    try {
      setSelectedBranch(newBranch);
      loadBranchCurriculum(newBranch);
      setIsChangingBranch(false);
      await updateProfile({ branch: newBranch });
    } catch (err) {
      console.error('Failed to update branch:', err);
    }
  };

  if (isLoading) {
    return (
      <div className="auth-page">
        <div className="container auth-container">
          <div className="auth-card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
            <div className="placeholder-icon-wrap" style={{ margin: '0 auto 1.5rem' }}>
              <Sparkles size={40} className="placeholder-icon animate-pulse" />
            </div>
            <h2>{t.common.loading}</h2>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

  const handleLogout = async () => {
    await logout();
    navigateTo('/');
  };

  const fullName = `${profile.firstName} ${profile.lastName}`.trim();
  const ArrowIcon = direction === 'rtl' ? ArrowLeft : ArrowRight;

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="auth-page">
      {/* Background ambient glow orbs */}
      <div className="bg-glow-orb bg-glow-purple hero-glow-1" />
      <div className="bg-glow-orb bg-glow-gold hero-glow-2" />

      <div className="container auth-container profile-container">
        {/* Breadcrumb Navigation */}
        <Breadcrumb items={[{ label: t.nav.profile, isCurrent: true }]} />

        {/* 1. STUDENT IDENTITY HERO CARD */}
        <div className="profile-hero-card">
          {/* Top Banner: Student Identity Crest & Status */}
          <div className="profile-top-banner">
            <div className="profile-identity">
              {/* Prestigious Student Crest Icon (Pure Icon/Typography, Zero Avatar) */}
              <div
                style={{
                  width: 60,
                  height: 60,
                  borderRadius: 'var(--radius-xl)',
                  background: 'var(--grad-primary-btn)',
                  border: '2px solid var(--border-gold)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  boxShadow: 'var(--shadow-glow-purple)',
                  flexShrink: 0,
                }}
              >
                <GraduationCap size={30} />
              </div>

              <div className="profile-titles">
                {profile.role === 'admin' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                    <span className="badge-gold" style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}>
                      <Award size={12} />
                      <span>{t.auth.roleAdmin}</span>
                    </span>
                  </div>
                )}

                <h1 className="profile-name">{fullName}</h1>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span className="profile-role-badge">
                    <GraduationCap size={15} />
                    <span>{profile.branch}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setIsChangingBranch(!isChangingBranch)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--color-gold-400)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      padding: 0,
                    }}
                  >
                    {isChangingBranch ? t.auth.cancel : '(تغيير الشعبة)'}
                  </button>
                </div>

                {/* Inline Branch Selector for dynamic exploration */}
                {isChangingBranch && (
                  <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      value={selectedBranch}
                      onChange={(e) => handleBranchChange(e.target.value)}
                      className="form-select"
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem', width: 'auto', minWidth: 220 }}
                    >
                      <option value={t.auth.branches.mathTech}>{t.auth.branches.mathTech}</option>
                      <option value={t.auth.branches.math}>{t.auth.branches.math}</option>
                      <option value={t.auth.branches.sciExp}>{t.auth.branches.sciExp}</option>
                      <option value={t.auth.branches.philo}>{t.auth.branches.philo}</option>
                      <option value={t.auth.branches.languages}>{t.auth.branches.languages}</option>
                      <option value={t.auth.branches.gestion}>{t.auth.branches.gestion}</option>
                      <option value={t.auth.branches.bem}>{t.auth.branches.bem}</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            <div className="profile-status-pill">
              <span className="badge-gold">
                <CheckCircle2 size={15} />
                <span>{t.auth.statusActive}</span>
              </span>
            </div>
          </div>

          {/* PRIVACY SHIELD HIGHLIGHT BANNER */}
          <div
            className="privacy-highlight-banner"
            style={{
              marginTop: '1.5rem',
              padding: '1rem',
              borderRadius: 'var(--radius-lg)',
              background: 'rgba(245, 158, 11, 0.08)',
              border: '1px solid var(--border-gold)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.75rem',
            }}
          >
            <ShieldCheck size={22} style={{ color: 'var(--color-gold-400)', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--color-gold-400)', marginBottom: '3px' }}>
                {t.auth.privateDataBadge}
              </div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {t.auth.privateDataNotice}
              </div>
            </div>
          </div>

          {/* Student Profile Information Grid */}
          <div className="profile-details-grid">
            {/* First Name */}
            <div className="profile-info-item">
              <div className="profile-item-icon">
                <User size={18} />
              </div>
              <div className="profile-item-content">
                <span className="profile-item-label">{t.auth.firstName}</span>
                <span className="profile-item-val">{profile.firstName}</span>
              </div>
            </div>

            {/* Last Name */}
            <div className="profile-info-item">
              <div className="profile-item-icon">
                <User size={18} />
              </div>
              <div className="profile-item-content">
                <span className="profile-item-label">{t.auth.lastName}</span>
                <span className="profile-item-val">{profile.lastName}</span>
              </div>
            </div>

            {/* Phone Number */}
            <div className="profile-info-item">
              <div className="profile-item-icon">
                <Phone size={18} />
              </div>
              <div className="profile-item-content">
                <span className="profile-item-label">{t.auth.phone}</span>
                <span className="profile-item-val" dir="ltr">{profile.phone}</span>
              </div>
            </div>

            {/* Email Address */}
            <div className="profile-info-item">
              <div className="profile-item-icon">
                <Mail size={18} />
              </div>
              <div className="profile-item-content">
                <span className="profile-item-label">{t.auth.email}</span>
                <span className="profile-item-val" dir="ltr">{profile.email}</span>
              </div>
            </div>



            {/* Academic Stream / Branch */}
            <div className="profile-info-item">
              <div className="profile-item-icon">
                <GraduationCap size={18} />
              </div>
              <div className="profile-item-content">
                <span className="profile-item-label">{t.auth.branch}</span>
                <span className="profile-item-val">{profile.branch}</span>
              </div>
            </div>

            {/* Account Type / Role */}
            <div className="profile-info-item">
              <div className="profile-item-icon">
                <ShieldCheck size={18} />
              </div>
              <div className="profile-item-content">
                <span className="profile-item-label">{t.auth.role}</span>
                <span className="profile-item-val">
                  {profile.role === 'admin' ? t.auth.roleAdmin : profile.role === 'teacher' ? t.auth.roleTeacher : t.auth.roleStudent}
                </span>
              </div>
            </div>

            {/* Registration Date */}
            <div className="profile-info-item">
              <div className="profile-item-icon">
                <Calendar size={18} />
              </div>
              <div className="profile-item-content">
                <span className="profile-item-label">{t.auth.registeredAt}</span>
                <span className="profile-item-val">{formatDate(profile.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* TIME REMAINING FOR BACCALAUREATE (LUXURIOUS & HARMONIOUS COUNTDOWN FRAME) */}
        <BacCountdownCard />

        {/* =========================================================================
            TARGETED PLATFORM ANNOUNCEMENTS (Text or PDF from Administration)
            ========================================================================= */}
        {studentAnnouncements.length > 0 && (
          <div className="profile-hero-card" style={{ marginTop: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(245, 158, 11, 0.16)',
                    border: '1px solid var(--border-gold)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--color-gold-400)',
                  }}
                >
                  <Megaphone size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    إعلانات وتنبيهات الإدارة
                  </h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    بيانات رسمية موجهة إليك بخصوص الدراسة والمواعيد
                  </span>
                </div>
              </div>
              <span className="badge-gold" style={{ fontSize: '0.75rem' }}>
                {studentAnnouncements.length} إعلان
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {studentAnnouncements.map((ann) => (
                <div
                  key={ann.id}
                  className="glass-card"
                  style={{
                    padding: '1.1rem 1.25rem',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-subtle)',
                    background: 'rgba(255, 255, 255, 0.03)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          padding: '0.2rem 0.6rem',
                          borderRadius: 'var(--radius-full)',
                          background: ann.type === 'pdf' ? 'rgba(245, 158, 11, 0.16)' : 'rgba(124, 58, 237, 0.16)',
                          color: ann.type === 'pdf' ? 'var(--color-gold-400)' : 'var(--color-primary-300)',
                          fontWeight: 700,
                        }}
                      >
                        {ann.type === 'pdf' ? 'مستند PDF' : 'إعلان نصي'}
                      </span>
                      <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>{ann.title}</h4>
                    </div>

                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(ann.publishDate).toLocaleDateString('ar-DZ')}
                    </span>
                  </div>

                  {ann.type === 'text' && ann.content && (
                    <p style={{ margin: '0.5rem 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                      {ann.content}
                    </p>
                  )}

                  {ann.type === 'pdf' && (
                    <div
                      style={{
                        marginTop: '0.75rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.65rem 1rem',
                        borderRadius: 'var(--radius-md)',
                        background: 'rgba(0, 0, 0, 0.25)',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        flexWrap: 'wrap',
                        gap: '0.5rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <FileText size={18} color="var(--color-gold-400)" />
                        <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                          {ann.pdfFileName || 'ملف الإعلان الرسمي.pdf'}
                        </span>
                      </div>

                      {ann.pdfUrl && (
                        <a
                          href={ann.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-gold btn-sm"
                          style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                        >
                          <Download size={14} />
                          <span>تحميل / عرض PDF</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =========================================================================
            LIVE STREAMS & INTERACTIVE SESSIONS FOR STUDENT'S BRANCH
            ========================================================================= */}
        {branchStreams.filter((s) => s.status === 'live' || s.status === 'scheduled').length > 0 && (
          <div className="profile-hero-card" style={{ marginTop: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(239, 68, 68, 0.16)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ef4444',
                  }}
                >
                  <Radio size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    حصص البث المباشر التفاعلية
                  </h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    متابعة حصص المراجعة المباشرة لأساتذة شعبتك
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
              {branchStreams
                .filter((s) => s.status === 'live' || s.status === 'scheduled')
                .map((stream) => (
                  <div
                    key={stream.id}
                    className="glass-card-gold"
                    style={{
                      padding: '1.25rem',
                      borderRadius: 'var(--radius-lg)',
                      border: stream.status === 'live' ? '2px solid #ef4444' : '1px solid var(--border-gold)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span className="branch-tag" style={{ fontSize: '0.75rem', margin: 0 }}>
                        {stream.subjectName}
                      </span>
                      {stream.status === 'live' ? (
                        <span
                          style={{
                            padding: '0.2rem 0.6rem',
                            borderRadius: 'var(--radius-full)',
                            background: 'rgba(239, 68, 68, 0.2)',
                            color: '#ef4444',
                            fontWeight: 800,
                            fontSize: '0.75rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                          }}
                        >
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
                          مباشر الآن
                        </span>
                      ) : (
                        <span
                          style={{
                            padding: '0.2rem 0.6rem',
                            borderRadius: 'var(--radius-full)',
                            background: 'rgba(245, 158, 11, 0.16)',
                            color: 'var(--color-gold-400)',
                            fontWeight: 700,
                            fontSize: '0.75rem',
                          }}
                        >
                          مقرر: {new Date(stream.scheduledTime).toLocaleString('ar-DZ')}
                        </span>
                      )}
                    </div>

                    <h4 style={{ margin: '0.5rem 0', fontSize: '1.05rem', fontWeight: 800 }}>{stream.title}</h4>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.825rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                      <GraduationCap size={15} style={{ color: 'var(--color-gold-400)' }} />
                      <span>الأستاذ: {stream.teacherName}</span>
                    </div>

                    {stream.status === 'live' && stream.streamUrl && (
                      <a
                        href={stream.streamUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary-glow btn-sm"
                        style={{ width: '100%', textDecoration: 'none', justifyContent: 'center' }}
                      >
                        <ExternalLink size={14} />
                        <span>الانضمام للبث المباشر الآن</span>
                      </a>
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* 2. DYNAMIC CURRICULUM & APPOINTED PROFESSORS SECTION */}
        <div className="profile-hero-card" style={{ marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '4px' }}>
                <span className="auth-badge" style={{ margin: 0 }}>
                  <Layers size={12} />
                  <span>{profile.branch}</span>
                </span>
              </div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: '4px 0' }}>
                {t.auth.curriculumTitle}
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
                {t.auth.curriculumSubtitle}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="badge-gold" style={{ fontSize: '0.75rem' }}>
                {subjects.length} مواد مقررة
              </span>
            </div>
          </div>

          {/* Subjects Grid */}
          {isLoadingCurriculum ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>
              <span>{t.common.loading}</span>
            </div>
          ) : (
            <div
              className="curriculum-subjects-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '1rem',
              }}
            >
              {subjects.map((sub) => {
                const options = getSubjectOptions(sub.subjectNameAr, profile.branch || selectedBranch);
                const isOpen = !!expandedSubjectIds[sub.id];

                return (
                  <div
                    key={sub.id}
                    className="curriculum-subject-card glass-card is-clickable"
                    onClick={() => navigateTo(`/subject/${sub.id}`)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigateTo(`/subject/${sub.id}`);
                      }
                    }}
                    style={{
                      padding: '1.25rem',
                      borderRadius: 'var(--radius-xl)',
                      border: isOpen ? '1px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '0.85rem',
                      position: 'relative',
                      overflow: 'hidden',
                      cursor: 'pointer',
                      transition: 'all var(--transition-base)',
                      boxShadow: isOpen ? '0 6px 20px rgba(245, 158, 11, 0.12)' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 'var(--radius-md)',
                            background: 'var(--grad-primary-btn)',
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            border: '1px solid var(--border-gold)',
                          }}
                        >
                          <IconRenderer name={sub.iconName || 'BookOpen'} size={20} />
                        </div>
                        <div>
                          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                            {sub.subjectNameAr}
                          </h3>
                          {sub.subjectNameFr && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {sub.subjectNameFr}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Assigned Teacher Box */}
                    <div
                      style={{
                        background: 'rgba(124, 58, 237, 0.12)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.6rem 0.85rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <GraduationCap size={16} style={{ color: 'var(--color-gold-400)' }} />
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{t.auth.assignedTeacher}</span>
                          <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {sub.teacherNameAr}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Subject Options */}
                    {isOpen && (
                      <div
                        style={{
                          marginTop: '0.25rem',
                          paddingTop: '0.65rem',
                          borderTop: '1px solid rgba(245, 158, 11, 0.25)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.45rem',
                        }}
                      >
                        {options.length > 0 ? (
                          options.map((opt, idx) => (
                            <div
                              key={idx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.65rem',
                                padding: '0.55rem 0.85rem',
                                borderRadius: 'var(--radius-md)',
                                background: 'rgba(124, 58, 237, 0.14)',
                                border: '1px solid rgba(245, 158, 11, 0.2)',
                                color: 'var(--text-primary)',
                                fontSize: '0.85rem',
                                fontWeight: 700,
                              }}
                            >
                              <span
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: '50%',
                                  background: 'var(--color-gold-400)',
                                  boxShadow: '0 0 6px var(--color-gold-400)',
                                  flexShrink: 0,
                                }}
                              />
                              <span style={{ lineHeight: 1.4 }}>{opt}</span>
                            </div>
                          ))
                        ) : (
                          <div
                            style={{
                              padding: '0.5rem 0.75rem',
                              borderRadius: 'var(--radius-md)',
                              background: 'rgba(124, 58, 237, 0.08)',
                              border: '1px solid var(--border-subtle)',
                              color: 'var(--text-muted)',
                              fontSize: '0.8rem',
                              textAlign: 'center',
                            }}
                          >
                            {language === 'ar' ? 'الخيارات قيد التحديث البيداغوجي' : 'Options en cours de mise à jour'}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Card Actions Bar: Toggle Axes & Enter Subject Page */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: '0.5rem',
                        borderTop: '1px solid var(--border-subtle)',
                        gap: '0.5rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSubject(sub.id);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          padding: 0,
                        }}
                      >
                        <span>{isOpen ? (language === 'ar' ? 'إغلاق المحاور' : 'Fermer') : (language === 'ar' ? 'عرض المحاور' : 'Axes')}</span>
                        {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>

                      <a
                        href={`/subject/${sub.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          navigateTo(`/subject/${sub.id}`);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          color: 'var(--color-gold-400)',
                          textDecoration: 'none',
                          padding: '0.3rem 0.75rem',
                          borderRadius: 'var(--radius-md)',
                          background: 'rgba(245, 158, 11, 0.1)',
                          border: '1px solid var(--border-gold)',
                          transition: 'all var(--transition-base)',
                        }}
                      >
                        <span>{language === 'ar' ? 'الدخول للمادة' : 'Accéder'}</span>
                        <ArrowIcon size={13} />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. PROFILE ACTIONS BAR */}
        <div
          className="profile-hero-card"
          style={{
            marginTop: '1.5rem',
            padding: '1.25rem var(--space-8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Button
              href="/"
              variant="primary-glow"
              size="md"
              leftIcon={<ArrowIcon size={16} />}
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/');
              }}
            >
              {t.auth.backToPlatform}
            </Button>


          </div>

          <Button
            type="button"
            variant="glass"
            size="md"
            leftIcon={<LogOut size={16} />}
            onClick={handleLogout}
            className="profile-logout-btn"
          >
            {t.auth.logoutBtn}
          </Button>
        </div>
      </div>
    </div>
  );
};

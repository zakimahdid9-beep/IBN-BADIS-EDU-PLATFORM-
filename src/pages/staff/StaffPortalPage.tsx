import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { teacherAuth, type TeacherAccount } from '../../services/teacherAuth';
import { adminAuth } from '../../services/adminAuth';
import { materialsService } from '../../services/materialsService';
import {
  courseEnrollmentService,
  type CourseEnrollment,
} from '../../services/courseEnrollmentService';
import { isSupabaseConfigured } from '../../lib/supabase';
import type { TeacherMaterial, MaterialCategory } from '../../types/material';
import {
  GraduationCap,
  ShieldCheck,
  Upload,
  FileText,
  Video,
  Trash2,
  ExternalLink,
  Plus,
  Users,
  Layers,
  LogOut,
  ArrowLeft,
  X,
  Search,
  CheckCircle2,
  AlertCircle,
  Folder,
  Eye,
  Database,
  Cloud,
  Edit3,
  Copy,
  Check,
  Lock,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import '../../styles/staffPortal.css';

// Educational hierarchy matching StudentPortal.tsx and Algerian national curriculum
const YEAR_LEVELS = [
  'السنة الثالثة ثانوي (بكالوريا)',
  'السنة الثانية ثانوي',
  'السنة الأولى ثانوي',
  'التعليم المتوسط',
  'التعليم الابتدائي',
];

const STREAMS_BY_YEAR: Record<string, string[]> = {
  'السنة الثالثة ثانوي (بكالوريا)': [
    'شعبة تسيير واقتصاد (BAC)',
    'شعبة علوم تجريبية (BAC)',
    'شعبة رياضيات (BAC)',
    'شعبة تقني رياضي (BAC)',
    'شعبة آداب وفلسفة (BAC)',
    'شعبة لغات أجنبية (BAC)',
  ],
  'السنة الثانية ثانوي': [
    'شعبة تسيير واقتصاد (2AS)',
    'شعبة علوم تجريبية (2AS)',
    'شعبة رياضيات (2AS)',
    'شعبة تقني رياضي (2AS)',
    'شعبة آداب وفلسفة (2AS)',
    'شعبة لغات أجنبية (2AS)',
  ],
  'السنة الأولى ثانوي': [
    'جذع مشترك علوم وتكنولوجيا',
    'جذع مشترك آداب',
  ],
  'التعليم المتوسط': ['التعليم المتوسط'],
  'التعليم الابتدائي': ['التعليم الابتدائي'],
};

const ALL_STREAMS = Array.from(new Set(Object.values(STREAMS_BY_YEAR).flat()));

const SEMESTERS = ['الفصل الأول', 'الفصل الثاني', 'الفصل الثالث'];

const ALL_SUBJECTS = [
  'التسيير المحاسبي والمالي',
  'الاقتصاد والمناجمنت',
  'القانون',
  'الفيزياء',
  'الرياضيات',
  'العلوم الطبيعية',
  'الفلسفة',
  'العربية',
  'الفرنسية',
  'الإنجليزية',
  'العلوم الإسلامية',
  'التاريخ والجغرافيا',
];

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getStorageLabel(fileUrl?: string): string {
  if (!fileUrl) return 'غير محدد';
  if (fileUrl.startsWith('blob:')) return 'محلي مؤقت';
  if (fileUrl.startsWith('/uploads/')) return 'خادم المنصة';
  return 'رابط سحابي';
}

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.replace('/', '');
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
  } catch {
    return null;
  }
  return null;
}

export interface StaffPortalPageProps {
  initialEntryMode?: 'teacher' | 'admin';
}

export const StaffPortalPage: React.FC<StaffPortalPageProps> = ({ initialEntryMode }) => {
  const [activeTeacher, setActiveTeacher] = useState<TeacherAccount | null>(() =>
    teacherAuth.getActiveTeacher()
  );
  const [isAdmin, setIsAdmin] = useState<boolean>(() => adminAuth.isVerified());

  const [entryMode, setEntryMode] = useState<'teacher' | 'admin'>(initialEntryMode || 'teacher');

  // Shared Gate Input State
  const [codeInput, setCodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(() => {
    const mode = initialEntryMode || 'teacher';
    const locked = mode === 'teacher' ? teacherAuth.isLocked() : adminAuth.isLocked();
    return locked ? 'تم قفل إدخال الرمز في هذه الجلسة بعد استنفاد المحاولات.' : null;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isCurrentModeLocked =
    entryMode === 'teacher' ? teacherAuth.isLocked() : adminAuth.isLocked();
  const remainingAttempts =
    entryMode === 'teacher'
      ? teacherAuth.getRemainingAttempts()
      : adminAuth.getRemainingAttempts();

  const selectEntryMode = (nextMode: 'teacher' | 'admin') => {
    setEntryMode(nextMode);
    setCodeInput('');
    setIsSubmitting(false);
    const locked = nextMode === 'teacher' ? teacherAuth.isLocked() : adminAuth.isLocked();
    setAuthError(
      locked ? 'تم قفل إدخال الرمز في هذه الجلسة بعد استنفاد المحاولات.' : null
    );
  };

  const handleVerify = useCallback(
    async (explicitCode?: string) => {
      const locked =
        entryMode === 'teacher' ? teacherAuth.isLocked() : adminAuth.isLocked();
      if (locked) {
        setAuthError('تم قفل إدخال الرمز في هذه الجلسة بعد استنفاد المحاولات.');
        return;
      }

      const finalCode = (explicitCode ?? codeInput).trim();
      if (!finalCode) {
        setAuthError(
          entryMode === 'teacher' ? 'يرجى إدخال رمز الأستاذ.' : 'يرجى إدخال رمز الإدارة.'
        );
        return;
      }

      setIsSubmitting(true);
      setAuthError(null);

      if (entryMode === 'teacher') {
        const res = await teacherAuth.verifyCodeAsync(finalCode);
        setIsSubmitting(false);
        if (res.success && res.teacher) {
          setActiveTeacher(res.teacher);
          setCodeInput('');
          return;
        }
        setCodeInput('');
        setAuthError(
          res.error || 'رمز الأستاذ غير صحيح. تأكد من الرمز وأعد المحاولة.'
        );
      } else {
        const res = await adminAuth.verifyCodeAsync(finalCode);
        setIsSubmitting(false);
        if (res.success) {
          setIsAdmin(true);
          setCodeInput('');
          return;
        }
        setCodeInput('');
        setAuthError(
          res.error || 'رمز الإدارة غير صحيح. تأكد من الرمز وأعد المحاولة.'
        );
      }
    },
    [entryMode, codeInput]
  );

  const handleDigitPress = (digit: string) => {
    if (isCurrentModeLocked || isSubmitting || codeInput.length >= 8) return;
    const next = codeInput + digit;
    setCodeInput(next);
    setAuthError(null);
    if (next.length === 4) {
      handleVerify(next);
    }
  };

  const handleTeacherLogout = () => {
    teacherAuth.logout();
    setActiveTeacher(null);
    setCodeInput('');
    setAuthError(null);
  };

  const handleAdminLogout = () => {
    adminAuth.logout();
    setIsAdmin(false);
    setCodeInput('');
    setAuthError(null);
  };

  if (activeTeacher) {
    return <StaffTeacherView teacher={activeTeacher} onLogout={handleTeacherLogout} />;
  }

  if (isAdmin) {
    return <StaffAdminView onLogout={handleAdminLogout} />;
  }

  const isTeacherEntry = entryMode === 'teacher';

  return (
    <div className="staff-portal-root">
      <header className="stf-header">
        <div className="stf-container stf-header-inner">
          <div className="stf-brand">
            <span className="stf-brand-mark" aria-hidden="true">
              <Layers size={18} strokeWidth={1.75} />
            </span>
            <div>
              <h1 className="stf-brand-title">مدرسة جيل ابن باديس التعليمية</h1>
              <span className="stf-brand-subtitle">بوابة الطاقم التربوي والإداري</span>
            </div>
          </div>

          <div className="stf-header-actions">
            <a href="/" className="stf-btn stf-btn-secondary stf-btn-sm">
              <span>الانتقال إلى منصة التلاميذ</span>
              <ExternalLink size={14} strokeWidth={1.75} />
            </a>
          </div>
        </div>
      </header>

      <main className="stf-container stf-gate-main">
        <div className="stf-gate-grid">
          {/* Left Column: Context & Two Separate Entry Points */}
          <div>
            <h2 className="stf-display-title">بوابة الطاقم التربوي والإداري</h2>
            <p className="stf-prose">
              مساحة عمل مستقلة لأساتذة وإدارة مدرسة جيل ابن باديس التعليمية. كل محتوى يُرفع أو يُعدّل هنا ينتقل مباشرة إلى قسمه المطابق في منصة التلاميذ ضمن نفس قاعدة البيانات ومساحة التخزين.
            </p>

            <div className="stf-gate-selector-stack" role="tablist" aria-label="اختيار نقطة الدخول">
              <button
                type="button"
                role="tab"
                aria-selected={isTeacherEntry}
                onClick={() => selectEntryMode('teacher')}
                className={`stf-gate-role-item ${isTeacherEntry ? 'is-selected' : ''}`}
              >
                <div className="stf-gate-role-meta">
                  <span className="stf-gate-role-icon" aria-hidden="true">
                    <GraduationCap size={18} strokeWidth={1.75} />
                  </span>
                  <div>
                    <div className="stf-section-title">دخول الأساتذة</div>
                    <p className="stf-muted">
                      رفع وإدارة الدروس، الفيديوهات، ملفات PDF، والتمارين الخاصة بمادتك وشعبتك.
                    </p>
                  </div>
                </div>
                <ArrowLeft size={16} strokeWidth={1.75} style={{ marginTop: 6, flexShrink: 0 }} />
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={!isTeacherEntry}
                onClick={() => selectEntryMode('admin')}
                className={`stf-gate-role-item ${!isTeacherEntry ? 'is-selected' : ''}`}
              >
                <div className="stf-gate-role-meta">
                  <span className="stf-gate-role-icon" aria-hidden="true">
                    <ShieldCheck size={18} strokeWidth={1.75} />
                  </span>
                  <div>
                    <div className="stf-section-title">دخول الإدارة</div>
                    <p className="stf-muted">
                      إدارة حسابات ورموز الأساتذة، ضبط صلاحيات الوصول، ومراقبة المحتوى المنشور.
                    </p>
                  </div>
                </div>
                <ArrowLeft size={16} strokeWidth={1.75} style={{ marginTop: 6, flexShrink: 0 }} />
              </button>
            </div>
          </div>

          {/* Right Column: Active Credential Verification Gate */}
          <section className="stf-gate-panel" aria-live="polite">
            <div className="stf-gate-panel-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <span className="stf-brand-mark" style={{ width: 34, height: 34 }} aria-hidden="true">
                  {isCurrentModeLocked ? (
                    <Lock size={16} strokeWidth={1.75} />
                  ) : isTeacherEntry ? (
                    <GraduationCap size={16} strokeWidth={1.75} />
                  ) : (
                    <ShieldCheck size={16} strokeWidth={1.75} />
                  )}
                </span>
                <div>
                  <h3 className="stf-section-title" style={{ margin: 0 }}>
                    {isTeacherEntry ? 'التحقق من دخول الأستاذ' : 'التحقق من دخول الإدارة'}
                  </h3>
                  <span className="stf-muted" style={{ fontSize: '0.78rem' }}>
                    {isCurrentModeLocked
                      ? 'الجلسة مقفلة مؤقتاً'
                      : `المحاولات المتبقية: ${remainingAttempts}`}
                  </span>
                </div>
              </div>
              <span className="stf-badge">
                {isTeacherEntry ? 'هيئة التدريس' : 'الإدارة'}
              </span>
            </div>

            {authError && (
              <div className="stf-notice stf-notice-strong" role="alert">
                <AlertCircle size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{authError}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleVerify();
              }}
            >
              <div className="stf-form-group" style={{ marginBottom: '0.75rem' }}>
                <label className="stf-label" htmlFor="staff-access-code">
                  {isTeacherEntry ? 'رمز الأستاذ السري' : 'رمز الإدارة السري'}
                </label>
                <input
                  id="staff-access-code"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={8}
                  value={codeInput}
                  onChange={(e) => {
                    if (isCurrentModeLocked) return;
                    setCodeInput(e.target.value.replace(/[^0-9]/g, ''));
                    setAuthError(null);
                  }}
                  placeholder={isCurrentModeLocked ? 'تم قفل الإدخال' : '••••'}
                  className="stf-pin-input"
                  dir="ltr"
                  disabled={isCurrentModeLocked || isSubmitting}
                  readOnly={isCurrentModeLocked}
                  autoComplete="off"
                  autoFocus={!isCurrentModeLocked}
                />
              </div>

              <div className="stf-keypad" role="group" aria-label="لوحة الأرقام">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    className="stf-keypad-key"
                    onClick={() => handleDigitPress(digit)}
                    disabled={isCurrentModeLocked || isSubmitting}
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  className="stf-keypad-key stf-keypad-key-util"
                  onClick={() => {
                    if (!isCurrentModeLocked) {
                      setCodeInput('');
                      setAuthError(null);
                    }
                  }}
                  disabled={isCurrentModeLocked || isSubmitting}
                  title="مسح الرمز"
                >
                  مسح
                </button>
                <button
                  type="button"
                  className="stf-keypad-key"
                  onClick={() => handleDigitPress('0')}
                  disabled={isCurrentModeLocked || isSubmitting}
                >
                  0
                </button>
                <button
                  type="button"
                  className="stf-keypad-key stf-keypad-key-util"
                  onClick={() => {
                    if (!isCurrentModeLocked) {
                      setCodeInput((prev) => prev.slice(0, -1));
                    }
                  }}
                  disabled={isCurrentModeLocked || isSubmitting}
                  title="حذف آخر رقم"
                >
                  حذف
                </button>
              </div>

              <button
                type="submit"
                disabled={isCurrentModeLocked || isSubmitting || !codeInput.trim()}
                className="stf-btn stf-btn-primary"
                style={{ width: '100%', padding: '0.7rem 1rem' }}
              >
                <KeyRound size={16} strokeWidth={1.75} />
                <span>
                  {isCurrentModeLocked
                    ? 'الإدخال مقفل'
                    : isSubmitting
                    ? 'جاري التحقق من الرمز...'
                    : isTeacherEntry
                    ? 'الدخول إلى لوحة الأستاذ'
                    : 'الدخول إلى لوحة الإدارة'}
                </span>
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
};

// ==============================================================================
// TEACHER DASHBOARD COMPONENT (PRIVATE & AUTHORIZED CONTENT ONLY)
// ==============================================================================
interface StaffTeacherViewProps {
  teacher: TeacherAccount;
  onLogout: () => void;
}

const StaffTeacherView: React.FC<StaffTeacherViewProps> = ({ teacher, onLogout }) => {
  const [materials, setMaterials] = useState<TeacherMaterial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'video' | 'pdf' | 'exercise'>('all');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<TeacherMaterial | null>(null);
  const [previewMaterial, setPreviewMaterial] = useState<TeacherMaterial | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadMaterials = useCallback(async () => {
    try {
      const owned = await materialsService.getMaterialsForTeacher(teacher.id, {
        id: teacher.id,
        role: 'teacher',
      });
      setMaterials(owned);
    } catch (err) {
      console.error('Failed to load teacher materials:', err);
    } finally {
      setIsLoading(false);
    }
  }, [teacher.id]);

  useEffect(() => {
    let active = true;
    materialsService
      .getMaterialsForTeacher(teacher.id, { id: teacher.id, role: 'teacher' })
      .then((owned) => {
        if (active) setMaterials(owned);
      })
      .catch((err) => console.error('Failed to load teacher materials:', err))
      .finally(() => {
        if (active) setIsLoading(false);
      });
    const unsub = materialsService.subscribeToChanges(() => {
      loadMaterials();
    });
    return () => {
      active = false;
      unsub();
    };
  }, [teacher.id, loadMaterials]);

  const handleDeleteMaterial = async (id: string, title: string) => {
    if (
      !window.confirm(
        `تأكيد حذف "${title}"؟ سيتوقف ظهوره فوراً في منصة التلاميذ.`
      )
    ) {
      return;
    }
    try {
      await materialsService.deleteMaterial(id, { id: teacher.id, role: 'teacher' });
      setStatusMessage(`تم حذف "${title}" وإزالته من منصة التلاميذ.`);
      await loadMaterials();
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'تعذر حذف المحتوى. يرجى المحاولة مجدداً.'
      );
    }
  };

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((m) => {
      const matchesFilter =
        activeFilter === 'all' ||
        (activeFilter === 'video' && m.type === 'video') ||
        (activeFilter === 'pdf' && m.type === 'pdf') ||
        (activeFilter === 'exercise' && m.category === 'exercise');
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.subjectName.toLowerCase().includes(q) ||
        m.branch.toLowerCase().includes(q) ||
        (m.unit || m.unitOrLesson || '').toLowerCase().includes(q)
      );
    });
  }, [materials, activeFilter, searchQuery]);

  const videoCount = useMemo(() => materials.filter((m) => m.type === 'video').length, [materials]);
  const pdfCount = useMemo(() => materials.filter((m) => m.type === 'pdf').length, [materials]);
  const exerciseCount = useMemo(
    () => materials.filter((m) => m.category === 'exercise').length,
    [materials]
  );

  return (
    <div className="staff-portal-root">
      <header className="stf-header">
        <div className="stf-container stf-header-inner">
          <div className="stf-brand">
            <span className="stf-brand-mark" aria-hidden="true">
              <GraduationCap size={18} strokeWidth={1.75} />
            </span>
            <div>
              <h1 className="stf-brand-title">{teacher.name}</h1>
              <span className="stf-brand-subtitle">
                {teacher.subject} ({teacher.branch})
              </span>
            </div>
          </div>

          <div className="stf-header-actions">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="stf-btn stf-btn-secondary stf-btn-sm"
            >
              <span>معاينة منصة التلاميذ</span>
              <ExternalLink size={14} strokeWidth={1.75} />
            </a>
            <button
              type="button"
              onClick={onLogout}
              className="stf-btn stf-btn-secondary stf-btn-sm"
            >
              <LogOut size={14} strokeWidth={1.75} />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="stf-container" style={{ paddingBlock: '2rem 3.5rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <h2 className="stf-page-title">محتواي التعليمي</h2>
            <p className="stf-prose">
              إدارة ونشر الدروس، الفيديوهات، ملفات PDF، والموارد التعليمية الخاصة بك مباشرة في منصة التلاميذ.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="stf-btn stf-btn-primary"
          >
            <Plus size={16} strokeWidth={1.75} />
            <span>نشر محتوى تعليمي</span>
          </button>
        </div>

        {/* Quiet Single-Line Ledger Strip */}
        <div className="stf-ledger-strip" aria-label="ملخص المحتوى">
          <div className="stf-ledger-metric">
            <strong>{materials.length}</strong>
            <span>إجمالي المواد المنشورة</span>
          </div>
          <span className="stf-ledger-sep" aria-hidden="true" />
          <div className="stf-ledger-metric">
            <strong>{videoCount}</strong>
            <span>دروس فيديو</span>
          </div>
          <span className="stf-ledger-sep" aria-hidden="true" />
          <div className="stf-ledger-metric">
            <strong>{pdfCount}</strong>
            <span>ملفات PDF</span>
          </div>
          <span className="stf-ledger-sep" aria-hidden="true" />
          <div className="stf-ledger-metric">
            <strong>{exerciseCount}</strong>
            <span>تمارين وموارد</span>
          </div>
        </div>

        {statusMessage && (
          <div className="stf-notice stf-notice-strong" role="status">
            <CheckCircle2 size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
            <span style={{ flex: 1 }}>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="stf-btn stf-btn-ghost stf-btn-sm"
              aria-label="إغلاق التنبيه"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Filter & Search Toolbar */}
        <div className="stf-toolbar">
          <div className="stf-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === 'all'}
              onClick={() => setActiveFilter('all')}
              className={`stf-tab-btn ${activeFilter === 'all' ? 'is-active' : ''}`}
            >
              الكل ({materials.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === 'video'}
              onClick={() => setActiveFilter('video')}
              className={`stf-tab-btn ${activeFilter === 'video' ? 'is-active' : ''}`}
            >
              <Video size={14} strokeWidth={1.75} />
              <span>الفيديوهات ({videoCount})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === 'pdf'}
              onClick={() => setActiveFilter('pdf')}
              className={`stf-tab-btn ${activeFilter === 'pdf' ? 'is-active' : ''}`}
            >
              <FileText size={14} strokeWidth={1.75} />
              <span>ملفات PDF ({pdfCount})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeFilter === 'exercise'}
              onClick={() => setActiveFilter('exercise')}
              className={`stf-tab-btn ${activeFilter === 'exercise' ? 'is-active' : ''}`}
            >
              <span>التمارين والموارد ({exerciseCount})</span>
            </button>
          </div>

          <div style={{ position: 'relative', width: '100%', maxWidth: 270 }}>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالعنوان أو الشعبة أو الوحدة..."
              className="stf-input"
              style={{ paddingInlineStart: '2.1rem' }}
            />
            <Search
              size={14}
              strokeWidth={1.75}
              style={{
                position: 'absolute',
                insetInlineStart: '0.7rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#737373',
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>

        {/* Content Ledger Table */}
        {isLoading ? (
          <div className="stf-card" style={{ textAlign: 'center', padding: '3rem' }}>
            <p className="stf-muted">جاري تحميل قائمة المواد التعليمية...</p>
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="stf-card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
            <Folder
              size={30}
              strokeWidth={1.5}
              style={{ marginInline: 'auto', marginBottom: '0.75rem', color: '#737373' }}
            />
            <h3 className="stf-section-title">
              {materials.length === 0 ? 'لا يوجد محتوى منشور في حسابك بعد' : 'لا توجد نتائج مطابقة للبحث'}
            </h3>
            <p className="stf-muted" style={{ maxWidth: '46ch', margin: '0.35rem auto 1.25rem' }}>
              {materials.length === 0
                ? 'ارفع فيديو أو ملف PDF وحدد المستوى والشعبة والمادة والفصل الدراسي ليظهر مباشرة لتلاميذك في منصة جيل ابن باديس.'
                : 'جرّب تعديل كلمات البحث أو إزالة الفلتر المحدد.'}
            </p>
            {materials.length === 0 && (
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="stf-btn stf-btn-primary stf-btn-sm"
              >
                <Plus size={14} strokeWidth={1.75} />
                <span>نشر أول محتوى الآن</span>
              </button>
            )}
          </div>
        ) : (
          <div className="stf-table-wrap">
            <table className="stf-table">
              <thead>
                <tr>
                  <th>النوع</th>
                  <th>العنوان والوحدة</th>
                  <th>المستوى والشعبة والمادة</th>
                  <th>الفصل</th>
                  <th>التخزين</th>
                  <th>تاريخ النشر</th>
                  <th style={{ textAlign: 'center' }}>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {filteredMaterials.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="stf-badge">
                        {item.type === 'video' ? (
                          <Video size={12} strokeWidth={1.75} />
                        ) : (
                          <FileText size={12} strokeWidth={1.75} />
                        )}
                        <span>{item.type === 'video' ? 'فيديو' : 'PDF'}</span>
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{item.title}</div>
                      <div className="stf-muted" style={{ fontSize: '0.78rem' }}>
                        {item.category === 'lesson' ? 'درس' : 'تمارين ومورد'}
                        {item.unit || item.unitOrLesson ? ` (${item.unit || item.unitOrLesson})` : ''}
                      </div>
                    </td>
                    <td>
                      <div>{item.subjectName}</div>
                      <div className="stf-muted" style={{ fontSize: '0.78rem' }}>
                        {item.branch}
                        {item.yearLevel ? ` (${item.yearLevel})` : ''}
                      </div>
                    </td>
                    <td>{item.term || 'الفصل الأول'}</td>
                    <td>
                      <span className="stf-badge">
                        {getStorageLabel(item.fileUrl)}
                        {item.fileSize > 0 ? ` ${formatFileSize(item.fileSize)}` : ''}
                      </span>
                    </td>
                    <td className="stf-muted" style={{ fontSize: '0.8rem' }}>
                      {new Date(item.createdAt).toLocaleDateString('ar-DZ')}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          onClick={() => setPreviewMaterial(item)}
                          className="stf-btn stf-btn-secondary stf-btn-sm"
                          title="معاينة المحتوى"
                          aria-label={`معاينة ${item.title}`}
                        >
                          <Eye size={14} strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingMaterial(item)}
                          className="stf-btn stf-btn-secondary stf-btn-sm"
                          title="تعديل البيانات"
                          aria-label={`تعديل ${item.title}`}
                        >
                          <Edit3 size={14} strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMaterial(item.id, item.title)}
                          className="stf-btn stf-btn-secondary stf-btn-sm"
                          title="حذف المحتوى"
                          aria-label={`حذف ${item.title}`}
                        >
                          <Trash2 size={14} strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {(isCreateOpen || editingMaterial) && (
        <MaterialFormModal
          mode={editingMaterial ? 'edit' : 'create'}
          initialMaterial={editingMaterial || undefined}
          actor={{ id: teacher.id, name: teacher.name, role: 'teacher' }}
          defaultBranch={teacher.branch}
          defaultSubject={teacher.subject}
          onClose={() => {
            setIsCreateOpen(false);
            setEditingMaterial(null);
          }}
          onSuccess={(saved) => {
            const isLocalOnly = saved.fileUrl?.startsWith('blob:');
            setIsCreateOpen(false);
            setEditingMaterial(null);
            setStatusMessage(
              editingMaterial
                ? `تم حفظ التعديلات على "${saved.title}" ومزامنتها مع منصة التلاميذ.`
                : isLocalOnly
                ? `تم حفظ "${saved.title}" محلياً فقط لأن خادم الرفع غير متصل حالياً. لن يظهر على أجهزة التلاميذ الأخرى إلا عند تشغيل الخادم.`
                : `تم نشر "${saved.title}" في قسم ${saved.subjectName} (${saved.branch} / ${saved.term || 'الفصل الأول'}) وأصبح متاحاً للتلاميذ عبر كافة الأجهزة.`
            );
            loadMaterials();
          }}
        />
      )}

      {previewMaterial && (
        <StaffMediaPreviewModal
          material={previewMaterial}
          onClose={() => setPreviewMaterial(null)}
        />
      )}
    </div>
  );
};

// ==============================================================================
// SHARED MATERIAL CREATE / EDIT MODAL (TEACHER UPLOAD & METADATA EDIT)
// ==============================================================================
interface MaterialFormModalProps {
  mode: 'create' | 'edit';
  initialMaterial?: TeacherMaterial;
  actor: { id: string; name: string; role: 'teacher' | 'admin' };
  defaultBranch?: string;
  defaultSubject?: string;
  onClose: () => void;
  onSuccess: (material: TeacherMaterial) => void;
}

const MaterialFormModal: React.FC<MaterialFormModalProps> = ({
  mode,
  initialMaterial,
  actor,
  defaultBranch = 'شعبة تسيير واقتصاد (BAC)',
  defaultSubject = 'التسيير المحاسبي والمالي',
  onClose,
  onSuccess,
}) => {
  const isEdit = mode === 'edit' && Boolean(initialMaterial);

  const [title, setTitle] = useState(initialMaterial?.title || '');
  const [type, setType] = useState<'video' | 'pdf'>(initialMaterial?.type || 'video');
  const [category, setCategory] = useState<MaterialCategory>(
    initialMaterial?.category || 'lesson'
  );
  const [yearLevel, setYearLevel] = useState<string>(
    initialMaterial?.yearLevel || 'السنة الثالثة ثانوي (بكالوريا)'
  );
  const [branch, setBranch] = useState<string>(initialMaterial?.branch || defaultBranch);
  const [subjectName, setSubjectName] = useState<string>(
    initialMaterial?.subjectName || defaultSubject
  );
  const [term, setTerm] = useState<string>(initialMaterial?.term || 'الفصل الأول');
  const [unit, setUnit] = useState<string>(
    initialMaterial?.unit || initialMaterial?.unitOrLesson || ''
  );
  const [description, setDescription] = useState<string>(initialMaterial?.description || '');

  const [sourceMode, setSourceMode] = useState<'file' | 'url'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [uploadPercent, setUploadPercent] = useState<number>(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const availableBranches = useMemo(
    () => STREAMS_BY_YEAR[yearLevel] || ALL_STREAMS,
    [yearLevel]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage('يرجى إدخال عنوان الدرس أو المورد التعليمي.');
      return;
    }

    if (!isEdit) {
      if (sourceMode === 'file' && !selectedFile) {
        setErrorMessage('يرجى اختيار ملف فيديو أو PDF من جهازك.');
        return;
      }
      if (sourceMode === 'url' && (!videoUrl.trim() || !/^https?:\/\//i.test(videoUrl.trim()))) {
        setErrorMessage('يرجى إدخال رابط فيديو صحيح يبدأ بـ https:// أو http://.');
        return;
      }
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setUploadPercent(0);

    try {
      if (isEdit && initialMaterial) {
        const updated = await materialsService.updateMaterial(
          initialMaterial.id,
          {
            title: title.trim(),
            category,
            yearLevel: yearLevel.trim(),
            branch: branch.trim(),
            subjectName: subjectName.trim(),
            term: term.trim(),
            unit: unit.trim() || title.trim(),
            unitOrLesson: unit.trim() || title.trim(),
            playlist: unit.trim() || title.trim(),
            lesson: title.trim(),
            description: description.trim(),
          },
          { id: actor.id, role: actor.role }
        );
        onSuccess(updated);
        return;
      }

      if (sourceMode === 'file' && selectedFile) {
        const created = await materialsService.uploadMaterial(
          selectedFile,
          {
            title: title.trim(),
            type,
            category,
            branch: branch.trim(),
            subjectName: subjectName.trim(),
            unitOrLesson: unit.trim() || title.trim(),
            playlist: unit.trim() || title.trim(),
            description: description.trim(),
            yearLevel: yearLevel.trim(),
            term: term.trim(),
            unit: unit.trim() || title.trim(),
            lesson: title.trim(),
            isPaid: false,
            price: 0,
          },
          {
            id: actor.id,
            firstName: actor.name,
            lastName: '',
            phone: '',
            email: '',
            branch: branch.trim(),
            gender: 'boy',
            role: actor.role,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          (pct) => setUploadPercent(pct)
        );
        onSuccess(created);
      } else {
        const created = await materialsService.addVideoByUrl(
          {
            title: title.trim(),
            branch: branch.trim(),
            subjectName: subjectName.trim(),
            unitOrLesson: unit.trim() || title.trim(),
            videoUrl: videoUrl.trim(),
            category,
            description: description.trim(),
            yearLevel: yearLevel.trim(),
            term: term.trim(),
            unit: unit.trim() || title.trim(),
            lesson: title.trim(),
            isPaid: false,
            price: 0,
          },
          {
            id: actor.id,
            name: actor.name,
          }
        );
        onSuccess(created);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'تعذر إتمام العملية. يرجى التحقق من البيانات والمحاولة مجدداً.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="stf-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="stf-modal" onClick={(e) => e.stopPropagation()}>
        <div className="stf-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {isEdit ? <Edit3 size={18} strokeWidth={1.75} /> : <Upload size={18} strokeWidth={1.75} />}
            <h3 className="stf-section-title" style={{ margin: 0 }}>
              {isEdit ? 'تعديل بيانات المحتوى التعليمي' : 'نشر محتوى تعليمي جديد'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="stf-btn stf-btn-secondary stf-btn-sm"
            aria-label="إغلاق"
          >
            <X size={16} />
          </button>
        </div>

        {errorMessage && (
          <div className="stf-notice stf-notice-strong" role="alert">
            <AlertCircle size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="stf-form-group">
            <label className="stf-label" htmlFor="mat-title">
              عنوان الدرس أو المورد التعليمي
            </label>
            <input
              id="mat-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: الدرس الأول في الاهتلاكات ونقص القيمة"
              className="stf-input"
              required
            />
          </div>

          <div className="stf-grid-2 stf-form-group">
            <div>
              <label className="stf-label" htmlFor="mat-type">
                نوع الملف
              </label>
              <select
                id="mat-type"
                value={type}
                disabled={isEdit}
                onChange={(e) => {
                  const val = e.target.value as 'video' | 'pdf';
                  setType(val);
                  if (val === 'pdf') setSourceMode('file');
                }}
                className="stf-select"
              >
                <option value="video">فيديو تعليمي</option>
                <option value="pdf">ملف PDF</option>
              </select>
            </div>
            <div>
              <label className="stf-label" htmlFor="mat-category">
                التصنيف البيداغوجي
              </label>
              <select
                id="mat-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as MaterialCategory)}
                className="stf-select"
              >
                <option value="lesson">درس تعليمي</option>
                <option value="exercise">تمارين وموارد تعليمية</option>
              </select>
            </div>
          </div>

          <div className="stf-grid-2 stf-form-group">
            <div>
              <label className="stf-label" htmlFor="mat-year">
                المستوى التعليمي
              </label>
              <select
                id="mat-year"
                value={yearLevel}
                onChange={(e) => {
                  const nextYear = e.target.value;
                  setYearLevel(nextYear);
                  const nextBranches = STREAMS_BY_YEAR[nextYear] || ALL_STREAMS;
                  if (!isEdit && nextBranches.length > 0 && !nextBranches.includes(branch)) {
                    setBranch(nextBranches[0]);
                  }
                }}
                className="stf-select"
              >
                {YEAR_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="stf-label" htmlFor="mat-branch">
                الشعبة المستهدفة
              </label>
              <select
                id="mat-branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="stf-select"
              >
                {availableBranches.map((br) => (
                  <option key={br} value={br}>
                    {br}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="stf-grid-2 stf-form-group">
            <div>
              <label className="stf-label" htmlFor="mat-subject">
                المادة
              </label>
              <select
                id="mat-subject"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                className="stf-select"
              >
                {ALL_SUBJECTS.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="stf-label" htmlFor="mat-term">
                الفصل الدراسي
              </label>
              <select
                id="mat-term"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="stf-select"
              >
                {SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="stf-form-group">
            <label className="stf-label" htmlFor="mat-unit">
              الوحدة التعليمية أو المحور
            </label>
            <input
              id="mat-unit"
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="مثال: الوحدة الثانية (الاهتلاكات ونقص قيمة التثبيتات)"
              className="stf-input"
            />
          </div>

          {!isEdit && (
            <div className="stf-form-group">
              <label className="stf-label">مصدر المحتوى</label>
              {type === 'video' && (
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.65rem' }}>
                  <button
                    type="button"
                    onClick={() => setSourceMode('file')}
                    className={`stf-btn stf-btn-sm ${
                      sourceMode === 'file' ? 'stf-btn-primary' : 'stf-btn-secondary'
                    }`}
                  >
                    رفع ملف فيديو من الجهاز
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceMode('url')}
                    className={`stf-btn stf-btn-sm ${
                      sourceMode === 'url' ? 'stf-btn-primary' : 'stf-btn-secondary'
                    }`}
                  >
                    إدراج رابط فيديو
                  </button>
                </div>
              )}

              {sourceMode === 'file' ? (
                <div
                  style={{
                    border: '1px dashed #a3a3a3',
                    padding: '1.25rem',
                    borderRadius: '2px',
                    textAlign: 'center',
                  }}
                >
                  <input
                    type="file"
                    id="staff-material-file-input"
                    accept={
                      type === 'video'
                        ? 'video/mp4,video/webm,video/quicktime,video/x-matroska,.mp4,.webm,.mov,.mkv'
                        : 'application/pdf,.pdf'
                    }
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    style={{ display: 'none' }}
                  />
                  <label
                    htmlFor="staff-material-file-input"
                    className="stf-btn stf-btn-secondary stf-btn-sm"
                    style={{ cursor: 'pointer' }}
                  >
                    <Upload size={14} strokeWidth={1.75} />
                    <span>{selectedFile ? 'اختيار ملف آخر' : 'تحديد ملف من الجهاز'}</span>
                  </label>
                  {selectedFile ? (
                    <div style={{ marginTop: '0.6rem', fontSize: '0.85rem', fontWeight: 600 }}>
                      {selectedFile.name} ({formatFileSize(selectedFile.size)})
                    </div>
                  ) : (
                    <p className="stf-muted" style={{ marginTop: '0.5rem', fontSize: '0.78rem' }}>
                      {type === 'video'
                        ? 'الصيغ المدعومة: MP4, WebM, MOV'
                        : 'الصيغة المدعومة: PDF'}
                    </p>
                  )}
                </div>
              ) : (
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="stf-input"
                  dir="ltr"
                />
              )}

              {isSubmitting && sourceMode === 'file' && (
                <div style={{ marginTop: '0.75rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.8rem',
                      color: '#404040',
                    }}
                  >
                    <span>جاري رفع الملف إلى خادم المنصة...</span>
                    <span>{uploadPercent}%</span>
                  </div>
                  <div className="stf-progress-track">
                    <div className="stf-progress-fill" style={{ width: `${uploadPercent}%` }} />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="stf-form-group">
            <label className="stf-label" htmlFor="mat-desc">
              وصف مختصر (اختياري)
            </label>
            <textarea
              id="mat-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="محتوى الدرس أو الملاحظات الموجهة للتلاميذ..."
              className="stf-textarea"
            />
          </div>

          <div className="stf-notice" style={{ fontSize: '0.8125rem' }}>
            <CheckCircle2 size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              سيظهر هذا المحتوى مباشرة لتلاميذ <strong>{branch}</strong> في مادة{' '}
              <strong>{subjectName}</strong> ضمن <strong>{term}</strong> فور حفظه.
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="stf-btn stf-btn-secondary"
            >
              إلغاء
            </button>
            <button type="submit" disabled={isSubmitting} className="stf-btn stf-btn-primary">
              {isSubmitting
                ? isEdit
                  ? 'جاري حفظ التعديلات...'
                  : 'جاري النشر...'
                : isEdit
                ? 'حفظ التعديلات'
                : 'نشر في منصة التلاميذ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==============================================================================
// IN-PORTAL MEDIA PREVIEW MODAL (MONOCHROME CHROME)
// ==============================================================================
interface StaffMediaPreviewModalProps {
  material: TeacherMaterial;
  onClose: () => void;
}

const StaffMediaPreviewModal: React.FC<StaffMediaPreviewModalProps> = ({ material, onClose }) => {
  const [resolvedUrl, setResolvedUrl] = useState<string>(material.fileUrl || '');

  useEffect(() => {
    let active = true;
    materialsService.resolveFileUrl(material).then((url) => {
      if (active && url) setResolvedUrl(url);
    });
    return () => {
      active = false;
    };
  }, [material]);

  const ytEmbed = material.type === 'video' ? getYouTubeEmbedUrl(resolvedUrl) : null;

  return (
    <div className="stf-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="stf-modal stf-modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="stf-modal-header">
          <div>
            <h3 className="stf-section-title" style={{ margin: 0 }}>
              {material.title}
            </h3>
            <span className="stf-muted" style={{ fontSize: '0.8rem' }}>
              {material.subjectName} ({material.branch} / {material.term || 'الفصل الأول'})
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {resolvedUrl && (
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="stf-btn stf-btn-secondary stf-btn-sm"
              >
                <span>فتح في نافذة جديدة</span>
                <ExternalLink size={14} />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="stf-btn stf-btn-secondary stf-btn-sm"
              aria-label="إغلاق المعاينة"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {!resolvedUrl ? (
          <div className="stf-notice stf-notice-strong">
            <AlertCircle size={16} />
            <span>رابط الملف غير متوفر للمعاينة.</span>
          </div>
        ) : material.type === 'video' ? (
          ytEmbed ? (
            <div style={{ aspectRatio: '16 / 9', width: '100%', border: '1px solid #e5e5e5' }}>
              <iframe
                src={ytEmbed}
                title={material.title}
                style={{ width: '100%', height: '100%', border: 'none' }}
                allowFullScreen
              />
            </div>
          ) : (
            <video
              src={resolvedUrl}
              controls
              style={{
                width: '100%',
                maxHeight: '65vh',
                backgroundColor: '#000000',
                border: '1px solid #e5e5e5',
              }}
            />
          )
        ) : (
          <iframe
            src={resolvedUrl}
            title={material.title}
            style={{
              width: '100%',
              height: '70vh',
              border: '1px solid #e5e5e5',
              backgroundColor: '#ffffff',
            }}
          />
        )}
      </div>
    </div>
  );
};

// ==============================================================================
// ADMINISTRATION DASHBOARD COMPONENT (TEACHERS, PERMISSIONS & CONTENT)
// ==============================================================================
interface StaffAdminViewProps {
  onLogout: () => void;
}

const StaffAdminView: React.FC<StaffAdminViewProps> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<'teachers' | 'permissions' | 'materials' | 'system'>(
    'teachers'
  );
  const [teachers, setTeachers] = useState<TeacherAccount[]>([]);
  const [materials, setMaterials] = useState<TeacherMaterial[]>([]);
  const [enrollments, setEnrollments] = useState<CourseEnrollment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [teacherSearch, setTeacherSearch] = useState('');
  const [materialSearch, setMaterialSearch] = useState('');
  const [materialTeacherFilter, setMaterialTeacherFilter] = useState('ALL');
  const [copiedTeacherId, setCopiedTeacherId] = useState<string | null>(null);

  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherAccount | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<TeacherMaterial | null>(null);
  const [previewMaterial, setPreviewMaterial] = useState<TeacherMaterial | null>(null);

  const [backendHealth, setBackendHealth] = useState<{
    checked: boolean;
    reachable: boolean;
    materialsCount?: number;
  }>({ checked: false, reachable: false });

  const fetchAdminSnapshot = useCallback(async () => {
    const syncedTeachers = await teacherAuth.syncFromBackend();
    const mList = await materialsService.getAllMaterials();
    const currentEnrollments = courseEnrollmentService.getAllEnrollments();

    let healthState: { checked: boolean; reachable: boolean; materialsCount?: number } = {
      checked: true,
      reachable: false,
    };
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        healthState = {
          checked: true,
          reachable: true,
          materialsCount: json.materialsCount ?? mList.length,
        };
      }
    } catch {
      healthState = { checked: true, reachable: false };
    }

    return { syncedTeachers, mList, currentEnrollments, healthState };
  }, []);

  const loadData = useCallback(async () => {
    try {
      const snap = await fetchAdminSnapshot();
      setTeachers(snap.syncedTeachers);
      setMaterials(snap.mList);
      setEnrollments(snap.currentEnrollments);
      setBackendHealth(snap.healthState);
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [fetchAdminSnapshot]);

  useEffect(() => {
    let active = true;
    fetchAdminSnapshot()
      .then((snap) => {
        if (!active) return;
        setTeachers(snap.syncedTeachers);
        setMaterials(snap.mList);
        setEnrollments(snap.currentEnrollments);
        setBackendHealth(snap.healthState);
      })
      .catch((err) => console.error('Failed to load admin data:', err))
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const unsubMat = materialsService.subscribeToChanges(() => loadData());
    const unsubEnr = courseEnrollmentService.subscribe(() => {
      setEnrollments(courseEnrollmentService.getAllEnrollments());
    });
    return () => {
      active = false;
      unsubMat();
      unsubEnr();
    };
  }, [fetchAdminSnapshot, loadData]);

  const handleCopyCode = (id: string, code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedTeacherId(id);
    setTimeout(() => setCopiedTeacherId(null), 2000);
  };

  const handleDeleteTeacher = (t: TeacherAccount) => {
    if (!window.confirm(`هل أنت متأكد من حذف الأستاذ "${t.name}"؟`)) return;
    try {
      teacherAuth.deleteTeacher(t.id);
      setTeachers(teacherAuth.getAllTeachers());
      setStatusMessage(`تم حذف الأستاذ "${t.name}".`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'تعذر حذف الأستاذ.');
    }
  };

  const handleDeleteMaterial = async (id: string, title: string) => {
    if (!window.confirm(`تأكيد إداري: حذف "${title}" من منصة التلاميذ؟`)) return;
    try {
      await materialsService.deleteMaterial(id, { role: 'admin' });
      setStatusMessage(`تم حذف "${title}" بنجاح.`);
      await loadData();
    } catch {
      setStatusMessage('حدث خطأ أثناء حذف المحتوى.');
    }
  };

  const handleToggleEnrollmentPermission = (enr: CourseEnrollment) => {
    try {
      const updated = courseEnrollmentService.togglePaymentStatus(enr.id);
      setEnrollments((prev) => prev.map((e) => (e.id === enr.id ? updated : e)));
      setStatusMessage(
        updated.isPaid
          ? `تم تفعيل صلاحية الوصول للتلميذ "${enr.studentName}" في "${enr.courseTitle}".`
          : `تم تعليق صلاحية الوصول للتلميذ "${enr.studentName}" في "${enr.courseTitle}".`
      );
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'تعذر تحديث صلاحية الوصول.');
    }
  };

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.branch.toLowerCase().includes(q) ||
        t.code.includes(q)
    );
  }, [teachers, teacherSearch]);

  const filteredMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();
    return materials.filter((m) => {
      if (materialTeacherFilter !== 'ALL' && m.teacherId !== materialTeacherFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.teacherName.toLowerCase().includes(q) ||
        m.subjectName.toLowerCase().includes(q) ||
        m.branch.toLowerCase().includes(q)
      );
    });
  }, [materials, materialSearch, materialTeacherFilter]);

  return (
    <div className="staff-portal-root">
      <header className="stf-header">
        <div className="stf-container stf-header-inner">
          <div className="stf-brand">
            <span className="stf-brand-mark" aria-hidden="true">
              <ShieldCheck size={18} strokeWidth={1.75} />
            </span>
            <div>
              <h1 className="stf-brand-title">إدارة مدرسة جيل ابن باديس</h1>
              <span className="stf-brand-subtitle">إدارة الأساتذة، الصلاحيات، والمحتوى التعليمي</span>
            </div>
          </div>

          <div className="stf-header-actions">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="stf-btn stf-btn-secondary stf-btn-sm"
            >
              <span>معاينة منصة التلاميذ</span>
              <ExternalLink size={14} strokeWidth={1.75} />
            </a>
            <button
              type="button"
              onClick={onLogout}
              className="stf-btn stf-btn-secondary stf-btn-sm"
            >
              <LogOut size={14} strokeWidth={1.75} />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="stf-container" style={{ paddingBlock: '2rem 3.5rem' }}>
        <div className="stf-toolbar">
          <div className="stf-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'teachers'}
              onClick={() => setActiveTab('teachers')}
              className={`stf-tab-btn ${activeTab === 'teachers' ? 'is-active' : ''}`}
            >
              <Users size={15} strokeWidth={1.75} />
              <span>الأساتذة ورموز الدخول ({teachers.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'permissions'}
              onClick={() => setActiveTab('permissions')}
              className={`stf-tab-btn ${activeTab === 'permissions' ? 'is-active' : ''}`}
            >
              <KeyRound size={15} strokeWidth={1.75} />
              <span>صلاحيات الوصول ({enrollments.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'materials'}
              onClick={() => setActiveTab('materials')}
              className={`stf-tab-btn ${activeTab === 'materials' ? 'is-active' : ''}`}
            >
              <Layers size={15} strokeWidth={1.75} />
              <span>المحتوى التعليمي ({materials.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'system'}
              onClick={() => setActiveTab('system')}
              className={`stf-tab-btn ${activeTab === 'system' ? 'is-active' : ''}`}
            >
              <Database size={15} strokeWidth={1.75} />
              <span>حالة التكامل والتخزين</span>
            </button>
          </div>

          <button
            type="button"
            onClick={loadData}
            className="stf-btn stf-btn-secondary stf-btn-sm"
            title="تحديث البيانات"
          >
            <RefreshCw size={14} strokeWidth={1.75} />
            <span>تحديث</span>
          </button>
        </div>

        {statusMessage && (
          <div className="stf-notice stf-notice-strong" role="status">
            <CheckCircle2 size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
            <span style={{ flex: 1 }}>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="stf-btn stf-btn-ghost stf-btn-sm"
              aria-label="إغلاق التنبيه"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* TAB 1: TEACHERS MANAGEMENT */}
        {activeTab === 'teachers' && (
          <section>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
                marginBottom: '1.25rem',
              }}
            >
              <div style={{ position: 'relative', width: '100%', maxWidth: 300 }}>
                <input
                  type="search"
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="بحث عن أستاذ، مادة، أو رمز..."
                  className="stf-input"
                  style={{ paddingInlineStart: '2.1rem' }}
                />
                <Search
                  size={14}
                  strokeWidth={1.75}
                  style={{
                    position: 'absolute',
                    insetInlineStart: '0.7rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#737373',
                    pointerEvents: 'none',
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingTeacher(null);
                  setIsTeacherModalOpen(true);
                }}
                className="stf-btn stf-btn-primary stf-btn-sm"
              >
                <Plus size={14} strokeWidth={1.75} />
                <span>إضافة أستاذ جديد</span>
              </button>
            </div>

            <div className="stf-table-wrap">
              <table className="stf-table">
                <thead>
                  <tr>
                    <th>الأستاذ</th>
                    <th>المادة</th>
                    <th>الشعبة</th>
                    <th>رمز الدخول</th>
                    <th>المنشورات</th>
                    <th style={{ textAlign: 'center' }}>الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTeachers.map((t) => {
                    const count = materials.filter((m) => m.teacherId === t.id).length;
                    return (
                      <tr key={t.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{t.name}</div>
                          {(t.phone || t.email) && (
                            <div className="stf-muted" style={{ fontSize: '0.78rem' }}>
                              {t.phone || t.email}
                            </div>
                          )}
                        </td>
                        <td>{t.subject}</td>
                        <td style={{ color: '#404040' }}>{t.branch}</td>
                        <td>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                            <span
                              className="stf-badge stf-badge-solid"
                              dir="ltr"
                              style={{ letterSpacing: '0.12em' }}
                            >
                              {t.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyCode(t.id, t.code)}
                              className="stf-btn stf-btn-ghost stf-btn-sm"
                              title="نسخ رمز الدخول"
                              aria-label={`نسخ رمز ${t.name}`}
                            >
                              {copiedTeacherId === t.id ? <Check size={13} /> : <Copy size={13} />}
                            </button>
                          </div>
                        </td>
                        <td>{count}</td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTeacher(t);
                                setIsTeacherModalOpen(true);
                              }}
                              className="stf-btn stf-btn-secondary stf-btn-sm"
                              title="تعديل بيانات الأستاذ"
                              aria-label={`تعديل ${t.name}`}
                            >
                              <Edit3 size={14} strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTeacher(t)}
                              className="stf-btn stf-btn-secondary stf-btn-sm"
                              title="حذف الأستاذ"
                              aria-label={`حذف ${t.name}`}
                            >
                              <Trash2 size={14} strokeWidth={1.75} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 2: ACCESS PERMISSIONS */}
        {activeTab === 'permissions' && (
          <section>
            <div className="stf-card" style={{ marginBottom: '1.25rem' }}>
              <h2 className="stf-section-title">قواعد الصلاحيات المفعلة</h2>
              <p className="stf-prose">
                يملك كل أستاذ صلاحية إدارة الدروس والملفات التي ينشرها فقط، بينما تتحكم الإدارة في رموز الأساتذة، المحتوى المنشور، واعتماد صلاحيات التلاميذ للدورات المدفوعة.
              </p>
            </div>

            {enrollments.length === 0 ? (
              <div className="stf-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
                <p className="stf-muted">لا توجد طلبات تسجيل أو صلاحيات دورات مسجلة حالياً.</p>
              </div>
            ) : (
              <div className="stf-table-wrap">
                <table className="stf-table">
                  <thead>
                    <tr>
                      <th>التلميذ</th>
                      <th>الدورة / المادة</th>
                      <th>الأستاذ</th>
                      <th>الحالة</th>
                      <th style={{ textAlign: 'center' }}>تغيير الصلاحية</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrollments.map((enr) => (
                      <tr key={enr.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{enr.studentName}</div>
                          <div className="stf-muted" style={{ fontSize: '0.78rem' }}>
                            {enr.phone} {enr.branch ? `(${enr.branch})` : ''}
                          </div>
                        </td>
                        <td>
                          <div>{enr.courseTitle}</div>
                          <div className="stf-muted" style={{ fontSize: '0.78rem' }}>
                            {enr.subjectName || ''}
                          </div>
                        </td>
                        <td>{enr.teacherName || 'غير محدد'}</td>
                        <td>
                          <span className={`stf-badge ${enr.isPaid ? 'stf-badge-solid' : ''}`}>
                            {enr.isPaid ? 'مفعل' : 'قيد الانتظار'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleEnrollmentPermission(enr)}
                            className={`stf-btn stf-btn-sm ${
                              enr.isPaid ? 'stf-btn-secondary' : 'stf-btn-primary'
                            }`}
                          >
                            {enr.isPaid ? 'تعليق الوصول' : 'اعتماد الصلاحية'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 3: CONTENT MONITORING */}
        {activeTab === 'materials' && (
          <section>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                marginBottom: '1.25rem',
              }}
            >
              <div style={{ position: 'relative', width: '100%', maxWidth: 280 }}>
                <input
                  type="search"
                  value={materialSearch}
                  onChange={(e) => setMaterialSearch(e.target.value)}
                  placeholder="بحث في كل المواد المنشورة..."
                  className="stf-input"
                  style={{ paddingInlineStart: '2.1rem' }}
                />
                <Search
                  size={14}
                  strokeWidth={1.75}
                  style={{
                    position: 'absolute',
                    insetInlineStart: '0.7rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: '#737373',
                    pointerEvents: 'none',
                  }}
                />
              </div>

              <select
                value={materialTeacherFilter}
                onChange={(e) => setMaterialTeacherFilter(e.target.value)}
                className="stf-select"
                style={{ width: 'auto', minWidth: 200 }}
                aria-label="تصفية حسب الأستاذ"
              >
                <option value="ALL">جميع الأساتذة</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            {isLoading ? (
              <div className="stf-card" style={{ textAlign: 'center', padding: '3rem' }}>
                <p className="stf-muted">جاري تحميل المحتوى التعليمي...</p>
              </div>
            ) : filteredMaterials.length === 0 ? (
              <div className="stf-card" style={{ textAlign: 'center', padding: '3rem' }}>
                <p className="stf-muted">لا يوجد محتوى مطابق للعرض حالياً.</p>
              </div>
            ) : (
              <div className="stf-table-wrap">
                <table className="stf-table">
                  <thead>
                    <tr>
                      <th>النوع</th>
                      <th>العنوان</th>
                      <th>الأستاذ</th>
                      <th>المادة والشعبة</th>
                      <th>الفصل</th>
                      <th>تاريخ النشر</th>
                      <th style={{ textAlign: 'center' }}>الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMaterials.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <span className="stf-badge">
                            {m.type === 'video' ? (
                              <Video size={12} strokeWidth={1.75} />
                            ) : (
                              <FileText size={12} strokeWidth={1.75} />
                            )}
                            <span>{m.type === 'video' ? 'فيديو' : 'PDF'}</span>
                          </span>
                        </td>
                        <td style={{ fontWeight: 600 }}>{m.title}</td>
                        <td>{m.teacherName}</td>
                        <td>
                          <div>{m.subjectName}</div>
                          <div className="stf-muted" style={{ fontSize: '0.78rem' }}>
                            {m.branch}
                          </div>
                        </td>
                        <td>{m.term || 'الفصل الأول'}</td>
                        <td className="stf-muted" style={{ fontSize: '0.8rem' }}>
                          {new Date(m.createdAt).toLocaleDateString('ar-DZ')}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                            <button
                              type="button"
                              onClick={() => setPreviewMaterial(m)}
                              className="stf-btn stf-btn-secondary stf-btn-sm"
                              title="معاينة الملف"
                              aria-label={`معاينة ${m.title}`}
                            >
                              <Eye size={14} strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingMaterial(m)}
                              className="stf-btn stf-btn-secondary stf-btn-sm"
                              title="تعديل بيانات المحتوى"
                              aria-label={`تعديل ${m.title}`}
                            >
                              <Edit3 size={14} strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMaterial(m.id, m.title)}
                              className="stf-btn stf-btn-secondary stf-btn-sm"
                              title="حذف المحتوى"
                              aria-label={`حذف ${m.title}`}
                            >
                              <Trash2 size={14} strokeWidth={1.75} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* TAB 4: SYSTEM & STORAGE INTEGRATION */}
        {activeTab === 'system' && (
          <section className="stf-grid-2">
            <div className="stf-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <Database size={18} strokeWidth={1.75} />
                <h3 className="stf-section-title" style={{ margin: 0 }}>
                  خادم المنصة والتخزين المشترك
                </h3>
              </div>
              <p className="stf-prose" style={{ marginBottom: '1rem' }}>
                يحفظ خادم المنصة ملفات الفيديو وملفات PDF في المسار المشترك <code>/uploads/materials</code> مع قاعدة البيانات <code>db.json</code> لتكون متاحة فوراً على جميع الأجهزة المتصلة.
              </p>
              <div className="stf-notice" style={{ margin: 0 }}>
                <CheckCircle2 size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  {backendHealth.checked
                    ? backendHealth.reachable
                      ? `الخادم متصل ويعمل بشكل طبيعي (${backendHealth.materialsCount ?? materials.length} مادة مسجلة).`
                      : 'الخادم المحلي غير مستجيب حالياً؛ تحقق من تشغيل الخادم لضمان المزامنة عبر الأجهزة.'
                    : 'جاري فحص حالة الخادم...'}
                </span>
              </div>
            </div>

            <div className="stf-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <Cloud size={18} strokeWidth={1.75} />
                <h3 className="stf-section-title" style={{ margin: 0 }}>
                  المزامنة السحابية (Supabase)
                </h3>
              </div>
              <p className="stf-prose" style={{ marginBottom: '1rem' }}>
                تربط المنصة جدول <code>teacher_materials</code> وقنوات التحديث الفوري لعرض أي تعديل أو درس جديد في شاشة التلاميذ دون تكرار أو قواعد بيانات منفصلة.
              </p>
              <div className="stf-notice" style={{ margin: 0 }}>
                <CheckCircle2 size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  {isSupabaseConfigured()
                    ? 'إعدادات Supabase مهيأة في المشروع ومتصلة بمسار المزامنة.'
                    : 'إعدادات Supabase غير مهيأة؛ يتم الاعتماد على خادم المنصة والتخزين المحلي.'}
                </span>
              </div>
            </div>
          </section>
        )}
      </main>

      {isTeacherModalOpen && (
        <TeacherFormModal
          teacher={editingTeacher}
          onClose={() => {
            setIsTeacherModalOpen(false);
            setEditingTeacher(null);
          }}
          onSaved={(saved, isEditMode) => {
            setIsTeacherModalOpen(false);
            setEditingTeacher(null);
            setTeachers(teacherAuth.getAllTeachers());
            setStatusMessage(
              isEditMode
                ? `تم تحديث بيانات الأستاذ "${saved.name}".`
                : `تمت إضافة الأستاذ "${saved.name}" برمز الدخول ${saved.code}.`
            );
          }}
        />
      )}

      {editingMaterial && (
        <MaterialFormModal
          mode="edit"
          initialMaterial={editingMaterial}
          actor={{ id: editingMaterial.teacherId, name: editingMaterial.teacherName, role: 'admin' }}
          onClose={() => setEditingMaterial(null)}
          onSuccess={(updated) => {
            setEditingMaterial(null);
            setStatusMessage(`تم تحديث بيانات "${updated.title}".`);
            loadData();
          }}
        />
      )}

      {previewMaterial && (
        <StaffMediaPreviewModal
          material={previewMaterial}
          onClose={() => setPreviewMaterial(null)}
        />
      )}
    </div>
  );
};

// ==============================================================================
// SHARED TEACHER CREATE / EDIT MODAL (ADMIN)
// ==============================================================================
interface TeacherFormModalProps {
  teacher: TeacherAccount | null;
  onClose: () => void;
  onSaved: (teacher: TeacherAccount, isEditMode: boolean) => void;
}

const TeacherFormModal: React.FC<TeacherFormModalProps> = ({ teacher, onClose, onSaved }) => {
  const isEdit = Boolean(teacher);
  const [name, setName] = useState(teacher?.name || '');
  const [code, setCode] = useState(teacher?.code || '');
  const [subject, setSubject] = useState(teacher?.subject || ALL_SUBJECTS[0]);
  const [branch, setBranch] = useState(teacher?.branch || ALL_STREAMS[0]);
  const [phone, setPhone] = useState(teacher?.phone || '');
  const [email, setEmail] = useState(teacher?.email || '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      setError('يرجى إدخال اسم الأستاذ ورمز الدخول.');
      return;
    }

    try {
      if (isEdit && teacher) {
        const updated = teacherAuth.updateTeacher(teacher.id, {
          name: name.trim(),
          code: code.trim(),
          subject: subject.trim(),
          branch: branch.trim(),
          phone: phone.trim(),
          email: email.trim(),
        });
        onSaved(updated, true);
      } else {
        const created = teacherAuth.addTeacher({
          name: name.trim(),
          code: code.trim(),
          subject: subject.trim(),
          branch: branch.trim(),
          phone: phone.trim(),
          email: email.trim(),
        });
        onSaved(created, false);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ بيانات الأستاذ.');
    }
  };

  return (
    <div className="stf-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="stf-modal" onClick={(e) => e.stopPropagation()}>
        <div className="stf-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {isEdit ? <Edit3 size={18} strokeWidth={1.75} /> : <Plus size={18} strokeWidth={1.75} />}
            <h3 className="stf-section-title" style={{ margin: 0 }}>
              {isEdit ? 'تعديل بيانات الأستاذ' : 'إضافة أستاذ جديد'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="stf-btn stf-btn-secondary stf-btn-sm"
            aria-label="إغلاق"
          >
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="stf-notice stf-notice-strong" role="alert">
            <AlertCircle size={16} strokeWidth={1.75} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="stf-grid-2 stf-form-group">
            <div>
              <label className="stf-label" htmlFor="t-name">
                الاسم الكامل للأستاذ
              </label>
              <input
                id="t-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أحمد بوعلام"
                className="stf-input"
                required
              />
            </div>
            <div>
              <label className="stf-label" htmlFor="t-code">
                رمز الدخول
              </label>
              <input
                id="t-code"
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^0-9a-zA-Z]/g, ''))}
                placeholder="مثال: 5541"
                className="stf-input"
                dir="ltr"
                style={{ textAlign: 'center', letterSpacing: '0.18em', fontWeight: 600 }}
                required
              />
            </div>
          </div>

          <div className="stf-grid-2 stf-form-group">
            <div>
              <label className="stf-label" htmlFor="t-subject">
                المادة التعليمية
              </label>
              <select
                id="t-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="stf-select"
              >
                {ALL_SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="stf-label" htmlFor="t-branch">
                الشعبة الرئيسية
              </label>
              <select
                id="t-branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="stf-select"
              >
                {ALL_STREAMS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="stf-grid-2 stf-form-group">
            <div>
              <label className="stf-label" htmlFor="t-phone">
                رقم الهاتف (اختياري)
              </label>
              <input
                id="t-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="stf-input"
                dir="ltr"
              />
            </div>
            <div>
              <label className="stf-label" htmlFor="t-email">
                البريد الإلكتروني (اختياري)
              </label>
              <input
                id="t-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="stf-input"
                dir="ltr"
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem' }}>
            <button type="button" onClick={onClose} className="stf-btn stf-btn-secondary">
              إلغاء
            </button>
            <button type="submit" className="stf-btn stf-btn-primary">
              {isEdit ? 'حفظ التعديلات' : 'إضافة الأستاذ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

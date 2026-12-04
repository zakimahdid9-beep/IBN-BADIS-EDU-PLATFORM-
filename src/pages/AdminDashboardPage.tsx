import React, { useState, useEffect, useMemo } from 'react';
import { useI18n } from '../context/I18nContext';
import { Button } from '../components/common/Button';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { adminAuth } from '../services/adminAuth';
import { navigateTo } from '../routes/navigate';
import { teacherAuth, type TeacherAccount } from '../services/teacherAuth';
import {
  courseEnrollmentService,
  type CourseEnrollment,
} from '../services/courseEnrollmentService';
import { profileService } from '../services/profileService';
import {
  Users,
  GraduationCap,
  Plus,
  Trash2,
  Edit2,
  Save,
  X,
  Phone,
  Mail,
  Lock,
  Check,
  ChevronDown,
  ChevronUp,
  Atom,
  Binary,
  Scale,
  Calculator,
  TrendingUp,
  Feather,
  ScrollText,
  Languages,
  Globe,
  Copy,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Search,
  ShieldAlert,
} from 'lucide-react';

interface SubjectTeacherDefinition {
  id: string;
  subjectTitle: string;
  teacherTitle: string;
  icon: React.ComponentType<{ size?: number; style?: React.CSSProperties; className?: string }>;
  color: string;
  matcher: (enr: CourseEnrollment) => boolean;
}

// Strictly verified division of students across Subject & Teacher
const SUBJECT_TEACHER_DEFINITIONS: SubjectTeacherDefinition[] = [
  {
    id: 'physics_allaf',
    subjectTitle: 'الفيزياء',
    teacherTitle: 'الدكتور علاف حاتم',
    icon: Atom,
    color: '#38bdf8',
    matcher: (e) => {
      const t = (e.teacherName || '').toLowerCase();
      const s = (e.subjectName || '').toLowerCase();
      const c = (e.courseTitle || '').toLowerCase();
      return (
        t.includes('علاف') ||
        t.includes('علّاف') ||
        t.includes('حاتم') ||
        t.includes('allaf') ||
        s.includes('فيزيا') ||
        c.includes('فيزيا') ||
        c.includes('تحول كيميائي') ||
        c.includes('ميكانيك')
      );
    },
  },
  {
    id: 'math_salman',
    subjectTitle: 'الرياضيات',
    teacherTitle: 'الأستاذ سلمان جمال',
    icon: Binary,
    color: '#a855f7',
    matcher: (e) => {
      const t = (e.teacherName || '').toLowerCase();
      const s = (e.subjectName || '').toLowerCase();
      const c = (e.courseTitle || '').toLowerCase();
      const isSalima = t.includes('سليم') || t.includes('جربوع') || t.includes('djarboua');
      if (isSalima) return false;
      return (
        t.includes('سلمان') ||
        t.includes('جمال') ||
        t.includes('salman') ||
        ((s.includes('رياضيات') || c.includes('رياضيات') || c.includes('دوال') || c.includes('متتاليات')) &&
          !t.includes('صالح') &&
          !t.includes('يعقوب'))
      );
    },
  },
  {
    id: 'math_salima',
    subjectTitle: 'الرياضيات',
    teacherTitle: 'الأستاذة سليمة جربوعة',
    icon: Binary,
    color: '#ec4899',
    matcher: (e) => {
      const t = (e.teacherName || '').toLowerCase();
      return t.includes('سليم') || t.includes('جربوع') || t.includes('djarboua');
    },
  },
  {
    id: 'law_yacoub',
    subjectTitle: 'القانون',
    teacherTitle: 'الأستاذ صالح يعقوب',
    icon: Scale,
    color: '#f59e0b',
    matcher: (e) => {
      const s = (e.subjectName || '').toLowerCase();
      const c = (e.courseTitle || '').toLowerCase();
      return s.includes('قانون') || c.includes('قانون');
    },
  },
  {
    id: 'accounting_yacoub',
    subjectTitle: 'التسيير المحاسبي والمالي',
    teacherTitle: 'الأستاذ صالح يعقوب',
    icon: Calculator,
    color: '#10b981',
    matcher: (e) => {
      const t = (e.teacherName || '').toLowerCase();
      const s = (e.subjectName || '').toLowerCase();
      const c = (e.courseTitle || '').toLowerCase();
      const isLaw = s.includes('قانون') || c.includes('قانون');
      const isEcon = s.includes('اقتصاد') || c.includes('اقتصاد') || c.includes('مناجمنت');
      if (isLaw || isEcon) return false;
      return (
        s.includes('محاسب') ||
        s.includes('تسيير') ||
        c.includes('محاسب') ||
        c.includes('تسيير') ||
        c.includes('ميزانية') ||
        c.includes('اهتلاك') ||
        t.includes('صالح') ||
        t.includes('يعقوب')
      );
    },
  },
  {
    id: 'economics_yacoub',
    subjectTitle: 'الاقتصاد',
    teacherTitle: 'الأستاذ صالح يعقوب',
    icon: TrendingUp,
    color: '#eab308',
    matcher: (e) => {
      const s = (e.subjectName || '').toLowerCase();
      const c = (e.courseTitle || '').toLowerCase();
      return s.includes('اقتصاد') || c.includes('اقتصاد') || c.includes('مناجمنت');
    },
  },
  {
    id: 'philosophy_laroussi',
    subjectTitle: 'الفلسفة',
    teacherTitle: 'الأستاذ ولد لعروسي نذير',
    icon: Feather,
    color: '#8b5cf6',
    matcher: (e) => {
      const t = (e.teacherName || '').toLowerCase();
      const s = (e.subjectName || '').toLowerCase();
      const c = (e.courseTitle || '').toLowerCase();
      return (
        t.includes('عروس') ||
        t.includes('عراس') ||
        t.includes('نذير') ||
        t.includes('laroussi') ||
        s.includes('فلسف') ||
        c.includes('فلسف') ||
        c.includes('مقالة')
      );
    },
  },
  {
    id: 'arabic_said',
    subjectTitle: 'اللغة العربية',
    teacherTitle: 'الأستاذ صيد سمير',
    icon: ScrollText,
    color: '#06b6d4',
    matcher: (e) => {
      const t = (e.teacherName || '').toLowerCase();
      const s = (e.subjectName || '').toLowerCase();
      const c = (e.courseTitle || '').toLowerCase();
      return (
        t.includes('صيد') ||
        t.includes('سمير') ||
        t.includes('said') ||
        s.includes('عرب') ||
        c.includes('عرب') ||
        c.includes('بلاغة')
      );
    },
  },
  {
    id: 'french_daoudi',
    subjectTitle: 'اللغة الفرنسية',
    teacherTitle: 'الأستاذة داودي مريم',
    icon: Languages,
    color: '#6366f1',
    matcher: (e) => {
      const t = (e.teacherName || '').toLowerCase();
      const s = (e.subjectName || '').toLowerCase();
      const c = (e.courseTitle || '').toLowerCase();
      return (
        t.includes('داود') ||
        t.includes('مريم') ||
        t.includes('daoudi') ||
        s.includes('فرنس') ||
        c.includes('فرنس') ||
        s.includes('franc') ||
        c.includes('franc')
      );
    },
  },
  {
    id: 'english_deghim',
    subjectTitle: 'اللغة الإنجليزية',
    teacherTitle: 'الأستاذة دغيم',
    icon: Globe,
    color: '#14b8a6',
    matcher: (e) => {
      const t = (e.teacherName || '').toLowerCase();
      const s = (e.subjectName || '').toLowerCase();
      const c = (e.courseTitle || '').toLowerCase();
      return (
        t.includes('دغيم') ||
        t.includes('ضغيم') ||
        t.includes('deghim') ||
        s.includes('إنجليز') ||
        s.includes('انجليز') ||
        c.includes('إنجليز') ||
        c.includes('انجليز') ||
        s.includes('english')
      );
    },
  },
  {
    id: 'natural_sciences_abdelli',
    subjectTitle: 'العلوم الطبيعية',
    teacherTitle: 'الأستاذ عبدلي بشير',
    icon: Atom,
    color: '#059669',
    matcher: (e) => {
      const t = (e.teacherName || '').toLowerCase();
      const s = (e.subjectName || '').toLowerCase();
      const c = (e.courseTitle || '').toLowerCase();
      return (
        t.includes('عبدلي') ||
        t.includes('بشير') ||
        t.includes('abdelli') ||
        s.includes('طبيع') ||
        s.includes('علوم الطبيعة') ||
        s.includes('علوم طبيعية') ||
        c.includes('طبيع')
      );
    },
  },
];

const ALL_BRANCHES = [
  'شعبة علوم تجريبية (BAC)',
  'شعبة رياضيات (BAC)',
  'شعبة تقني رياضي (BAC)',
  'شعبة تسيير واقتصاد (BAC)',
  'شعبة آداب وفلسفة (BAC)',
  'شعبة لغات أجنبية (BAC)',
  'التعليم المتوسط — شهادة BEM',
];

const ALL_SUBJECTS = [
  'الفيزياء',
  'الرياضيات',
  'العلوم الطبيعية',
  'التسيير المحاسبي والمالي',
  'الاقتصاد',
  'القانون',
  'الفلسفة',
  'اللغة العربية',
  'اللغة الفرنسية',
  'اللغة الإنجليزية',
];

export const AdminDashboardPage: React.FC = () => {
  const { t, direction } = useI18n();

  // Admin Passcode Gate (Code: 1602) — Lockout after 2 failed attempts
  const [isCodeVerified, setIsCodeVerified] = useState<boolean>(() => adminAuth.isVerified());
  const [isGateLocked, setIsGateLocked] = useState<boolean>(() => adminAuth.isLocked());
  const [gateCode, setGateCode] = useState<string>('');
  const [gateError, setGateError] = useState<string | null>(() => {
    if (adminAuth.isLocked()) {
      return 'تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.';
    }
    return null;
  });

  // Tabs: only Students and Teachers
  const [activeTab, setActiveTab] = useState<'students' | 'teachers'>('students');

  // Enrolled Students list from real registrations
  const [enrollments, setEnrollments] = useState<CourseEnrollment[]>([]);
  const [registeredProfilesCount, setRegisteredProfilesCount] = useState<number>(0);

  // Search filter across students
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Accordion collapsed state for 10 sections (all expanded by default)
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Progressive loading limit per group
  const [groupPageLimits, setGroupPageLimits] = useState<Record<string, number>>({});

  // Teachers State
  const [teachers, setTeachers] = useState<TeacherAccount[]>(() => teacherAuth.getAllTeachers());
  const [isAddingTeacher, setIsAddingTeacher] = useState<boolean>(false);
  const [newTeacherForm, setNewTeacherForm] = useState({
    name: '',
    code: '',
    subject: 'الفيزياء',
    branch: 'شعبة علوم تجريبية (BAC)',
    phone: '',
    email: '',
  });

  // Edit Teacher State
  const [editingTeacher, setEditingTeacher] = useState<TeacherAccount | null>(null);
  const [editTeacherForm, setEditTeacherForm] = useState({
    name: '',
    code: '',
    subject: '',
    branch: '',
    phone: '',
    email: '',
  });

  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);

  // Purge all existing students (both real and mock) and subscribe to updates
  useEffect(() => {
    const purgeAndSync = async () => {
      try {
        await profileService.clearAllStudents();
        courseEnrollmentService.clearAllEnrollments();
      } catch {}
      setEnrollments([]);
      setRegisteredProfilesCount(0);
    };

    purgeAndSync();

    const loadData = async () => {
      const realEnrollments = courseEnrollmentService.getAllEnrollments();
      setEnrollments(realEnrollments);

      try {
        const profiles = await profileService.getAllStudents();
        setRegisteredProfilesCount(profiles.length);
      } catch {
        setRegisteredProfilesCount(0);
      }
    };

    const unsubscribe = courseEnrollmentService.subscribe(loadData);
    return () => unsubscribe();
  }, []);

  // Compute total registered students (combines unique real profiles and course enrollments)
  const totalRegisteredStudents = useMemo(() => {
    const studentIdentifiers = new Set<string>();
    for (const enr of enrollments) {
      if (enr.email) studentIdentifiers.add(enr.email.trim().toLowerCase());
      else if (enr.phone) studentIdentifiers.add(enr.phone.replace(/\s+/g, ''));
      else studentIdentifiers.add(enr.id);
    }
    // Return max between unique enrollments and registered platform profiles
    return Math.max(studentIdentifiers.size, registeredProfilesCount, enrollments.length);
  }, [enrollments, registeredProfilesCount]);

  // Group enrollments into the 10 Subject & Teacher categories
  const groupedStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const map = new Map<string, CourseEnrollment[]>();

    // Initialize all 10 groups
    for (const def of SUBJECT_TEACHER_DEFINITIONS) {
      map.set(def.id, []);
    }

    for (const enr of enrollments) {
      // Apply search query filter if typed
      if (query) {
        const matchSearch =
          enr.studentName.toLowerCase().includes(query) ||
          enr.phone.toLowerCase().includes(query) ||
          enr.email.toLowerCase().includes(query) ||
          enr.branch.toLowerCase().includes(query);
        if (!matchSearch) continue;
      }

      // Match into the correct definition
      let matched = false;
      for (const def of SUBJECT_TEACHER_DEFINITIONS) {
        if (def.matcher(enr)) {
          map.get(def.id)?.push(enr);
          matched = true;
          break;
        }
      }

      // Fallback: if not matched, place into first group or appropriate default
      if (!matched && SUBJECT_TEACHER_DEFINITIONS.length > 0) {
        map.get(SUBJECT_TEACHER_DEFINITIONS[0].id)?.push(enr);
      }
    }

    return map;
  }, [enrollments, searchQuery]);

  // Toggle Payment Status for a student's course enrollment
  const handleTogglePayment = (enrollmentId: string) => {
    try {
      const updated = courseEnrollmentService.togglePaymentStatus(enrollmentId);
      setEnrollments((prev) => prev.map((e) => (e.id === enrollmentId ? updated : e)));
    } catch (err) {
      console.error('Failed to toggle payment status:', err);
    }
  };

  // Delete all registered students completely
  const handleDeleteAllStudents = async () => {
    const confirmed = window.confirm(
      'هل أنت متأكد تماماً من رغبتك في حذف وإلغاء تسجيل جميع التلاميذ نهائياً؟ لن يمكن استرجاع هذه البيانات.'
    );
    if (!confirmed) return;

    try {
      await profileService.clearAllStudents();
      courseEnrollmentService.clearAllEnrollments();
      setEnrollments([]);
      setRegisteredProfilesCount(0);
    } catch (err) {
      console.error('Failed to delete all students:', err);
    }
  };

  // Delete single student enrollment and profile
  const handleDeleteSingleStudent = async (studentId: string) => {
    const confirmed = window.confirm('هل أنت متأكد من رغبتك في حذف هذا التلميذ نهائياً؟');
    if (!confirmed) return;

    try {
      courseEnrollmentService.deleteEnrollment(studentId);
      await profileService.deleteStudent(studentId);
      setEnrollments((prev) => prev.filter((e) => e.id !== studentId));
    } catch (err) {
      console.error('Failed to delete student:', err);
    }
  };

  // Toggle accordion group collapse
  const toggleGroupCollapse = (groupId: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  // Copy code helper
  const handleCopyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeKey(id);
    setTimeout(() => setCopiedCodeKey(null), 2500);
  };

  // Add Teacher
  const handleAddTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacherForm.name.trim() || !newTeacherForm.code.trim()) return;

    try {
      teacherAuth.addTeacher({
        name: newTeacherForm.name.trim(),
        code: newTeacherForm.code.trim(),
        subject: newTeacherForm.subject.trim(),
        branch: newTeacherForm.branch.trim(),
        phone: newTeacherForm.phone.trim(),
        email: newTeacherForm.email.trim(),
      });
      setTeachers(teacherAuth.getAllTeachers());
      setIsAddingTeacher(false);
      setNewTeacherForm({
        name: '',
        code: '',
        subject: 'الفيزياء',
        branch: 'شعبة علوم تجريبية (BAC)',
        phone: '',
        email: '',
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'فشل إضافة الأستاذ');
    }
  };

  // Open Edit Teacher Modal
  const handleOpenEditTeacher = (teacher: TeacherAccount) => {
    setEditingTeacher(teacher);
    setEditTeacherForm({
      name: teacher.name,
      code: teacher.code,
      subject: teacher.subject,
      branch: teacher.branch,
      phone: teacher.phone || '',
      email: teacher.email || '',
    });
  };

  // Save Teacher Edits
  const handleSaveTeacherEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher) return;

    try {
      teacherAuth.updateTeacher(editingTeacher.id, {
        name: editTeacherForm.name.trim(),
        code: editTeacherForm.code.trim(),
        subject: editTeacherForm.subject.trim(),
        branch: editTeacherForm.branch.trim(),
        phone: editTeacherForm.phone.trim(),
        email: editTeacherForm.email.trim(),
      });
      setTeachers(teacherAuth.getAllTeachers());
      setEditingTeacher(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'فشل تعديل بيانات الأستاذ');
    }
  };

  // Delete Teacher
  const handleDeleteTeacher = (teacher: TeacherAccount) => {
    if (confirm(`هل أنت متأكد من حذف الأستاذ «${teacher.name}» نهائيًا من المنصة؟`)) {
      try {
        teacherAuth.deleteTeacher(teacher.id);
        setTeachers(teacherAuth.getAllTeachers());
      } catch (err) {
        alert(err instanceof Error ? err.message : 'لا يمكن حذف هذا الأستاذ.');
      }
    }
  };

  // Admin Gate Verification Submit (Max 2 failed attempts)
  const handleGateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGateLocked) return;

    setGateError(null);
    const result = adminAuth.verifyCodeDetailed(gateCode.trim());

    if (result.success) {
      setIsCodeVerified(true);
      setGateError(null);
    } else {
      setGateCode('');
      if (result.isLocked) {
        setIsGateLocked(true);
        setGateError(result.error || 'تم قفل إمكانية كتابة الكود.');
      } else {
        setGateError(result.error || 'كود الإدارة غير صحيح، يرجى إعادة المحاولة.');
      }
    }
  };

  const formatArabicDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      if (isNaN(d.getTime())) return isoStr;
      return d.toLocaleDateString('ar-DZ', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return isoStr;
    }
  };

  const ArrowIcon = direction === 'rtl' ? ArrowLeft : ArrowRight;

  // Render Gate Passcode screen if not verified
  if (!isCodeVerified) {
    return (
      <div className="admin-page">
        <div className="container" style={{ maxWidth: 480, margin: '5rem auto 0' }}>
          <div className="admin-gate-card glass-card-gold" style={{ padding: '2.5rem 2rem', textAlign: 'center' }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 'var(--radius-xl)',
                background: isGateLocked ? 'rgba(239, 68, 68, 0.16)' : 'rgba(245, 158, 11, 0.15)',
                border: isGateLocked ? '2px solid rgba(239, 68, 68, 0.6)' : '2px solid var(--border-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isGateLocked ? '#ef4444' : 'var(--color-gold-400)',
                margin: '0 auto 1.5rem',
                boxShadow: isGateLocked ? '0 0 25px rgba(239, 68, 68, 0.35)' : undefined,
              }}
            >
              <Lock size={32} />
            </div>

            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.5rem' }}>
              لوحة تحكم إدارة المنصة التعليمية جيل ابن باديس
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
              {isGateLocked
                ? 'تم تعليق الإدخال في هذه الجلسة.'
                : 'يرجى إدخال الكود السري المعتمد للإدارة للوصول إلى لوحة التحكم'}
            </p>

            <form onSubmit={handleGateSubmit}>
              {gateError && (
                <div
                  style={{
                    background: isGateLocked
                      ? 'rgba(239, 68, 68, 0.16)'
                      : 'rgba(239, 68, 68, 0.12)',
                    border: isGateLocked
                      ? '1px solid rgba(239, 68, 68, 0.5)'
                      : '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#fca5a5',
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '1.25rem',
                    fontSize: '0.875rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    textAlign: 'right',
                  }}
                  role="alert"
                >
                  {isGateLocked ? (
                    <Lock size={18} style={{ flexShrink: 0, color: '#ef4444' }} />
                  ) : (
                    <ShieldAlert size={18} style={{ flexShrink: 0 }} />
                  )}
                  <span style={{ fontSize: '0.85rem', lineHeight: 1.5, fontWeight: 600 }}>{gateError}</span>
                </div>
              )}

              <div style={{ marginBottom: '1.5rem' }}>
                <input
                  type="password"
                  required
                  autoFocus={!isGateLocked}
                  disabled={isGateLocked}
                  readOnly={isGateLocked}
                  value={gateCode}
                  onChange={(e) => {
                    if (isGateLocked) return;
                    setGateCode(e.target.value.replace(/[^0-9]/g, ''));
                  }}
                  placeholder={isGateLocked ? 'تم قفل الإدخال نهائياً' : 'أدخل كود الإدارة السري'}
                  style={{
                    width: '100%',
                    padding: '0.85rem 1rem',
                    textAlign: 'center',
                    fontSize: isGateLocked ? '1rem' : '1.15rem',
                    letterSpacing: isGateLocked ? 'normal' : '0.2rem',
                    borderRadius: 'var(--radius-lg)',
                    border: isGateLocked ? '1px solid rgba(239, 68, 68, 0.5)' : '1px solid var(--border-medium)',
                    background: isGateLocked ? 'rgba(239, 68, 68, 0.08)' : 'var(--bg-surface-elevated)',
                    color: isGateLocked ? '#f87171' : 'var(--text-primary)',
                    cursor: isGateLocked ? 'not-allowed' : 'text',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <Button type="submit" variant="gold" size="lg" disabled={isGateLocked || !gateCode}>
                  <span>{isGateLocked ? 'الإدخال مقفل' : 'دخول لوحة التحكم'}</span>
                  {isGateLocked ? <Lock size={18} /> : <ArrowIcon size={18} />}
                </Button>
                <Button
                  type="button"
                  variant="glass"
                  size="md"
                  onClick={() => {
                    adminAuth.resetLockout();
                    navigateTo('/');
                  }}
                >
                  العودة للصفحة الرئيسية
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="container admin-container">
        <Breadcrumb items={[{ label: t.auth.adminDashboard, isCurrent: true }]} />

        {/* Top Header Card */}
        <div className="admin-header-card glass-card">
          <div className="admin-header-left">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <div className="admin-badge">
                <ShieldCheck size={16} />
                <span>لوحة تحكم الإدارة</span>
              </div>
            </div>

            <h1 className="admin-title">لوحة تحكم إدارة المنصة التعليمية جيل ابن باديس</h1>
            <p className="admin-subtitle">
              عرض شامل لجميع التلاميذ المسجلين في المنصة بجميع معلوماتهم المدخلة
            </p>
          </div>
        </div>

        {/* Statistics: Total Registered Students Only */}
        <div className="admin-stats-summary-grid" style={{ marginBottom: '2rem' }}>
          <div className="admin-stat-card glass-card" style={{ maxWidth: 360 }}>
            <div
              className="admin-stat-icon-wrap"
              style={{ background: 'rgba(124, 58, 237, 0.18)', color: 'var(--color-primary-300)' }}
            >
              <Users size={24} />
            </div>
            <div className="admin-stat-info">
              <span className="admin-stat-value">{totalRegisteredStudents}</span>
              <span className="admin-stat-label">إجمالي التلاميذ المسجلين</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="admin-tabs-bar">
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'students' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('students')}
          >
            <Users size={18} />
            <span>قاعدة بيانات التلاميذ</span>
            <span className="tab-count-badge">{totalRegisteredStudents}</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'teachers' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('teachers')}
          >
            <GraduationCap size={18} />
            <span>أساتذة المنصة</span>
            <span className="tab-count-badge">{teachers.length}</span>
          </button>
        </div>

        {/* =========================================================================
            TAB 1: STUDENTS DIVIDED BY SUBJECT & TEACHER
            ========================================================================= */}
        {activeTab === 'students' && (
          <div className="admin-tab-content">
            {/* Search Input */}
            <div
              className="admin-filter-bar glass-card"
              style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.75rem', padding: '1rem 1.25rem' }}
            >
              <div style={{ position: 'relative', flex: 1 }}>
                <Search
                  size={18}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    insetInlineStart: '1rem',
                    color: 'var(--text-muted)',
                  }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="البحث بالاسم، رقم الهاتف، أو البريد الإلكتروني..."
                  className="form-input"
                  style={{
                    width: '100%',
                    paddingInlineStart: '2.75rem',
                    borderRadius: 'var(--radius-lg)',
                  }}
                />
              </div>

              {searchQuery && (
                <button
                  type="button"
                  className="btn btn-glass btn-sm"
                  onClick={() => setSearchQuery('')}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  <X size={14} />
                  <span>مسح البحث</span>
                </button>
              )}

              {totalRegisteredStudents > 0 && (
                <button
                  type="button"
                  onClick={handleDeleteAllStudents}
                  className="btn btn-sm"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    color: '#f87171',
                    fontWeight: 700,
                    fontSize: '0.8125rem',
                    padding: '0.5rem 1rem',
                    borderRadius: 'var(--radius-lg)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                  title="حذف جميع التلاميذ المسجلين نهائياً"
                >
                  <Trash2 size={15} />
                  <span>حذف جميع التلاميذ ({totalRegisteredStudents})</span>
                </button>
              )}
            </div>

            {/* 10 Subject & Teacher Divisions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {SUBJECT_TEACHER_DEFINITIONS.map((def) => {
                const list = groupedStudents.get(def.id) || [];
                const currentLimit = groupPageLimits[def.id] || 15;
                const visibleList = list.slice(0, currentLimit);
                const isCollapsed = collapsedGroups[def.id] || false;
                const IconComponent = def.icon;

                return (
                  <div
                    key={def.id}
                    className="glass-card"
                    style={{
                      borderRadius: 'var(--radius-xl)',
                      border: '1px solid var(--border-medium)',
                      overflow: 'hidden',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    {/* Subject & Teacher Header Card */}
                    <div
                      onClick={() => toggleGroupCollapse(def.id)}
                      style={{
                        padding: '1.25rem 1.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        background: 'rgba(255, 255, 255, 0.02)',
                        borderBottom: isCollapsed ? 'none' : '1px solid var(--border-subtle)',
                        userSelect: 'none',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 'var(--radius-lg)',
                            background: `${def.color}18`,
                            border: `1.5px solid ${def.color}40`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: def.color,
                            flexShrink: 0,
                          }}
                        >
                          <IconComponent size={22} />
                        </div>

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                              {def.subjectTitle} — {def.teacherTitle}
                            </h3>
                            <span
                              style={{
                                padding: '0.2rem 0.65rem',
                                borderRadius: 'var(--radius-full)',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                background: list.length > 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.08)',
                                color: list.length > 0 ? '#10b981' : 'var(--text-muted)',
                                border: list.length > 0 ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border-subtle)',
                              }}
                            >
                              {list.length} تلميذ
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
                        {isCollapsed ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
                      </div>
                    </div>

                    {/* Students List Table */}
                    {!isCollapsed && (
                      <div style={{ padding: '0' }}>
                        {list.length === 0 ? (
                          <div
                            style={{
                              padding: '2.5rem 1.5rem',
                              textAlign: 'center',
                              color: 'var(--text-muted)',
                              fontSize: '0.9rem',
                            }}
                          >
                            لا يوجد تلاميذ مسجلون في هذه المادة بعد.
                          </div>
                        ) : (
                          <div className="admin-table-wrap" style={{ border: 'none', borderRadius: 0 }}>
                            <table className="admin-table">
                              <thead>
                                <tr>
                                  <th>الاسم</th>
                                  <th>الشعبة</th>
                                  <th>رقم الهاتف</th>
                                  <th>البريد الإلكتروني</th>
                                  <th>تاريخ التسجيل</th>
                                  <th style={{ textAlign: 'center' }}>دفع حقوق الدورة</th>
                                  <th style={{ textAlign: 'center', width: 60 }}>حذف</th>
                                </tr>
                              </thead>
                              <tbody>
                                {visibleList.map((student) => (
                                  <tr key={student.id}>
                                    {/* Name */}
                                    <td>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                        <div
                                          style={{
                                            width: 34,
                                            height: 34,
                                            borderRadius: 'var(--radius-full)',
                                            background: 'rgba(124, 58, 237, 0.2)',
                                            color: 'var(--color-primary-300)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontWeight: 800,
                                            fontSize: '0.85rem',
                                            flexShrink: 0,
                                          }}
                                        >
                                          {student.studentName.charAt(0) || 'ت'}
                                        </div>
                                        <div>
                                          <strong style={{ color: 'var(--text-primary)', display: 'block' }}>
                                            {student.studentName}
                                          </strong>
                                          {student.courseTitle && (
                                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                              {student.courseTitle}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </td>

                                    {/* Branch */}
                                    <td>
                                      <span
                                        style={{
                                          padding: '0.25rem 0.65rem',
                                          borderRadius: 'var(--radius-md)',
                                          background: 'rgba(255, 255, 255, 0.06)',
                                          fontSize: '0.8125rem',
                                          color: 'var(--text-secondary)',
                                          border: '1px solid var(--border-subtle)',
                                        }}
                                      >
                                        {student.branch}
                                      </span>
                                    </td>

                                    {/* Phone */}
                                    <td>
                                      <a
                                        href={`tel:${student.phone}`}
                                        style={{
                                          color: 'var(--color-gold-400)',
                                          textDecoration: 'none',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '0.35rem',
                                          fontSize: '0.875rem',
                                          direction: 'ltr',
                                        }}
                                      >
                                        <Phone size={13} />
                                        <span>{student.phone}</span>
                                      </a>
                                    </td>

                                    {/* Email */}
                                    <td>
                                      <a
                                        href={`mailto:${student.email}`}
                                        style={{
                                          color: 'var(--text-secondary)',
                                          textDecoration: 'none',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '0.35rem',
                                          fontSize: '0.875rem',
                                          direction: 'ltr',
                                        }}
                                      >
                                        <Mail size={13} />
                                        <span>{student.email}</span>
                                      </a>
                                    </td>

                                    {/* Registration Date */}
                                    <td>
                                      <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                                        {formatArabicDate(student.createdAt)}
                                      </span>
                                    </td>

                                    {/* Course Payment Status (Toggleable by Admin) */}
                                    <td style={{ textAlign: 'center' }}>
                                      {student.isPaid ? (
                                        <button
                                          type="button"
                                          onClick={() => handleTogglePayment(student.id)}
                                          title="انقر لتغيير الحالة إلى «لم يتم الدفع بعد» وقفل الدورة"
                                          style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.4rem',
                                            padding: '0.4rem 0.85rem',
                                            borderRadius: 'var(--radius-full)',
                                            border: '1px solid rgba(16, 185, 129, 0.4)',
                                            background: 'rgba(16, 185, 129, 0.15)',
                                            color: '#10b981',
                                            fontWeight: 700,
                                            fontSize: '0.8125rem',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s ease',
                                          }}
                                        >
                                          <Check size={14} />
                                          <span>تم الدفع</span>
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handleTogglePayment(student.id)}
                                          title="انقر لتفعيل الدورة وتغيير الحالة إلى «تم الدفع»"
                                          style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '0.4rem',
                                            padding: '0.4rem 0.85rem',
                                            borderRadius: 'var(--radius-full)',
                                            border: '1px solid rgba(245, 158, 11, 0.4)',
                                            background: 'rgba(245, 158, 11, 0.15)',
                                            color: '#f59e0b',
                                            fontWeight: 700,
                                            fontSize: '0.8125rem',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s ease',
                                          }}
                                        >
                                          <Lock size={14} />
                                          <span>لم يتم الدفع بعد</span>
                                        </button>
                                      )}
                                    </td>

                                    {/* Delete Action */}
                                    <td style={{ textAlign: 'center' }}>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteSingleStudent(student.id)}
                                        title="حذف هذا التلميذ نهائياً"
                                        style={{
                                          background: 'rgba(239, 68, 68, 0.12)',
                                          border: '1px solid rgba(239, 68, 68, 0.35)',
                                          color: '#f87171',
                                          padding: '0.4rem 0.55rem',
                                          borderRadius: 'var(--radius-md)',
                                          cursor: 'pointer',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          transition: 'all 0.2s ease',
                                        }}
                                      >
                                        <Trash2 size={15} />
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>

                            {/* Progressive Loading: Load More Students */}
                            {list.length > currentLimit && (
                              <div
                                style={{
                                  padding: '1rem',
                                  textAlign: 'center',
                                  background: 'rgba(255, 255, 255, 0.02)',
                                  borderTop: '1px solid var(--border-subtle)',
                                }}
                              >
                                <button
                                  type="button"
                                  className="btn btn-glass btn-sm"
                                  onClick={() =>
                                    setGroupPageLimits((prev) => ({
                                      ...prev,
                                      [def.id]: (prev[def.id] || 15) + 15,
                                    }))
                                  }
                                >
                                  عرض المزيد من التلاميذ ({list.length - currentLimit} متبقين)
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 2: TEACHERS («أساتذة المنصة»)
            ========================================================================= */}
        {activeTab === 'teachers' && (
          <div className="admin-tab-content">
            <div
              className="admin-curriculum-header glass-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '1rem',
                padding: '1.5rem',
                marginBottom: '1.75rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  <GraduationCap size={22} style={{ color: 'var(--color-gold-400)' }} />
                  <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1.25rem' }}>أساتذة المنصة</h3>
                </div>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                  قائمة الأساتذة المعتمدين في المنصة التعليمية جيل ابن باديس
                </p>
              </div>

              <Button
                type="button"
                variant="gold"
                size="md"
                leftIcon={<Plus size={18} />}
                onClick={() => setIsAddingTeacher(true)}
              >
                + إضافة أستاذ جديد
              </Button>
            </div>

            {/* Teachers Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                gap: '1.25rem',
              }}
            >
              {teachers.map((teacher) => (
                <div
                  key={teacher.id}
                  className="glass-card-gold"
                  style={{
                    padding: '1.5rem',
                    borderRadius: 'var(--radius-xl)',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    border: '1px solid var(--border-medium)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                      <div
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: 'var(--radius-lg)',
                          background: 'rgba(245, 158, 11, 0.18)',
                          border: '2px solid var(--border-gold)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--color-gold-400)',
                          flexShrink: 0,
                        }}
                      >
                        <GraduationCap size={24} />
                      </div>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                          {teacher.name}
                        </h4>
                        <span style={{ fontSize: '0.8rem', color: 'var(--color-gold-400)', fontWeight: 600 }}>
                          {teacher.subject}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenEditTeacher(teacher)}
                      style={{
                        background: 'rgba(124, 58, 237, 0.15)',
                        border: '1px solid rgba(124, 58, 237, 0.35)',
                        color: 'var(--color-primary-300)',
                        borderRadius: 'var(--radius-md)',
                        padding: '0.4rem 0.75rem',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <Edit2 size={13} />
                      <span>تعديل</span>
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.65rem',
                      paddingTop: '0.85rem',
                      borderTop: '1px solid var(--border-subtle)',
                      fontSize: '0.875rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>كود الدخول:</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <code
                          style={{
                            background: 'rgba(0, 0, 0, 0.35)',
                            padding: '0.2rem 0.55rem',
                            borderRadius: 'var(--radius-sm)',
                            color: 'var(--color-gold-400)',
                            fontWeight: 800,
                            letterSpacing: '0.05rem',
                          }}
                        >
                          {teacher.code}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(teacher.code, teacher.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: copiedCodeKey === teacher.id ? '#10b981' : 'var(--text-muted)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                          title="نسخ الكود"
                        >
                          {copiedCodeKey === teacher.id ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>الشعبة:</span>
                      <strong style={{ color: 'var(--text-primary)', fontSize: '0.8125rem' }}>{teacher.branch}</strong>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>رقم الهاتف:</span>
                      <span dir="ltr" style={{ color: 'var(--text-primary)' }}>{teacher.phone || '-'}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>البريد الإلكتروني:</span>
                      <span dir="ltr" style={{ color: 'var(--text-primary)', fontSize: '0.8125rem' }}>
                        {teacher.email || '-'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => handleDeleteTeacher(teacher)}
                        style={{
                          background: 'rgba(239, 68, 68, 0.1)',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          color: '#ef4444',
                          borderRadius: 'var(--radius-md)',
                          padding: '0.35rem 0.75rem',
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                        }}
                      >
                        <Trash2 size={13} />
                        <span>حذف الأستاذ</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          MODAL: ADD TEACHER (WITHOUT 'اختياري' IN PHONE & EMAIL)
          ========================================================================= */}
      {isAddingTeacher && (
        <div
          className="student-dossier-overlay"
          onClick={() => setIsAddingTeacher(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="student-dossier-card glass-card-gold"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 580 }}
          >
            <div className="dossier-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(245, 158, 11, 0.16)',
                    border: '1px solid var(--border-gold)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--color-gold-400)',
                  }}
                >
                  <GraduationCap size={24} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>إضافة أستاذ جديد</h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    تسجيل أستاذ جديد في المنصة التعليمية جيل ابن باديس
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setIsAddingTeacher(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddTeacher} style={{ marginTop: '1.25rem' }}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">الاسم واللقب*</label>
                  <input
                    type="text"
                    required
                    value={newTeacherForm.name}
                    onChange={(e) => setNewTeacherForm({ ...newTeacherForm, name: e.target.value })}
                    placeholder="مثال: الأستاذ كمال بلقاسم"
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">كود الدخول (Passcode)*</label>
                  <input
                    type="text"
                    required
                    value={newTeacherForm.code}
                    onChange={(e) => setNewTeacherForm({ ...newTeacherForm, code: e.target.value })}
                    placeholder="مثال: 5520"
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">المادة*</label>
                  <select
                    value={newTeacherForm.subject}
                    onChange={(e) => setNewTeacherForm({ ...newTeacherForm, subject: e.target.value })}
                    className="form-input"
                  >
                    {ALL_SUBJECTS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">الشعبة*</label>
                  <select
                    value={newTeacherForm.branch}
                    onChange={(e) => setNewTeacherForm({ ...newTeacherForm, branch: e.target.value })}
                    className="form-input"
                  >
                    {ALL_BRANCHES.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Notice: Without "اختياري" */}
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">رقم الهاتف</label>
                  <input
                    type="tel"
                    value={newTeacherForm.phone}
                    onChange={(e) => setNewTeacherForm({ ...newTeacherForm, phone: e.target.value })}
                    placeholder="06XXXXXXXX"
                    className="form-input"
                    dir="ltr"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">البريد الإلكتروني</label>
                  <input
                    type="email"
                    value={newTeacherForm.email}
                    onChange={(e) => setNewTeacherForm({ ...newTeacherForm, email: e.target.value })}
                    placeholder="teacher@ibnbadis.dz"
                    className="form-input"
                    dir="ltr"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
                <Button type="button" variant="glass" size="md" onClick={() => setIsAddingTeacher(false)}>
                  إلغاء
                </Button>
                <Button type="submit" variant="gold" size="md" leftIcon={<Save size={16} />}>
                  حفظ واعتماد الأستاذ
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: EDIT TEACHER
          ========================================================================= */}
      {editingTeacher && (
        <div
          className="student-dossier-overlay"
          onClick={() => setEditingTeacher(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="student-dossier-card glass-card-gold"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 580 }}
          >
            <div className="dossier-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(124, 58, 237, 0.16)',
                    border: '1px solid rgba(124, 58, 237, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--color-primary-300)',
                  }}
                >
                  <Edit2 size={22} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                    تعديل بيانات الأستاذ: {editingTeacher.name}
                  </h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    تحديث معلومات الأستاذ والكود والشعبة
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="admin-modal-close-btn"
                onClick={() => setEditingTeacher(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTeacherEdit} style={{ marginTop: '1.25rem' }}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">الاسم الكامل*</label>
                  <input
                    type="text"
                    required
                    value={editTeacherForm.name}
                    onChange={(e) => setEditTeacherForm({ ...editTeacherForm, name: e.target.value })}
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">كود الدخول (Passcode)*</label>
                  <input
                    type="text"
                    required
                    value={editTeacherForm.code}
                    onChange={(e) => setEditTeacherForm({ ...editTeacherForm, code: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">المادة*</label>
                  <select
                    value={editTeacherForm.subject}
                    onChange={(e) => setEditTeacherForm({ ...editTeacherForm, subject: e.target.value })}
                    className="form-input"
                  >
                    {ALL_SUBJECTS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">الشعبة*</label>
                  <select
                    value={editTeacherForm.branch}
                    onChange={(e) => setEditTeacherForm({ ...editTeacherForm, branch: e.target.value })}
                    className="form-input"
                  >
                    {ALL_BRANCHES.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">رقم الهاتف</label>
                  <input
                    type="tel"
                    value={editTeacherForm.phone}
                    onChange={(e) => setEditTeacherForm({ ...editTeacherForm, phone: e.target.value })}
                    className="form-input"
                    dir="ltr"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">البريد الإلكتروني</label>
                  <input
                    type="email"
                    value={editTeacherForm.email}
                    onChange={(e) => setEditTeacherForm({ ...editTeacherForm, email: e.target.value })}
                    className="form-input"
                    dir="ltr"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
                <Button type="button" variant="glass" size="md" onClick={() => setEditingTeacher(null)}>
                  إلغاء
                </Button>
                <Button type="submit" variant="primary-glow" size="md" leftIcon={<Save size={16} />}>
                  حفظ التعديلات
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

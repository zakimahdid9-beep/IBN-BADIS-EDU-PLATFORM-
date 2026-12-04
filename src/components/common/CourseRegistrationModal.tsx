import React, { useState, useEffect } from 'react';
import type { TeacherMaterial } from '../../types/material';
import {
  courseEnrollmentService,
  type StudentGender,
} from '../../services/courseEnrollmentService';
import { profileService } from '../../services/profileService';
import { Button } from './Button';
import { X, CheckCircle, Sparkles } from 'lucide-react';

export interface CourseRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  material?: TeacherMaterial | null;
  subjectName?: string;
  termName?: string;
  branchName?: string;
  onSuccess?: () => void;
}

const ALL_SECONDARY_BRANCHES = [
  'شعبة علوم تجريبية (BAC)',
  'شعبة رياضيات (BAC)',
  'شعبة تقني رياضي (BAC)',
  'شعبة تسيير واقتصاد (BAC)',
  'شعبة آداب وفلسفة (BAC)',
  'شعبة لغات أجنبية (BAC)',
];

export const CourseRegistrationModal: React.FC<CourseRegistrationModalProps> = ({
  isOpen,
  onClose,
  material,
  subjectName,
  termName,
  branchName,
  onSuccess,
}) => {
  const [gender, setGender] = useState<StudentGender>('male');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [branch, setBranch] = useState(ALL_SECONDARY_BRANCHES[0]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync initial branch from prop if provided
  useEffect(() => {
    if (branchName) {
      const matched = ALL_SECONDARY_BRANCHES.find((b) => b.includes(branchName) || branchName.includes(b));
      if (matched) {
        setBranch(matched);
      } else {
        setBranch(branchName);
      }
    } else if (material?.branch) {
      setBranch(material.branch);
    }
  }, [branchName, material]);

  if (!isOpen) return null;

  const currentSubject = subjectName || material?.subjectName || 'المادة الدراسية';
  const currentTerm = termName || material?.term || 'الفصل الدراسي';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      setError('يرجى إدخال الاسم واللقب.');
      return;
    }
    if (!email.trim()) {
      setError('يرجى إدخال البريد الإلكتروني.');
      return;
    }
    if (!phone.trim()) {
      setError('يرجى إدخال رقم الهاتف.');
      return;
    }
    if (!branch.trim()) {
      setError('يرجى اختيار الشعبة الدراسية.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const parts = fullName.trim().split(/\s+/);
      const firstName = parts[0] || fullName.trim();
      const lastName = parts.slice(1).join(' ') || '';

      const courseId = material?.id || `term-${currentTerm}-${currentSubject}-${Date.now()}`;
      const courseTitle = material?.title || `تسجيل في ${currentSubject} — ${currentTerm}`;
      const courseTeacher = material?.teacherName || '';

      // 1. Save enrollment in courseEnrollmentService (persists locally and syncs to /api/enrollments)
      courseEnrollmentService.registerCourse({
        firstName,
        lastName,
        gender,
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        branch: branch.trim(),
        courseId,
        courseTitle,
        courseType: material?.type || 'video',
        teacherName: courseTeacher,
        subjectName: currentSubject,
        amount: material?.price || 2000,
        paymentMethod: 'baridimob',
        receiptNumber: '',
        notes: `تسجيل عبر خانة ${currentTerm}`,
      });

      // 2. Also register student in real profile service if needed
      try {
        await profileService.createProfile({
          firstName,
          lastName,
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          branch: branch.trim(),
          gender: gender === 'male' ? 'boy' : 'girl',
          role: 'student',
        });
      } catch {
        // Already registered or offline, enrollment is primary
      }

      setIsSuccess(true);
      if (onSuccess) onSuccess();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ التسجيل، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleModalClose = () => {
    setIsSuccess(false);
    setError(null);
    onClose();
  };

  return (
    <div
      className="admin-code-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={handleModalClose}
      style={{ zIndex: 120, padding: '1rem', overflowY: 'auto' }}
    >
      <div
        className="admin-code-modal-card glass-card-gold"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 480,
          width: '100%',
          margin: 'auto',
          borderRadius: 'var(--radius-2xl)',
          padding: '2rem 1.75rem',
          position: 'relative',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.7)',
          border: '1.5px solid var(--border-gold)',
        }}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={handleModalClose}
          className="admin-code-modal-close"
          aria-label="إغلاق النافذة"
          style={{ position: 'absolute', top: '1.25rem', left: '1.25rem' }}
        >
          <X size={20} />
        </button>

        {isSuccess ? (
          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: '50%',
                background: 'rgba(16, 185, 129, 0.18)',
                color: '#10b981',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.25rem',
                border: '2px solid rgba(16, 185, 129, 0.4)',
              }}
            >
              <CheckCircle size={36} />
            </div>

            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.35rem', fontWeight: 900, color: '#fff' }}>
              تم تأكيد التسجيل بنجاح!
            </h3>

            <p style={{ margin: '0 0 1.5rem', color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.6 }}>
              مرحباً بك {fullName}. تم حفظ بياناتك بنجاح في المنصة التعليمية وستظهر تلقائياً في قائمة المسجلين.
            </p>

            <Button
              type="button"
              variant="gold"
              size="lg"
              fullWidth
              onClick={handleModalClose}
              style={{ fontWeight: 800 }}
            >
              إتمام وإغلاق
            </Button>
          </div>
        ) : (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.25rem 0.75rem',
                  borderRadius: 'var(--radius-full)',
                  background: 'rgba(245, 158, 11, 0.16)',
                  color: 'var(--color-gold-400)',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  border: '1px solid var(--border-gold)',
                  marginBottom: '0.75rem',
                }}
              >
                <Sparkles size={14} />
                <span>{currentSubject} • {currentTerm}</span>
              </div>

              <h2 style={{ margin: '0 0 0.4rem', fontSize: '1.4rem', fontWeight: 900, color: '#fff' }}>
                استمارة التسجيل والاشتراك
              </h2>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                يرجى إدخال بيانات التلميذ لتأكيد التسجيل في المنصة.
              </p>
            </div>

            {error && (
              <div
                style={{
                  padding: '0.75rem 1rem',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  color: '#f87171',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '1.25rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  textAlign: 'center',
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              {/* 1. الجنس (ذكر أو أنثى) */}
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontWeight: 700, marginBottom: '0.45rem', display: 'block' }}>
                  الجنس*
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => setGender('male')}
                    style={{
                      padding: '0.65rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: gender === 'male' ? '2px solid var(--color-gold-400)' : '1px solid var(--border-subtle)',
                      background: gender === 'male' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(0, 0, 0, 0.25)',
                      color: gender === 'male' ? 'var(--color-gold-400)' : 'var(--text-secondary)',
                      fontWeight: 800,
                      cursor: 'pointer',
                      fontSize: '0.95rem',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    ذكر
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender('female')}
                    style={{
                      padding: '0.65rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: gender === 'female' ? '2px solid var(--color-gold-400)' : '1px solid var(--border-subtle)',
                      background: gender === 'female' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(0, 0, 0, 0.25)',
                      color: gender === 'female' ? 'var(--color-gold-400)' : 'var(--text-secondary)',
                      fontWeight: 800,
                      cursor: 'pointer',
                      fontSize: '0.95rem',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    أنثى
                  </button>
                </div>
              </div>

              {/* 2. الاسم واللقب */}
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontWeight: 700, marginBottom: '0.45rem', display: 'block' }}>
                  الاسم واللقب*
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: محمد بوزيد"
                  className="form-input"
                  style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)' }}
                />
              </div>

              {/* 3. البريد الإلكتروني */}
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontWeight: 700, marginBottom: '0.45rem', display: 'block' }}>
                  البريد الإلكتروني*
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="form-input"
                  dir="ltr"
                  style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', textAlign: 'left' }}
                />
              </div>

              {/* 4. رقم الهاتف */}
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontWeight: 700, marginBottom: '0.45rem', display: 'block' }}>
                  رقم الهاتف*
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0555123456"
                  className="form-input"
                  dir="ltr"
                  style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', textAlign: 'left' }}
                />
              </div>

              {/* 5. الشعبة الدراسية */}
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontWeight: 700, marginBottom: '0.45rem', display: 'block' }}>
                  الشعبة الدراسية*
                </label>
                <select
                  required
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="form-input"
                  style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', background: 'rgba(0, 0, 0, 0.4)' }}
                >
                  {ALL_SECONDARY_BRANCHES.map((b) => (
                    <option key={b} value={b} style={{ background: '#18181b', color: '#fff' }}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {/* زر تأكيد التسجيل */}
              <div style={{ marginTop: '0.5rem' }}>
                <Button
                  type="submit"
                  variant="gold"
                  size="lg"
                  fullWidth
                  disabled={isSubmitting}
                  style={{
                    fontWeight: 900,
                    fontSize: '1.05rem',
                    padding: '0.85rem',
                    boxShadow: '0 8px 24px -4px rgba(245, 158, 11, 0.4)',
                  }}
                >
                  {isSubmitting ? 'جاري الحفظ والتأكيد...' : 'تأكيد التسجيل'}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

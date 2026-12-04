import React, { useState } from 'react';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { Button } from '../components/common/Button';
import { teacherAuth } from '../services/teacherAuth';
import { navigateTo } from '../routes/navigate';
import {
  GraduationCap,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Lock,
} from 'lucide-react';

export const TeacherLoginPage: React.FC = () => {
  const [code, setCode] = useState('');
  const [isLocked, setIsLocked] = useState(() => teacherAuth.isLocked());
  const [error, setError] = useState<string | null>(() => {
    if (teacherAuth.isLocked()) {
      return 'تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.';
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (codeToVerify?: string) => {
    if (isLocked) return;

    const finalCode = (codeToVerify ?? code).trim();
    if (!finalCode) {
      setError('يرجى إدخال كود الأستاذ.');
      return;
    }

    setIsLoading(true);
    setError(null);

    const res = await teacherAuth.verifyCodeAsync(finalCode);
    if (res.success) {
      setTimeout(() => {
        setIsLoading(false);
        navigateTo('/teacher');
      }, 300);
    } else {
      setIsLoading(false);
      setCode('');
      if (res.isLocked) {
        setIsLocked(true);
        setError(res.error || 'تم قفل إمكانية كتابة الكود.');
      } else {
        setError(res.error || 'كود الأستاذ غير صحيح، يرجى إعادة المحاولة.');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;
    handleLogin();
  };

  const handleDigitClick = (digit: string) => {
    if (isLocked || isLoading) return;
    if (code.length >= 8) return;
    const next = code + digit;
    setCode(next);
    setError(null);
    if (next.length === 4) {
      handleLogin(next);
    }
  };

  return (
    <div className="admin-page" style={{ minHeight: '85vh', display: 'flex', flexDirection: 'column' }}>
      <div className="container admin-container" style={{ maxWidth: 520, margin: '2rem auto', flex: 1 }}>
        <Breadcrumb
          items={[
            { label: 'بوابة دخول الأساتذة', isCurrent: true },
          ]}
        />

        <div
          className="admin-modal-card glass-card-gold"
          style={{ margin: '2rem auto', textAlign: 'center', padding: '2.5rem 2rem' }}
        >
          {/* Header Badge */}
          <div className="admin-modal-header">
            <div
              className="admin-modal-icon-badge"
              style={{
                width: 72,
                height: 72,
                margin: '0 auto 1.25rem',
                borderRadius: 'var(--radius-xl)',
                background: isLocked ? 'rgba(239, 68, 68, 0.16)' : 'rgba(245, 158, 11, 0.16)',
                border: isLocked ? '2px solid rgba(239, 68, 68, 0.6)' : '2px solid var(--border-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: isLocked ? '#ef4444' : 'var(--color-gold-400)',
                boxShadow: isLocked
                  ? '0 0 25px rgba(239, 68, 68, 0.35)'
                  : '0 0 25px rgba(245, 158, 11, 0.25)',
              }}
            >
              {isLocked ? <Lock size={40} /> : <GraduationCap size={40} />}
            </div>

            <div className="admin-badge-pill" style={{ margin: '0 auto 0.75rem' }}>
              <ShieldCheck size={14} />
              <span>فضاء هيئة التدريس — مدرسة جيل ابن باديس</span>
            </div>

            <h1 className="admin-modal-title" style={{ fontSize: '1.6rem', fontWeight: 800, margin: '0.5rem 0' }}>
              دخول الأساتذة
            </h1>
            <p className="admin-modal-subtitle" style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              {isLocked
                ? 'تم تعليق الإدخال في هذه الجلسة.'
                : 'أهلاً بك أستاذنا الفاضل. يرجى إدخال كود الأستاذ السري الخاص بك للولوج إلى لوحة إدارة الدروس.'}
            </p>
          </div>

          {/* Error / Lockout Banner */}
          {error && (
            <div
              role="alert"
              style={{
                margin: '1.25rem 0',
                background: isLocked
                  ? 'rgba(239, 68, 68, 0.16)'
                  : 'rgba(239, 68, 68, 0.12)',
                border: isLocked
                  ? '1px solid rgba(239, 68, 68, 0.5)'
                  : '1px solid rgba(239, 68, 68, 0.3)',
                color: '#fca5a5',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-md)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
                textAlign: 'right',
              }}
            >
              {isLocked ? (
                <Lock size={20} style={{ flexShrink: 0, color: '#ef4444' }} />
              ) : (
                <ShieldAlert size={20} style={{ flexShrink: 0 }} />
              )}
              <span style={{ fontSize: '0.85rem', lineHeight: 1.5, fontWeight: 600 }}>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* PIN Display Input */}
            <div className="admin-pin-display-group" style={{ marginBottom: '1.25rem' }}>
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={8}
                value={code}
                onChange={(e) => {
                  if (isLocked) return;
                  setCode(e.target.value.replace(/[^0-9]/g, ''));
                  setError(null);
                }}
                placeholder={isLocked ? 'تم قفل الإدخال نهائياً' : '••••'}
                className="admin-pin-input"
                autoFocus={!isLocked}
                disabled={isLocked || isLoading}
                readOnly={isLocked}
                style={{
                  fontSize: isLocked ? '1rem' : '2rem',
                  letterSpacing: isLocked ? 'normal' : '0.5rem',
                  textAlign: 'center',
                  fontWeight: 800,
                  color: isLocked ? '#f87171' : 'var(--color-gold-400)',
                }}
              />
            </div>

            {/* Keypad Grid for Quick Interaction */}
            <div className="admin-keypad-grid" style={{ marginBottom: '1.5rem' }}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  className="admin-keypad-btn"
                  onClick={() => handleDigitClick(digit)}
                  disabled={isLocked || isLoading}
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                className="admin-keypad-btn keypad-action-btn"
                onClick={() => {
                  if (!isLocked) setCode('');
                }}
                disabled={isLocked || isLoading}
                title="مسح الكود"
              >
                C
              </button>
              <button
                type="button"
                className="admin-keypad-btn"
                onClick={() => handleDigitClick('0')}
                disabled={isLocked || isLoading}
              >
                0
              </button>
              <button
                type="button"
                className="admin-keypad-btn keypad-action-btn"
                onClick={() => {
                  if (!isLocked) setCode((prev) => prev.slice(0, -1));
                }}
                disabled={isLocked || isLoading}
                title="حذف آخر رقم"
              >
                ⌫
              </button>
            </div>

            <div className="admin-modal-actions" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <Button
                type="submit"
                variant="gold"
                size="lg"
                fullWidth
                disabled={isLocked || !code || isLoading}
                leftIcon={isLocked ? <Lock size={18} /> : <KeyRound size={18} />}
              >
                {isLocked
                  ? 'الإدخال مقفل'
                  : isLoading
                  ? 'جاري التحقق...'
                  : 'تأكيد ودخول لوحة الأستاذ'}
              </Button>

              <button
                type="button"
                className="admin-cancel-btn"
                onClick={() => {
                  teacherAuth.resetLockout();
                  navigateTo('/');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  marginTop: '0.5rem',
                }}
              >
                العودة للصفحة الرئيسية
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};


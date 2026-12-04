import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Lock, AlertCircle, ArrowLeft, X, Sparkles, KeyRound } from 'lucide-react';
import { adminAuth } from '../../services/adminAuth';
import { navigateTo } from '../../routes/navigate';
import { useAuth } from '../../context/AuthContext';

interface AdminCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const AdminCodeModal: React.FC<AdminCodeModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { switchRoleForDemo } = useAuth();
  const [code, setCode] = useState('');
  const [isLocked, setIsLocked] = useState(() => adminAuth.isLocked());
  const [error, setError] = useState<string | null>(() => {
    if (adminAuth.isLocked()) {
      return 'تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.';
    }
    return null;
  });
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleModalClose = () => {
    // Lockout is persistent per session and not bypassable by closing modal
    onClose();
  };

  // Sync state whenever modal opens
  useEffect(() => {
    if (isOpen) {
      const locked = adminAuth.isLocked();
      setIsLocked(locked);
      setCode('');
      setIsSuccess(false);
      setIsSubmitting(false);

      if (locked) {
        setError('تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.');
      } else {
        setError(null);
        setTimeout(() => {
          inputRef.current?.focus();
        }, 150);
      }
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleModalClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleVerify = async (codeToVerify?: string) => {
    if (isLocked) return;

    const finalCode = (codeToVerify ?? code).trim();
    if (!finalCode) {
      setError('يرجى إدخال كود الإدارة للمتابعة');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const result = await adminAuth.verifyCodeAsync(finalCode);

    if (result.success) {
      setIsSuccess(true);
      setError(null);

      // Automatically upgrade session to admin
      try {
        await switchRoleForDemo('admin');
      } catch {
        // Safe fallback
      }

      setTimeout(() => {
        onClose();
        if (onSuccess) {
          onSuccess();
        } else {
          navigateTo('/admin');
        }
      }, 700);
    } else {
      setIsSubmitting(false);
      setCode('');
      if (result.isLocked) {
        setIsLocked(true);
        setError(result.error || 'تم قفل إمكانية كتابة الكود.');
      } else {
        setError(result.error || 'كود الإدارة غير صحيح، يرجى إعادة المحاولة.');
        setTimeout(() => {
          inputRef.current?.focus();
        }, 100);
      }
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    handleVerify();
  };

  const handleKeypadPress = (digit: string) => {
    if (isLocked || isSuccess || isSubmitting) return;
    if (code.length < 6) {
      const nextCode = code + digit;
      setCode(nextCode);
      setError(null);
      if (nextCode.length === 4) {
        setTimeout(() => {
          handleVerify(nextCode);
        }, 150);
      }
    }
  };

  const handleBackspace = () => {
    if (isLocked || isSuccess || isSubmitting) return;
    setCode((prev) => prev.slice(0, -1));
    setError(null);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="admin-modal-overlay" onClick={handleModalClose} role="dialog" aria-modal="true">
        <motion.div
          className="admin-modal-card glass-card-gold"
          onClick={(e) => e.stopPropagation()}
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Close Button */}
          <button
            type="button"
            className="admin-modal-close-btn"
            onClick={handleModalClose}
            aria-label="إغلاق"
          >
            <X size={20} />
          </button>

          {/* Header */}
          <div className="admin-modal-header">
            <div
              className="admin-modal-icon-badge"
              style={{
                borderColor: isLocked ? 'rgba(239, 68, 68, 0.6)' : undefined,
                boxShadow: isLocked ? '0 0 25px rgba(239, 68, 68, 0.35)' : undefined,
              }}
            >
              {isSuccess ? (
                <ShieldCheck size={32} className="admin-badge-success-icon" />
              ) : isLocked ? (
                <Lock size={30} style={{ color: '#ef4444' }} />
              ) : (
                <Lock size={30} className="admin-badge-lock-icon" />
              )}
            </div>

            <div className="admin-badge-pill">
              <KeyRound size={14} />
              <span>فضاء إدارة المدرسة</span>
            </div>

            <h2 className="admin-modal-title">الدخول إلى لوحة تحكم الإدارة</h2>
            <p className="admin-modal-subtitle">
              {isLocked
                ? 'تم تعليق الإدخال في هذه الجلسة.'
                : 'هذا القسم مخصص لإدارة المدرسة فقط. يرجى إدخال كود الإدارة للمتابعة'}
            </p>
          </div>

          {/* Success Banner */}
          {isSuccess && (
            <motion.div
              className="admin-modal-success-banner"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Sparkles size={18} />
              <span>تم التحقق بنجاح! جاري فتح الـ Dashboard...</span>
            </motion.div>
          )}

          {/* Error Banner */}
          {error && !isSuccess && (
            <motion.div
              className="admin-modal-error-banner"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              style={{
                background: isLocked
                  ? 'rgba(239, 68, 68, 0.16)'
                  : 'rgba(239, 68, 68, 0.12)',
                borderColor: isLocked
                  ? 'rgba(239, 68, 68, 0.5)'
                  : 'rgba(239, 68, 68, 0.3)',
                color: '#fca5a5',
              }}
            >
              {isLocked ? (
                <Lock size={18} style={{ flexShrink: 0, color: '#ef4444' }} />
              ) : (
                <AlertCircle size={18} className="error-icon" />
              )}
              <span style={{ fontSize: '0.85rem', lineHeight: 1.45, fontWeight: 600 }}>{error}</span>
            </motion.div>
          )}

          {/* PIN Form */}
          <form onSubmit={handleSubmit} className="admin-modal-form">
            <div className="admin-pin-display-group">
              <input
                ref={inputRef}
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
                disabled={isLocked || isSuccess || isSubmitting}
                readOnly={isLocked}
                autoComplete="off"
              />
            </div>

            {/* Quick Numeric Keypad */}
            <div className="admin-keypad-grid">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  className="admin-keypad-btn"
                  onClick={() => handleKeypadPress(digit)}
                  disabled={isLocked || isSuccess || isSubmitting}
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
                disabled={isLocked || isSuccess || isSubmitting}
                title="مسح الكل"
              >
                C
              </button>
              <button
                type="button"
                className="admin-keypad-btn"
                onClick={() => handleKeypadPress('0')}
                disabled={isLocked || isSuccess || isSubmitting}
              >
                0
              </button>
              <button
                type="button"
                className="admin-keypad-btn keypad-action-btn"
                onClick={handleBackspace}
                disabled={isLocked || isSuccess || isSubmitting}
                title="حذف رقم"
              >
                ⌫
              </button>
            </div>

            {/* Submit & Cancel Buttons */}
            <div className="admin-modal-actions">
              <button
                type="submit"
                className="admin-submit-btn"
                disabled={isLocked || isSuccess || isSubmitting || !code}
              >
                <span>{isLocked ? 'الإدخال مقفل' : 'دخول الـ Dashboard'}</span>
                {isLocked ? <Lock size={18} /> : <ArrowLeft size={18} />}
              </button>
              <button
                type="button"
                className="admin-cancel-btn"
                onClick={handleModalClose}
                disabled={isSubmitting}
              >
                إلغاء
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};


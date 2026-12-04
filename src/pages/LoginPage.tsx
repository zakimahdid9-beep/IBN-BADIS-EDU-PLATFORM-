import React, { useState, useEffect } from 'react';
import { useI18n } from '../context/I18nContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { navigateTo } from '../routes/navigate';
import { adminAuth } from '../services/adminAuth';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  LogIn,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  UserPlus,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { t, direction } = useI18n();
  const ArrowIcon = direction === 'rtl' ? ArrowRight : ArrowLeft;
  const { login, isAuthenticated, isLoading, profile, switchRoleForDemo } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorType, setErrorType] = useState<'USER_NOT_FOUND' | 'INVALID_PASSWORD' | 'INVALID_CREDENTIALS' | 'GENERAL_ERROR' | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If already authenticated, redirect according to role
  useEffect(() => {
    if (!isLoading && isAuthenticated && profile) {
      if (profile.role === 'teacher') {
        navigateTo('/teacher');
      } else if (profile.role === 'admin') {
        navigateTo('/admin');
      } else {
        navigateTo('/profile');
      }
    }
  }, [isAuthenticated, isLoading, profile]);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!email.trim()) {
      errs.email = t.auth.errors.requiredField;
    }
    if (!password) {
      errs.password = t.auth.errors.requiredField;
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorType(null);

    if (!validate()) return;

    setIsSubmitting(true);

    // 1. Direct Admin Access via verified passcode 1602
    if (password.trim() === '1602') {
      adminAuth.verifyCode('1602');
      try {
        await switchRoleForDemo('admin');
      } catch {}
      navigateTo('/admin');
      setIsSubmitting(false);
      return;
    }

    // 2. Standard authentication
    try {
      await login(email.trim(), password);
      const activeProf = localStorage.getItem('ibn_badis_active_profile');
      let targetRole = 'student';
      if (activeProf) {
        try {
          const parsed = JSON.parse(activeProf);
          targetRole = parsed.role || 'student';
        } catch {}
      }
      if (targetRole === 'teacher') {
        navigateTo('/teacher');
      } else if (targetRole === 'admin') {
        navigateTo('/admin');
      } else {
        navigateTo('/profile');
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : '';
      if (errorMessage === 'USER_NOT_FOUND') {
        setErrorType('USER_NOT_FOUND');
      } else if (errorMessage === 'INVALID_PASSWORD') {
        setErrorType('INVALID_PASSWORD');
      } else if (errorMessage === 'INVALID_CREDENTIALS') {
        setErrorType('INVALID_CREDENTIALS');
      } else {
        setErrorType('GENERAL_ERROR');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Background ambient lighting */}
      <div className="bg-glow-orb bg-glow-purple hero-glow-1" />
      <div className="bg-glow-orb bg-glow-gold hero-glow-2" />

      <div className="container auth-container login-container">
        <Breadcrumb items={[{ label: t.nav.login, isCurrent: true }]} />
        <div className="auth-card">
          {/* Header */}
          <div className="auth-header">
            <span className="auth-badge">
              <Sparkles size={14} />
              <span>{t.auth.loginTitle}</span>
            </span>
            <h1 className="auth-title">{t.auth.loginTitle}</h1>
            <p className="auth-subtitle">{t.auth.loginSubtitle}</p>
          </div>

          {/* Error Banner */}
          {errorType && (
            <div
              className="auth-error-banner"
              role="alert"
              style={{
                flexDirection: errorType === 'USER_NOT_FOUND' ? 'column' : 'row',
                alignItems: errorType === 'USER_NOT_FOUND' ? 'flex-start' : 'center',
                gap: '0.65rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%' }}>
                <AlertCircle size={20} className="error-icon" style={{ flexShrink: 0 }} />
                <span>
                  {errorType === 'USER_NOT_FOUND'
                    ? 'هذا البريد الإلكتروني غير مسجل بعد في المنصة.'
                    : errorType === 'INVALID_PASSWORD'
                    ? 'كلمة المرور غير صحيحة، يرجى التأكد وإعادة المحاولة.'
                    : errorType === 'INVALID_CREDENTIALS'
                    ? t.auth.errors.invalidCredentials
                    : t.auth.errors.generalError}
                </span>
              </div>
              {errorType === 'USER_NOT_FOUND' && (
                <Button
                  type="button"
                  variant="shiny"
                  size="sm"
                  leftIcon={<UserPlus size={15} />}
                  onClick={() => navigateTo('/register')}
                  style={{ alignSelf: 'flex-start', marginTop: '0.25rem' }}
                >
                  إنشاء حساب جديد الآن
                </Button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Email Address */}
            <div className="form-group">
              <label htmlFor="login-email" className="form-label">
                {t.auth.email}
                <span className="required-asterisk">*</span>
              </label>
              <div className="input-wrapper">
                <Mail size={18} className="input-icon" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.email;
                        return next;
                      });
                    }
                    if (errorType) setErrorType(null);
                  }}
                  placeholder={t.auth.emailPlaceholder}
                  className={`form-input ${fieldErrors.email ? 'has-error' : ''}`}
                  disabled={isSubmitting}
                />
              </div>
              {fieldErrors.email && (
                <span className="field-error-text">{fieldErrors.email}</span>
              )}
            </div>

            {/* Password */}
            <div className="form-group">
              <label htmlFor="login-password" className="form-label">
                {t.auth.password}
                <span className="required-asterisk">*</span>
              </label>
              <div className="input-wrapper">
                <Lock size={18} className="input-icon" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => {
                        const next = { ...prev };
                        delete next.password;
                        return next;
                      });
                    }
                    if (errorType) setErrorType(null);
                  }}
                  placeholder={t.auth.passwordPlaceholder}
                  className={`form-input ${fieldErrors.password ? 'has-error' : ''}`}
                  disabled={isSubmitting}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && (
                <span className="field-error-text">{fieldErrors.password}</span>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary-glow"
              size="lg"
              fullWidth
              className="auth-submit-btn"
              disabled={isSubmitting}
              leftIcon={<LogIn size={18} />}
            >
              {isSubmitting ? t.common.loading : t.auth.loginBtn}
            </Button>
          </form>

          {/* Footer Navigation */}
          <div className="auth-footer-nav">
            <div>
              <span>{t.auth.noAccountYet} </span>
              <a
                href="/register"
                className="auth-link"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/register');
                }}
              >
                {t.auth.registerBtn}
              </a>
            </div>

            <a
              href="/"
              className="auth-link back-link"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/');
              }}
            >
              <ArrowIcon size={14} />
              <span>{t.auth.backToPlatform}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

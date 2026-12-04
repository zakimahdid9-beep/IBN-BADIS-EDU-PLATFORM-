import React, { useState, useEffect } from 'react';
import { useI18n } from '../context/I18nContext';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { navigateTo } from '../routes/navigate';
import type { UserGender } from '../types/auth';
import {
  User,
  Mail,
  Phone,
  Lock,
  GraduationCap,
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  Check,
} from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const { t, language } = useI18n();
  const { register, isAuthenticated, isLoading } = useAuth();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    branch: '',
    gender: 'boy' as UserGender,
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If already authenticated, redirect to /profile
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigateTo('/profile');
    }
  }, [isAuthenticated, isLoading]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear field-specific error upon typing
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (generalError) {
      setGeneralError(null);
    }
  };

  const setGender = (selectedGender: UserGender) => {
    setFormData((prev) => ({ ...prev, gender: selectedGender }));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // 1. First Name
    if (!formData.firstName.trim()) {
      newErrors.firstName = t.auth.errors.requiredField;
    }

    // 2. Last Name
    if (!formData.lastName.trim()) {
      newErrors.lastName = t.auth.errors.requiredField;
    }

    // 3. Phone Number (Algerian standard: 10 digits starting with 05, 06, or 07, or international +213)
    const phoneClean = formData.phone.replace(/[\s-]/g, '');
    const algerianPhoneRegex = /^(0|\+213)[567][0-9]{8}$/;
    if (!phoneClean) {
      newErrors.phone = t.auth.errors.requiredField;
    } else if (!algerianPhoneRegex.test(phoneClean)) {
      newErrors.phone = t.auth.errors.invalidPhone;
    }

    // 4. Branch
    if (!formData.branch.trim()) {
      newErrors.branch = t.auth.errors.requiredField;
    }

    // 5. Email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      newErrors.email = t.auth.errors.requiredField;
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = t.auth.errors.invalidEmail;
    }

    // 6. Password
    if (!formData.password) {
      newErrors.password = t.auth.errors.requiredField;
    } else if (formData.password.length < 6) {
      newErrors.password = t.auth.errors.passwordLength;
    }

    // 7. Confirm Password
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = t.auth.errors.requiredField;
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = t.auth.errors.passwordMismatch;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        email: formData.email,
        branch: formData.branch,
        gender: formData.gender,
        password: formData.password,
      });

      // Redirect immediately to Profile
      navigateTo('/profile');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : '';
      if (errorMessage === 'EMAIL_EXISTS') {
        setGeneralError(t.auth.errors.emailExists);
      } else {
        setGeneralError(t.auth.errors.generalError);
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

      <div className="container auth-container register-container">
        <Breadcrumb items={[{ label: t.nav.register, isCurrent: true }]} />
        <div className="auth-card">
          {/* Header */}
          <div className="auth-header">
            <span className="auth-badge">
              <Sparkles size={14} />
              <span>{t.auth.registerTitle}</span>
            </span>
            <h1 className="auth-title">{t.auth.registerTitle}</h1>
            <p className="auth-subtitle">{t.auth.registerSubtitle}</p>
          </div>

          {/* Privacy Security Alert */}
          <div className="privacy-highlight-banner glass-card" style={{ marginBottom: '1.5rem', padding: '0.85rem 1rem', border: '1px solid var(--border-gold)', background: 'rgba(245, 158, 11, 0.08)', borderRadius: 'var(--radius-md)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--color-gold-400)', fontWeight: 700, fontSize: '0.85rem', marginBottom: '4px' }}>
              <ShieldCheck size={18} />
              <span>{t.auth.privateDataBadge}</span>
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {t.auth.privateDataNotice}
            </p>
          </div>

          {/* General Error Banner */}
          {generalError && (
            <div className="auth-error-banner" role="alert">
              <AlertCircle size={20} className="error-icon" />
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* 1. PERSONAL / STUDENT INFORMATION */}
            <div className="form-section-divider">
              <GraduationCap size={18} />
              <span>{t.auth.personalInfo}</span>
            </div>

            {/* Gender / Student Profile Type Selector */}
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label className="form-label" style={{ marginBottom: '0.5rem' }}>
                {t.auth.gender}
                <span className="required-asterisk">*</span>
              </label>
              <div className="gender-selector-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                {/* Boy Card */}
                <button
                  type="button"
                  className={`gender-option-card glass-card ${formData.gender === 'boy' ? 'is-selected' : ''}`}
                  onClick={() => setGender('boy')}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: formData.gender === 'boy' ? '2px solid var(--color-primary-400)' : '1px solid var(--border-subtle)',
                    background: formData.gender === 'boy' ? 'rgba(124, 58, 237, 0.2)' : 'var(--bg-surface-elevated)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    transition: 'all var(--transition-fast)',
                    textAlign: 'inherit',
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 'var(--radius-md)',
                      background: 'rgba(124, 58, 237, 0.2)',
                      border: '1px solid var(--color-primary-400)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--color-primary-300)',
                      flexShrink: 0,
                    }}
                  >
                    <GraduationCap size={20} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                      {t.auth.genderBoy}
                    </span>
                  </div>
                  {formData.gender === 'boy' && (
                    <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--color-primary-500)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Check size={14} />
                    </div>
                  )}
                </button>

                {/* Girl Card */}
                <button
                  type="button"
                  className={`gender-option-card glass-card ${formData.gender === 'girl' ? 'is-selected' : ''}`}
                  onClick={() => setGender('girl')}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: 'var(--radius-lg)',
                    border: formData.gender === 'girl' ? '2px solid var(--color-gold-400)' : '1px solid var(--border-subtle)',
                    background: formData.gender === 'girl' ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-surface-elevated)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    transition: 'all var(--transition-fast)',
                    textAlign: 'inherit',
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 'var(--radius-md)',
                      background: 'rgba(245, 158, 11, 0.15)',
                      border: '1px solid var(--color-gold-400)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--color-gold-400)',
                      flexShrink: 0,
                    }}
                  >
                    <GraduationCap size={20} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                      {t.auth.genderGirl}
                    </span>
                  </div>
                  {formData.gender === 'girl' && (
                    <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--color-gold-500)', color: '#170e2b', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Check size={14} />
                    </div>
                  )}
                </button>
              </div>
            </div>

            <div className="form-grid-2">
              {/* First Name */}
              <div className="form-group">
                <label htmlFor="reg-first-name" className="form-label">
                  {t.auth.firstName}
                  <span className="required-asterisk">*</span>
                </label>
                <div className="input-wrapper">
                  <User size={18} className="input-icon" />
                  <input
                    id="reg-first-name"
                    name="firstName"
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder={t.auth.firstNamePlaceholder}
                    className={`form-input ${errors.firstName ? 'has-error' : ''}`}
                    disabled={isSubmitting}
                  />
                </div>
                {errors.firstName && (
                  <span className="field-error-text">{errors.firstName}</span>
                )}
              </div>

              {/* Last Name */}
              <div className="form-group">
                <label htmlFor="reg-last-name" className="form-label">
                  {t.auth.lastName}
                  <span className="required-asterisk">*</span>
                </label>
                <div className="input-wrapper">
                  <User size={18} className="input-icon" />
                  <input
                    id="reg-last-name"
                    name="lastName"
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder={t.auth.lastNamePlaceholder}
                    className={`form-input ${errors.lastName ? 'has-error' : ''}`}
                    disabled={isSubmitting}
                  />
                </div>
                {errors.lastName && (
                  <span className="field-error-text">{errors.lastName}</span>
                )}
              </div>
            </div>

            <div className="form-grid-2">
              {/* Phone Number */}
              <div className="form-group">
                <label htmlFor="reg-phone" className="form-label">
                  {t.auth.phone}
                  <span className="required-asterisk">*</span>
                </label>
                <div className="input-wrapper">
                  <Phone size={18} className="input-icon" />
                  <input
                    id="reg-phone"
                    name="phone"
                    type="tel"
                    dir="ltr"
                    required
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder={t.auth.phonePlaceholder}
                    className={`form-input ${errors.phone ? 'has-error' : ''}`}
                    disabled={isSubmitting}
                  />
                </div>
                {errors.phone && (
                  <span className="field-error-text">{errors.phone}</span>
                )}
              </div>

              {/* Branch / Stream Selection */}
              <div className="form-group">
                <label htmlFor="reg-branch" className="form-label">
                  {t.auth.branch}
                  <span className="required-asterisk">*</span>
                </label>
                <div className="input-wrapper">
                  <GraduationCap size={18} className="input-icon" />
                  <select
                    id="reg-branch"
                    name="branch"
                    required
                    value={formData.branch}
                    onChange={handleChange}
                    className={`form-select ${errors.branch ? 'has-error' : ''}`}
                    disabled={isSubmitting}
                  >
                    <option value="">{t.auth.selectBranch}</option>
                    <option value={t.auth.branches.mathTech}>{t.auth.branches.mathTech}</option>
                    <option value={t.auth.branches.math}>{t.auth.branches.math}</option>
                    <option value={t.auth.branches.sciExp}>{t.auth.branches.sciExp}</option>
                    <option value={t.auth.branches.philo}>{t.auth.branches.philo}</option>
                    <option value={t.auth.branches.languages}>{t.auth.branches.languages}</option>
                    <option value={t.auth.branches.gestion}>{t.auth.branches.gestion}</option>
                    <option value={t.auth.branches.bem}>{t.auth.branches.bem}</option>
                  </select>
                </div>
                {errors.branch && (
                  <span className="field-error-text">{errors.branch}</span>
                )}
              </div>
            </div>



            {/* 2. ACCOUNT AUTHENTICATION INFORMATION */}
            <div className="form-section-divider">
              <ShieldCheck size={18} />
              <span>{t.auth.accountInfo}</span>
            </div>

            {/* Email Address */}
            <div className="form-group">
              <label htmlFor="reg-email" className="form-label">
                {t.auth.email}
                <span className="required-asterisk">*</span>
              </label>
              <div className="input-wrapper">
                <Mail size={18} className="input-icon" />
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  dir="ltr"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder={t.auth.emailPlaceholder}
                  className={`form-input ${errors.email ? 'has-error' : ''}`}
                  disabled={isSubmitting}
                />
              </div>
              {errors.email && (
                <span className="field-error-text">{errors.email}</span>
              )}
            </div>

            <div className="form-grid-2">
              {/* Password */}
              <div className="form-group">
                <label htmlFor="reg-password" className="form-label">
                  {t.auth.password}
                  <span className="required-asterisk">*</span>
                </label>
                <div className="input-wrapper">
                  <Lock size={18} className="input-icon" />
                  <input
                    id="reg-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    placeholder={t.auth.passwordPlaceholder}
                    className={`form-input ${errors.password ? 'has-error' : ''}`}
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
                {errors.password && (
                  <span className="field-error-text">{errors.password}</span>
                )}
              </div>

              {/* Confirm Password */}
              <div className="form-group">
                <label htmlFor="reg-confirm-password" className="form-label">
                  {t.auth.confirmPassword}
                  <span className="required-asterisk">*</span>
                </label>
                <div className="input-wrapper">
                  <Lock size={18} className="input-icon" />
                  <input
                    id="reg-confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder={t.auth.confirmPasswordPlaceholder}
                    className={`form-input ${errors.confirmPassword ? 'has-error' : ''}`}
                    disabled={isSubmitting}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <span className="field-error-text">{errors.confirmPassword}</span>
                )}
              </div>
            </div>

            {/* Submit CTA Button */}
            <Button
              type="submit"
              variant="primary-glow"
              size="lg"
              fullWidth
              className="auth-submit-btn"
              disabled={isSubmitting}
              leftIcon={<Sparkles size={18} />}
            >
              {isSubmitting ? t.common.loading : t.auth.registerBtn}
            </Button>
          </form>

          {/* Card Footer Nav */}
          <div className="auth-footer-nav">
            <div>
              <span>{t.auth.alreadyHaveAccount} </span>
              <a
                href="/login"
                className="auth-link"
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo('/login');
                }}
              >
                {t.auth.loginBtn}
              </a>
            </div>

            <a
              href="/"
              className="auth-link back-link"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/');
              }}
            >
              {language === 'ar' ? '← ' : ''}
              {t.auth.backToPlatform}
              {language !== 'ar' ? ' →' : ''}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

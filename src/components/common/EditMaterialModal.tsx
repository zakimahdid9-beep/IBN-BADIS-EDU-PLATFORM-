import React, { useState, useEffect, useRef } from 'react';
import type { TeacherMaterial, MaterialCategory } from '../../types/material';
import { initialCurriculumSeed, normalizeBranchName } from '../../services/localDb';
import { Button } from './Button';
import { X, Edit3, CheckCircle2, Upload } from 'lucide-react';

interface EditMaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  material: TeacherMaterial | null;
  onSave: (id: string, updates: Partial<TeacherMaterial>) => Promise<void>;
}

const ALL_BRANCHES = [
  'شعبة علوم تجريبية (BAC)',
  'شعبة رياضيات (BAC)',
  'شعبة تقني رياضي (BAC)',
  'شعبة تسيير واقتصاد (BAC)',
  'شعبة آداب وفلسفة (BAC)',
  'شعبة لغات أجنبية (BAC)',
  'شعبة علوم تجريبية (2AS)',
  'شعبة رياضيات (2AS)',
  'شعبة تقني رياضي (2AS)',
  'شعبة تسيير واقتصاد (2AS)',
  'شعبة آداب وفلسفة (2AS)',
  'شعبة لغات أجنبية (2AS)',
  'جذع مشترك علوم وتكنولوجيا',
  'جذع مشترك آداب',
  'التعليم المتوسط — شهادة BEM',
];

const SECONDARY_YEAR_OPTIONS = [
  { id: 'السنة الأولى ثانوي', label: 'السنة الأولى ثانوي', badge: '1AS' },
  { id: 'السنة الثانية ثانوي', label: 'السنة الثانية ثانوي', badge: '2AS' },
  { id: 'السنة الثالثة ثانوي', label: 'السنة الثالثة ثانوي', badge: '3AS' },
];

const getUnitsForSubject = (subjectName: string, branch: string): string[] => {
  const sub = subjectName.trim();
  const b = branch.trim();

  if (sub.includes('العربية')) {
    return ['شعر', 'نثر', 'القواعد والبلاغة', 'تقويم نقدي'];
  }
  if (sub.includes('الإنجليزية') || sub.includes('الانجليزية')) {
    return [
      'Unit 1 — Ethics in Business',
      'Unit 2 — Safety First',
      'Unit 3 — Astronomy',
      'Unit 4 — Feelings & Emotions',
    ];
  }
  if (sub.includes('الفرنسية')) {
    return [
      'Unité 1 — Texte historique',
      'Unité 2 — Texte argumentatif',
      'Unité 3 — Appel',
    ];
  }
  if (sub.includes('تسيير واقتصاد') || sub.includes('التسيير')) {
    return [
      'المحاسبة العامة والميزانية',
      'تحليل الاستغلال والتدفقات',
      'إدارة الموارد والتسيير المالي',
    ];
  }
  if (sub.includes('القانون') || sub.includes('الاقتصاد')) {
    return [
      'الاقتصاد والسياسات المالية',
      'القانون التجاري والمدني وقانون العمل',
      'المحاسبة التحليلية وإعداد الحسابات',
    ];
  }
  if (sub.includes('الفلسفة')) {
    return [
      'المقالة الفلسفية (المقارنة والجدل)',
      'الاستقصاء بالوضع والدفاع عن الأطروحة',
      'تحليل النصوص الفلسفية ونقد المواقف',
    ];
  }
  if (sub.includes('الطبيعية') || sub.includes('العلوم الطبيعية')) {
    return [
      'آليات تركيب البروتين والنشاط الإنزيمي',
      'المناعة (الذات واللاذات والتنسيق المناعي)',
      'الاتصال العصبي والظواهر الكهربائية',
    ];
  }
  if (sub.includes('الرياضيات')) {
    const isMathOrTech = b.includes('تقني') || (b.includes('رياضيات') && !b.includes('علوم'));
    if (isMathOrTech) {
      return [
        'الدوال العددية',
        'المتتاليات العددية',
        'الأعداد والحساب',
        'الاحتمالات',
        'الأعداد المركبة',
      ];
    }
    return [
      'الدوال العددية',
      'المتتاليات العددية',
      'الاحتمالات والإحصاء',
      'الدوال الأسية واللوغاريتمية',
    ];
  }
  return ['المحور الأول', 'المحور الثاني', 'المحور الثالث'];
};

export const EditMaterialModal: React.FC<EditMaterialModalProps> = ({
  isOpen,
  onClose,
  material,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MaterialCategory>('lesson');
  const [branch, setBranch] = useState('');
  const [yearLevel, setYearLevel] = useState<string>('السنة الثالثة ثانوي');
  const [subjectName, setSubjectName] = useState('');
  const [unitOrLesson, setUnitOrLesson] = useState('');
  const [customUnit, setCustomUnit] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState<number | string>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editCoverFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (material) {
      setTitle(material.title);
      setCategory(material.category || 'lesson');
      setBranch(material.branch);
      setYearLevel(
        material.yearLevel ||
        (material.branch?.includes('مشترك') || material.branch?.includes('1AS')
          ? 'السنة الأولى ثانوي'
          : material.branch?.includes('2AS')
          ? 'السنة الثانية ثانوي'
          : 'السنة الثالثة ثانوي')
      );
      setSubjectName(material.subjectName);
      setUnitOrLesson(material.unitOrLesson);
      setDescription(material.description || '');
      setCoverUrl(material.coverUrl || '');
      setIsPaid(Boolean(material.isPaid));
      setPrice(material.price || 0);
      setCustomUnit('');
      setError(null);
    }
  }, [material]);

  if (!isOpen || !material) return null;

  const handleCoverFileUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('يرجى اختيار ملف صورة صالح (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('حجم الصورة كبير جداً (الأقصى 5 ميغابايت).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) setCoverUrl(result);
    };
    reader.onerror = () => {
      setError('تعذر قراءة ملف الصورة من جهازك.');
    };
    reader.readAsDataURL(file);
  };

  // Subjects for chosen branch
  const availableSubjects = initialCurriculumSeed.filter(
    (s) => normalizeBranchName(s.branchNameAr) === normalizeBranchName(branch)
  );

  // Units for chosen subject
  const availableUnits = getUnitsForSubject(subjectName, branch);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('يرجى إدخال عنوان المحتوى.');
      return;
    }
    if (!branch) {
      setError('يرجى تحديد الشعبة.');
      return;
    }
    if (!subjectName) {
      setError('يرجى تحديد المادة.');
      return;
    }

    const finalUnit = customUnit.trim() || unitOrLesson || 'عام';

    setIsSubmitting(true);
    setError(null);
    try {
      await onSave(material.id, {
        title: title.trim(),
        category,
        branch,
        yearLevel,
        subjectName,
        unitOrLesson: finalUnit,
        unit: finalUnit,
        playlist: finalUnit,
        description: description.trim(),
        coverUrl: coverUrl.trim(),
        isPaid,
        price: isPaid ? Number(price) || 0 : 0,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ التعديلات.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="admin-code-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{ zIndex: 115 }}
    >
      <div
        className="glass-card edit-material-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '95%',
          maxWidth: 620,
          background: 'var(--bg-surface-elevated)',
          border: '1px solid var(--border-gold)',
          borderRadius: 'var(--radius-2xl)',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.7), var(--shadow-glow-purple)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--bg-surface)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 'var(--radius-md)',
                background: 'rgba(245, 158, 11, 0.15)',
                border: '1px solid var(--border-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-gold-400)',
              }}
            >
              <Edit3 size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                تعديل بيانات المحتوى التعليمي
              </h2>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {material.type === 'pdf' ? 'ملف PDF' : 'مقطع فيديو'} — {material.fileName}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="admin-modal-close"
            style={{
              width: 34,
              height: 34,
              borderRadius: 'var(--radius-md)',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {error && (
            <div
              style={{
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#f87171',
                fontSize: '0.85rem',
              }}
            >
              {error}
            </div>
          )}

          {/* Title */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
              عنوان الدرس / المحتوى <span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              className="form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: ملخص شامل في المتتاليات العددية"
              required
            />
          </div>

          {/* Category (Lesson vs Exercise) */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
              تصنيف المحتوى
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <button
                type="button"
                className={`cycle-chip-btn ${category === 'lesson' ? 'is-active' : ''}`}
                onClick={() => setCategory('lesson')}
                style={{ padding: '0.65rem 1rem', fontSize: '0.9rem', justifyContent: 'center' }}
              >
                <span>درس بيداغوجي (شرح)</span>
              </button>
              <button
                type="button"
                className={`cycle-chip-btn ${category === 'exercise' ? 'is-active' : ''}`}
                onClick={() => setCategory('exercise')}
                style={{ padding: '0.65rem 1rem', fontSize: '0.9rem', justifyContent: 'center' }}
              >
                <span>تمرين / حل نموذجي</span>
              </button>
            </div>
          </div>

          {/* Academic Year Selector */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
              السنة الدراسية <span className="required-asterisk">*</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
              {SECONDARY_YEAR_OPTIONS.map((yr) => {
                const isSelected = yearLevel === yr.id;
                return (
                  <button
                    key={yr.id}
                    type="button"
                    onClick={() => {
                      setYearLevel(yr.id);
                      if (yr.id === 'السنة الأولى ثانوي' && !branch.includes('مشترك')) {
                        setBranch('جذع مشترك علوم وتكنولوجيا');
                      } else if (yr.id === 'السنة الثانية ثانوي' && !branch.includes('2AS')) {
                        setBranch('شعبة علوم تجريبية (2AS)');
                      } else if (yr.id === 'السنة الثالثة ثانوي' && !branch.includes('BAC')) {
                        setBranch('شعبة علوم تجريبية (BAC)');
                      }
                    }}
                    style={{
                      padding: '0.55rem 0.75rem',
                      borderRadius: 'var(--radius-md)',
                      border: isSelected ? '1.5px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                      background: isSelected ? 'rgba(245, 158, 11, 0.22)' : 'rgba(0, 0, 0, 0.25)',
                      color: isSelected ? 'var(--color-gold-400)' : 'var(--text-secondary)',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontSize: '0.82rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    <span>{yr.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Branch & Subject Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                الشعبة المقررة <span className="required-asterisk">*</span>
              </label>
              <select
                className="form-input"
                value={branch}
                onChange={(e) => {
                  setBranch(e.target.value);
                  const firstSub = initialCurriculumSeed.find(
                    (s) => normalizeBranchName(s.branchNameAr) === normalizeBranchName(e.target.value)
                  );
                  if (firstSub) setSubjectName(firstSub.subjectNameAr);
                }}
              >
                {ALL_BRANCHES.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                المادة <span className="required-asterisk">*</span>
              </label>
              <select
                className="form-input"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
              >
                {availableSubjects.map((s) => (
                  <option key={s.id} value={s.subjectNameAr}>{s.subjectNameAr}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Unit / Lesson */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
              الدرس أو المحور الدراسي <span className="required-asterisk">*</span>
            </label>
            <select
              className="form-input"
              value={unitOrLesson}
              onChange={(e) => {
                setUnitOrLesson(e.target.value);
                if (e.target.value !== '__custom__') setCustomUnit('');
              }}
            >
              {availableUnits.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
              <option value="__custom__">+ محور / درس آخر مخصص...</option>
            </select>

            {unitOrLesson === '__custom__' && (
              <input
                type="text"
                className="form-input"
                style={{ marginTop: '0.5rem' }}
                placeholder="اكتب اسم المحور أو الدرس هنا..."
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value)}
                autoFocus
              />
            )}
          </div>

          {/* Cover for Material */}
          <div className="form-group" style={{ margin: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <label className="form-label" style={{ margin: 0, fontWeight: 700, fontSize: '0.88rem' }}>
                صورة الغلاف (Cover)
              </label>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => editCoverFileRef.current?.click()}
                  style={{
                    background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.25), rgba(217, 119, 6, 0.15))',
                    border: '1px solid var(--border-gold)',
                    color: 'var(--color-gold-400)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.25rem 0.65rem',
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <Upload size={13} />
                  <span>رفع صورة من جهازك</span>
                </button>
                <input
                  ref={editCoverFileRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleCoverFileUpload(f);
                  }}
                />
              </div>
            </div>

            <input
              type="text"
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="رابط صورة الغلاف أو اضغط 'رفع صورة من جهازك' لاختيار صورة من جهازك"
              className="form-input"
            />

            {coverUrl && (
              <div
                style={{
                  marginTop: '0.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.4rem 0.65rem',
                  background: 'rgba(0,0,0,0.25)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <img
                  src={coverUrl}
                  alt="Cover Preview"
                  style={{ width: 90, height: 50, objectFit: 'cover', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-gold)' }}
                />
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: '0.78rem', color: '#34d399', fontWeight: 600, display: 'block' }}>
                    تم تعيين صورة الغلاف بنجاح
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {coverUrl.startsWith('data:') ? 'صورة مرفوعة من جهازك المحلي' : 'رابط صورة خارجي'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCoverUrl('');
                    if (editCoverFileRef.current) editCoverFileRef.current.value = '';
                  }}
                  style={{
                    background: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#ef4444',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.2rem 0.5rem',
                    fontSize: '0.72rem',
                    cursor: 'pointer',
                  }}
                >
                  إزالة
                </button>
              </div>
            )}
          </div>

          {/* Access Mode: Free vs Paid */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label" style={{ fontWeight: 700, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span>نوع إتاحة المحتوى للتلاميذ*</span>
              <span style={{ fontSize: '0.75rem', color: isPaid ? 'var(--color-gold-400)' : '#34d399', fontWeight: 800 }}>
                ({isPaid ? 'محتوى مدفوع يتطلب شراء' : 'محتوى مجاني متاح للجميع'})
              </span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: isPaid ? '0.75rem' : 0 }}>
              <button
                type="button"
                onClick={() => setIsPaid(false)}
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  border: !isPaid ? '2px solid #10b981' : '1px solid var(--border-subtle)',
                  background: !isPaid ? 'rgba(16, 185, 129, 0.15)' : 'rgba(0, 0, 0, 0.25)',
                  color: !isPaid ? '#34d399' : 'var(--text-secondary)',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                }}
              >
                <span>مجاني (متاح مباشرة)</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPaid(true)}
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  border: isPaid ? '2px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                  background: isPaid ? 'rgba(245, 158, 11, 0.15)' : 'rgba(0, 0, 0, 0.25)',
                  color: isPaid ? 'var(--color-gold-400)' : 'var(--text-secondary)',
                  fontWeight: 800,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.45rem',
                }}
              >
                <span>مدفوع (يتطلب تسجيل وشراء)</span>
              </button>
            </div>

            {isPaid && (
              <div style={{ marginTop: '0.5rem', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: 'var(--radius-md)', padding: '0.75rem' }}>
                <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--color-gold-400)', fontWeight: 700, marginBottom: '0.35rem' }}>
                  سعر الدورة / المحتوى (بالدينار الجزائري دج)*
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="number"
                    min="100"
                    step="100"
                    required={isPaid}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="مثال: 2000"
                    className="form-input"
                    style={{ flex: 1, fontWeight: 800, fontSize: '1rem', color: 'var(--color-gold-400)' }}
                  />
                  <span style={{ fontWeight: 800, color: 'var(--color-gold-400)', fontSize: '0.9rem' }}>دج</span>
                </div>
              </div>
            )}
          </div>

          {/* Optional Description */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label" style={{ fontWeight: 700, fontSize: '0.88rem' }}>
              ملاحظات أو توجيهات إضافية للتلاميذ (اختياري)
            </label>
            <textarea
              className="form-input"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اكتب إرشادات أو ملاحظات تظهر للطلاب عند فتح المحتوى..."
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* Footer Actions */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
            <Button
              type="button"
              variant="glass"
              size="md"
              onClick={onClose}
              disabled={isSubmitting}
            >
              إلغاء
            </Button>

            <Button
              type="submit"
              variant="primary-glow"
              size="md"
              leftIcon={<CheckCircle2 size={16} />}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'جاري الحفظ...' : 'حفظ التعديلات'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

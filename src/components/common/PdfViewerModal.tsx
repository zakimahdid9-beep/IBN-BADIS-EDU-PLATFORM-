import React, { useEffect, useState, useMemo } from 'react';
import type { TeacherMaterial } from '../../types/material';
import { X, FileText, GraduationCap, Layers, ShieldCheck, Lock } from 'lucide-react';
import { ProtectedMediaShield } from './ProtectedMediaShield';
import { antiCaptureService } from '../../services/antiCaptureService';
import { courseEnrollmentService } from '../../services/courseEnrollmentService';
import { useAuth } from '../../context/AuthContext';

interface PdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  material: TeacherMaterial | null;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({ isOpen, onClose, material }) => {
  const { user, profile } = useAuth();
  const [streamUrl, setStreamUrl] = useState<string>('');
  const [streamError, setStreamError] = useState<string | null>(null);

  const studentContact = useMemo(() => {
    return (
      profile?.email ||
      profile?.phone ||
      user?.email ||
      courseEnrollmentService.getActiveStudentContact() ||
      ''
    );
  }, [profile?.email, profile?.phone, user?.email]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Request expiring signed streaming token for protected PDF document viewing
  useEffect(() => {
    let isCancelled = false;
    setStreamError(null);
    setStreamUrl('');

    const rawUrl = material?.fileUrl || '';
    const needsServerToken = Boolean(material?.id) && (rawUrl.startsWith('/uploads/materials/') || material?.isPaid);

    const acquireSecureToken = async () => {
      if (!material?.id) {
        setStreamUrl(rawUrl);
        return;
      }
      if (needsServerToken) {
        const result = await antiCaptureService.getMediaStreamToken(material.id, studentContact);
        if (isCancelled) return;
        if (result?.status === 403) {
          setStreamError(result.error || 'هذا المستند مدفوع ويتطلب تأكيد الاشتراك للوصول إليه.');
          return;
        }
        if (result?.streamUrl) {
          setStreamUrl(result.streamUrl);
          return;
        }
      }
      if (!isCancelled) {
        setStreamUrl(rawUrl);
      }
    };

    if (isOpen && material) {
      acquireSecureToken();
    }

    return () => {
      isCancelled = true;
    };
  }, [isOpen, material, studentContact]);

  if (!isOpen || !material) return null;

  return (
    <div
      className="admin-code-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{ zIndex: 110 }}
    >
      <div
        className="glass-card pdf-viewer-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '95%',
          maxWidth: 960,
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg-surface-elevated)',
          border: '1px solid var(--border-gold)',
          borderRadius: 'var(--radius-2xl)',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6), var(--shadow-glow-purple)',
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
            gap: '1rem',
            background: 'var(--bg-surface)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flex: 1, minWidth: 0 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 'var(--radius-lg)',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ef4444',
                flexShrink: 0,
              }}
            >
              <FileText size={24} />
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '2px' }}>
                <span className="badge-gold" style={{ fontSize: '0.72rem', padding: '0.15rem 0.5rem' }}>
                  <Layers size={10} />
                  <span>{material.branch}</span>
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-primary-300)', fontWeight: 700 }}>
                  {material.subjectName} — {material.unitOrLesson}
                </span>

                <span
                  style={{
                    background: 'rgba(234, 179, 8, 0.15)',
                    color: 'var(--color-gold-400)',
                    border: '1px solid rgba(234, 179, 8, 0.3)',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.7rem',
                    padding: '0.1rem 0.5rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}
                >
                  <ShieldCheck size={11} />
                  <span>مستند محمي</span>
                </span>
              </div>
              <h2
                style={{
                  fontSize: '1.15rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  margin: 0,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {material.title}
              </h2>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
            {/* Protection Status Badge */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.45rem 0.85rem',
                borderRadius: 'var(--radius-lg)',
                background: 'rgba(234, 179, 8, 0.12)',
                color: 'var(--color-gold-400)',
                fontSize: '0.8rem',
                fontWeight: 700,
                border: '1px solid rgba(234, 179, 8, 0.3)',
              }}
            >
              <ShieldCheck size={14} />
              <span>مكافحة التصوير والتحميل نشطة</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="admin-modal-close"
              aria-label="إغلاق المعاينة"
              style={{
                width: 36,
                height: 36,
                borderRadius: 'var(--radius-md)',
                background: 'rgba(255, 255, 255, 0.06)',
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
        </div>

        {/* PDF Embedded Frame Protected with Anti-Capture Shield */}
        <div style={{ flex: 1, minHeight: 480, height: '65vh', position: 'relative', background: '#1e1b2e', overflow: 'hidden' }}>
          <ProtectedMediaShield
            materialId={material.id}
            materialTitle={material.title}
          >
            {streamError ? (
              <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center', color: '#fff', gap: '0.75rem' }}>
                <Lock size={34} style={{ color: 'var(--color-gold-400)' }} />
                <p style={{ margin: 0, fontWeight: 700, maxWidth: 420 }}>{streamError}</p>
              </div>
            ) : !streamUrl ? (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontWeight: 700 }}>
                جاري تجهيز المستند...
              </div>
            ) : (
              <iframe
                src={`${streamUrl}#toolbar=0&navpanes=0&scrollbar=1`}
                title={material.title}
                onContextMenu={(e) => e.preventDefault()}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  display: 'block',
                  background: '#1e1b2e',
                }}
              />
            )}
          </ProtectedMediaShield>
        </div>

        {/* Footer info bar */}
        <div
          style={{
            padding: '0.85rem 1.5rem',
            borderTop: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            fontSize: '0.82rem',
            color: 'var(--text-muted)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <GraduationCap size={15} style={{ color: 'var(--color-gold-400)' }} />
            <span>الأستاذ: <strong style={{ color: 'var(--text-primary)' }}>{material.teacherName}</strong></span>
            <span>•</span>
            <span>الملف: <span dir="ltr">{material.fileName}</span></span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-gold-400)', fontWeight: 600 }}>
            <Lock size={13} />
            <span>مستند دراسي محمي وموثق بالعلامة المائية الشخصية للتلميذ</span>
          </div>
        </div>
      </div>
    </div>
  );
};

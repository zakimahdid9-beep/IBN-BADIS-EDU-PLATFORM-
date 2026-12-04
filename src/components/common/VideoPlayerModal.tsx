import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import type { TeacherMaterial } from '../../types/material';
import { X, Video, GraduationCap, Layers, ShieldCheck, AlertCircle, RotateCcw, Lock } from 'lucide-react';
import { ProtectedMediaShield } from './ProtectedMediaShield';
import { antiCaptureService } from '../../services/antiCaptureService';
import { materialsService } from '../../services/materialsService';
import { courseEnrollmentService } from '../../services/courseEnrollmentService';
import { useAuth } from '../../context/AuthContext';

interface VideoPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  material: TeacherMaterial | null;
}

function parseExternalVideoEmbed(rawUrl: string): string | null {
  if (!rawUrl || (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://'))) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();

    // YouTube watch / short / live / youtu.be links -> standard iframe embed
    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
      if (id) return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`;
    }
    if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
      if (parsed.pathname.startsWith('/embed/')) {
        return rawUrl;
      }
      const vParam = parsed.searchParams.get('v');
      if (vParam) {
        return `https://www.youtube.com/embed/${vParam}?rel=0&modestbranding=1&playsinline=1`;
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'live') && parts[1]) {
        return `https://www.youtube.com/embed/${parts[1]}?rel=0&modestbranding=1&playsinline=1`;
      }
    }

    // Vimeo -> iframe player
    if (host === 'vimeo.com' || host.endsWith('.vimeo.com')) {
      if (host === 'player.vimeo.com') return rawUrl;
      const match = parsed.pathname.match(/\/(\d+)/);
      if (match?.[1]) {
        return `https://player.vimeo.com/video/${match[1]}`;
      }
    }

    // Google Drive preview links -> iframe preview
    if (host === 'drive.google.com') {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      const id = fileMatch?.[1] || parsed.searchParams.get('id');
      if (id) {
        return `https://drive.google.com/file/d/${id}/preview`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({ isOpen, onClose, material }) => {
  const { user, profile } = useAuth();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [streamUrl, setStreamUrl] = useState<string>('');
  const [isLoadingStream, setIsLoadingStream] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const tokenRetryRef = useRef<number>(0);

  const studentContact = useMemo(() => {
    return (
      profile?.email ||
      profile?.phone ||
      user?.email ||
      courseEnrollmentService.getActiveStudentContact() ||
      ''
    );
  }, [profile?.email, profile?.phone, user?.email]);

  const embedUrl = useMemo(() => {
    return parseExternalVideoEmbed(material?.fileUrl || '');
  }, [material?.fileUrl]);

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

  // Pause video on close
  useEffect(() => {
    if (!isOpen && videoRef.current) {
      videoRef.current.pause();
    }
  }, [isOpen]);

  // Reset retry count when opening a different material
  useEffect(() => {
    tokenRetryRef.current = 0;
    setStreamError(null);
    setStreamUrl('');
  }, [material?.id, isOpen]);

  // Acquire expiring signed stream token BEFORE mounting <video src> to avoid mobile double-load failures
  useEffect(() => {
    if (!isOpen || !material) return;

    let isCancelled = false;
    const rawUrl = material.fileUrl || '';
    const isEmbed = Boolean(parseExternalVideoEmbed(rawUrl));
    const needsServerToken = Boolean(material.id) && (rawUrl.startsWith('/uploads/materials/') || material.isPaid);

    const preparePlayback = async () => {
      setStreamError(null);
      setIsLoadingStream(true);
      setIsBuffering(false);

      if (needsServerToken) {
        const result = await antiCaptureService.getMediaStreamToken(material.id, studentContact);
        if (isCancelled) return;

        if (result?.status === 403) {
          setStreamUrl('');
          setStreamError(result.error || 'هذا الفيديو مدفوع ويتطلب تفعيل الاشتراك للوصول إليه.');
          setIsLoadingStream(false);
          return;
        }

        if (result?.streamUrl) {
          setStreamUrl(isEmbed ? rawUrl : result.streamUrl);
          setIsLoadingStream(false);
          return;
        }
      }

      if (isEmbed) {
        if (!isCancelled) {
          setStreamUrl(rawUrl);
          setIsLoadingStream(false);
        }
        return;
      }

      // Resolve blob / IndexedDB / direct URL fallback
      const resolved = await materialsService.resolveFileUrl(material);
      if (!isCancelled) {
        if (resolved) {
          setStreamUrl(resolved);
        } else {
          setStreamError('تعذر العثور على مصدر الفيديو أو الملف غير متوفر حالياً.');
        }
        setIsLoadingStream(false);
      }
    };

    preparePlayback();

    return () => {
      isCancelled = true;
    };
  }, [isOpen, material, studentContact, reloadNonce]);

  const handleShieldStateChange = useCallback((isShielded: boolean) => {
    if (isShielded && videoRef.current) {
      videoRef.current.pause();
    }
  }, []);

  const handleRetryPlayback = useCallback(() => {
    tokenRetryRef.current = 0;
    setStreamError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  const handleVideoError = useCallback(async () => {
    // If stream token failed once (e.g. expired or proxy reset), silently try refreshing the token once
    if (material?.id && streamUrl.startsWith('/api/media/stream/') && tokenRetryRef.current < 1) {
      tokenRetryRef.current += 1;
      const refreshed = await antiCaptureService.getMediaStreamToken(material.id, studentContact);
      if (refreshed?.streamUrl && refreshed.streamUrl !== streamUrl) {
        setStreamUrl(refreshed.streamUrl);
        return;
      }
    }
    setIsBuffering(false);
    setStreamError('تعذر تشغيل هذا الفيديو على جهازك حالياً. يرجى التأكد من اتصال الشبكة أو المحاولة مجدداً.');
  }, [material?.id, streamUrl, studentContact]);

  if (!isOpen || !material) return null;

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 KB';
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div
      className="admin-code-modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{ zIndex: 110, padding: '0.75rem', overflowY: 'auto' }}
    >
      <div
        className="glass-card video-player-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '96%',
          maxWidth: 920,
          maxHeight: '92vh',
          margin: 'auto',
          background: 'var(--bg-surface-elevated)',
          border: '1px solid var(--border-gold)',
          borderRadius: 'var(--radius-2xl)',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.7), var(--shadow-glow-purple)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            background: 'var(--bg-surface)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 0 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 'var(--radius-lg)',
                background: 'rgba(124, 58, 237, 0.2)',
                border: '1px solid var(--border-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-primary-300)',
                flexShrink: 0,
              }}
            >
              <Video size={22} />
            </div>

            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '2px' }}>
                {material.branch && (
                  <span className="badge-gold" style={{ fontSize: '0.72rem', padding: '0.15rem 0.5rem' }}>
                    <Layers size={10} />
                    <span>{material.branch}</span>
                  </span>
                )}
                {(material.subjectName || material.unitOrLesson) && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-primary-300)', fontWeight: 700 }}>
                    {material.subjectName}{material.unitOrLesson ? ` — ${material.unitOrLesson}` : ''}
                  </span>
                )}
                <span
                  style={{
                    background: 'rgba(16, 185, 129, 0.15)',
                    color: 'var(--color-success)',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '0.7rem',
                    padding: '0.1rem 0.5rem',
                    fontWeight: 700,
                  }}
                >
                  {material.category === 'exercise' ? 'تمرين مسجل' : 'درس مسجل'}
                </span>

                {/* Anti-Recording & DRM Protection Indicator Badge */}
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
                  <span>مكافحة التسجيل نشطة</span>
                </span>
              </div>
              <h2
                style={{
                  fontSize: '1.1rem',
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            <button
              type="button"
              onClick={onClose}
              className="admin-modal-close"
              aria-label="إغلاق مشغل الفيديو"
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

        {/* Video Player Container Protected with Anti-Capture Shield */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            background: '#07050e',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 220,
            maxHeight: '62vh',
            aspectRatio: embedUrl && !streamError ? '16 / 9' : undefined,
            overflow: 'hidden',
            flex: '1 1 auto',
          }}
        >
          <ProtectedMediaShield
            materialId={material.id}
            materialTitle={material.title}
            onShieldStateChange={handleShieldStateChange}
          >
            {streamError ? (
              <div
                style={{
                  width: '100%',
                  minHeight: 260,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '2rem 1.5rem',
                  textAlign: 'center',
                  gap: '0.85rem',
                }}
              >
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#f87171',
                  }}
                >
                  {streamError.includes('مدفوع') ? <Lock size={26} /> : <AlertCircle size={28} />}
                </div>
                <p style={{ margin: 0, color: '#fff', fontWeight: 700, maxWidth: 460, lineHeight: 1.6 }}>
                  {streamError}
                </p>
                <button
                  type="button"
                  onClick={handleRetryPlayback}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.55rem 1.25rem',
                    borderRadius: 'var(--radius-full)',
                    background: 'rgba(245, 158, 11, 0.2)',
                    border: '1px solid var(--border-gold)',
                    color: 'var(--color-gold-400)',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={15} />
                  <span>إعادة المحاولة</span>
                </button>
              </div>
            ) : isLoadingStream || !streamUrl ? (
              <div
                style={{
                  width: '100%',
                  minHeight: 260,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.75rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    border: '3px solid rgba(245, 158, 11, 0.25)',
                    borderTopColor: 'var(--color-gold-400)',
                    animation: 'spin 0.8s linear infinite',
                  }}
                />
                <span style={{ fontSize: '0.9rem', fontWeight: 700 }}>جاري تجهيز بث الفيديو...</span>
              </div>
            ) : embedUrl ? (
              <iframe
                src={embedUrl}
                title={material.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                style={{
                  width: '100%',
                  height: '100%',
                  minHeight: 280,
                  maxHeight: '62vh',
                  border: 'none',
                  display: 'block',
                  background: '#000',
                }}
              />
            ) : (
              <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <video
                  key={streamUrl}
                  ref={videoRef}
                  src={streamUrl}
                  poster={material.coverUrl || undefined}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  controlsList="nodownload"
                  disablePictureInPicture
                  x-webkit-airplay="deny"
                  onContextMenu={(e) => e.preventDefault()}
                  onLoadStart={() => setIsBuffering(true)}
                  onLoadedData={() => setIsBuffering(false)}
                  onCanPlay={() => setIsBuffering(false)}
                  onPlaying={() => setIsBuffering(false)}
                  onWaiting={() => setIsBuffering(true)}
                  onError={handleVideoError}
                  style={{
                    width: '100%',
                    maxHeight: '62vh',
                    display: 'block',
                    background: '#000',
                  }}
                >
                  متصفحك لا يدعم تشغيل هذا الفيديو.
                </video>

                {isBuffering && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 12,
                      right: 12,
                      padding: '0.3rem 0.75rem',
                      borderRadius: 'var(--radius-full)',
                      background: 'rgba(0, 0, 0, 0.72)',
                      color: 'var(--color-gold-400)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      pointerEvents: 'none',
                    }}
                  >
                    جاري التحميل...
                  </div>
                )}
              </div>
            )}
          </ProtectedMediaShield>
        </div>

        {/* Description / Footer */}
        <div
          style={{
            padding: '0.9rem 1.25rem',
            borderTop: '1px solid var(--border-subtle)',
            background: 'var(--bg-surface)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            fontSize: '0.85rem',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <GraduationCap size={16} style={{ color: 'var(--color-gold-400)' }} />
            <span>الأستاذ المؤطر: <strong style={{ color: 'var(--text-primary)' }}>{material.teacherName || 'أستاذ المنصة'}</strong></span>
            {material.fileSize > 0 && (
              <>
                <span>•</span>
                <span style={{ color: 'var(--text-muted)' }}>حجم الملف: {formatFileSize(material.fileSize)}</span>
              </>
            )}
          </div>

          {material.description && (
            <p style={{ width: '100%', color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0.25rem 0 0', lineHeight: 1.5 }}>
              {material.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

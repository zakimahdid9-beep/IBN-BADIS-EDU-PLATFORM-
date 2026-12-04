import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { antiCaptureService, type CaptureIncidentType } from '../../services/antiCaptureService';
import { ShieldAlert, Lock, AlertTriangle } from 'lucide-react';

interface ProtectedMediaShieldProps {
  children: React.ReactNode;
  materialId?: string;
  materialTitle?: string;
  onShieldStateChange?: (isShielded: boolean) => void;
  className?: string;
  style?: React.CSSProperties;
}

export const ProtectedMediaShield: React.FC<ProtectedMediaShieldProps> = ({
  children,
  materialId,
  materialTitle,
  onShieldStateChange,
  className = '',
  style = {},
}) => {
  const { user, profile } = useAuth();

  // Active student identification
  const studentName = profile?.firstName && profile?.lastName
    ? `${profile.firstName} ${profile.lastName}`
    : user?.email || 'تلميذ منصة جيل ابن باديس';
  const studentId = profile?.id || user?.id || 'IBN-BADIS-STUDENT';

  // States
  const [isShielded, setIsShielded] = useState<boolean>(false);
  const [shieldReason, setShieldReason] = useState<string>('');
  const [securityToast, setSecurityToast] = useState<{ message: string; show: boolean }>({ message: '', show: false });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const isFullscreenRef = useRef<boolean>(false);

  // Show transient security warning toast
  const triggerSecurityWarning = useCallback(
    (reason: string, incidentType: CaptureIncidentType) => {
      setSecurityToast({ message: reason, show: true });
      setTimeout(() => setSecurityToast((prev) => ({ ...prev, show: false })), 4500);

      // Log incident to backend audit log
      antiCaptureService.logIncident({
        type: incidentType,
        details: reason,
        studentId,
        studentName,
        materialId,
        materialTitle,
      });
    },
    [studentId, studentName, materialId, materialTitle]
  );

  // Notify parent component of shield state (e.g. to pause video)
  useEffect(() => {
    onShieldStateChange?.(isShielded);
  }, [isShielded, onShieldStateChange]);

  // Activate native Android FLAG_SECURE on mount
  useEffect(() => {
    antiCaptureService.enableNativeFlagSecure();
    return () => {
      antiCaptureService.disableNativeFlagSecure();
    };
  }, []);

  // Anti-Recording & Blur Detection (Preserves native video fullscreen & iframe controls on mobile/desktop)
  useEffect(() => {
    let blurTimer: number | null = null;

    const isMediaFullscreenActive = (): boolean => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        mozFullScreenElement?: Element | null;
      };
      if (doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || isFullscreenRef.current) {
        return true;
      }
      const videoEl = containerRef.current?.querySelector('video') as (HTMLVideoElement & { webkitDisplayingFullscreen?: boolean }) | null;
      return Boolean(videoEl?.webkitDisplayingFullscreen);
    };

    const handleFullscreenChange = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        mozFullScreenElement?: Element | null;
      };
      isFullscreenRef.current = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement);
      if (isFullscreenRef.current) {
        setIsShielded(false);
        setShieldReason('');
      }
    };

    const handleVideoBeginFullscreen = () => {
      isFullscreenRef.current = true;
      setIsShielded(false);
      setShieldReason('');
    };

    const handleVideoEndFullscreen = () => {
      isFullscreenRef.current = false;
    };

    const handleWindowBlur = () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      // Defer slightly so native fullscreen / embedded iframe focus transitions settle first
      blurTimer = window.setTimeout(() => {
        if (document.hasFocus()) return;
        if (isMediaFullscreenActive()) return;
        const activeEl = document.activeElement;
        if (activeEl && containerRef.current?.contains(activeEl)) {
          return;
        }
        setIsShielded(true);
        setShieldReason('تم حجب الشاشة مؤقتاً لفقدان تركيز النافذة أو تشغيل أداة تسجيل خارجية.');
        antiCaptureService.clearClipboard();
      }, 120);
    };

    const handleWindowFocus = () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      setIsShielded(false);
      setShieldReason('');
    };

    const handleVisibilityChange = () => {
      if (document.hidden && !isMediaFullscreenActive()) {
        setIsShielded(true);
        setShieldReason('المحتوى محمي — تم حجب الشاشة لمنع التسجيل في الخلفية.');
        antiCaptureService.clearClipboard();
      } else if (!document.hidden) {
        setIsShielded(false);
        setShieldReason('');
      }
    };

    const videoEl = containerRef.current?.querySelector('video');
    videoEl?.addEventListener('webkitbeginfullscreen', handleVideoBeginFullscreen);
    videoEl?.addEventListener('webkitendfullscreen', handleVideoEndFullscreen);

    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);

    return () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      videoEl?.removeEventListener('webkitbeginfullscreen', handleVideoBeginFullscreen);
      videoEl?.removeEventListener('webkitendfullscreen', handleVideoEndFullscreen);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Keyboard shortcut interception (PrintScreen, Win+Shift+S, Meta+Shift+3/4/5, Ctrl+P, Ctrl+S, DevTools)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. PrintScreen key
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        e.preventDefault();
        antiCaptureService.clearClipboard();
        setIsShielded(true);
        setShieldReason('تم رصد محاولة التقاط شاشة (PrintScreen). تم مسح الحافظة وحجب المحتوى.');
        triggerSecurityWarning('تم منع التقاط الشاشة وحماية المحتوى التعليمي.', 'SCREENSHOT_ATTEMPT_DETECTED');
        setTimeout(() => setIsShielded(false), 3000);
        return;
      }

      // 2. Print dialog: Ctrl+P / Cmd+P
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        e.stopPropagation();
        triggerSecurityWarning('طباعة المستندات والفيديوهات التعليمية معطلة لحماية حقوق النشر.', 'PRINT_ATTEMPT_DETECTED');
        return;
      }

      // 3. Save page: Ctrl+S / Cmd+S
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        e.stopPropagation();
        triggerSecurityWarning('حفظ المحتوى التعليمي محظور ومحمي بالمنصة.', 'SCREENSHOT_ATTEMPT_DETECTED');
        return;
      }

      // 4. Windows Snipping Tool: Win + Shift + S or Mac screenshot: Cmd + Shift + 3/4/5
      if (
        (e.key === 'S' || e.key === 's' || e.key === '3' || e.key === '4' || e.key === '5') &&
        (e.shiftKey && (e.metaKey || (e as any).windowsKey))
      ) {
        antiCaptureService.clearClipboard();
        setIsShielded(true);
        setShieldReason('تم رصد محاولة تصوير شاشة بالنظام. تم حجب المحتوى مؤقتاً.');
        triggerSecurityWarning('تم رصد محاولة تصوير شاشة وحجب المحتوى فورياً.', 'SCREENSHOT_ATTEMPT_DETECTED');
        setTimeout(() => setIsShielded(false), 3500);
        return;
      }

      // 5. DevTools shortcut: F12 or Ctrl+Shift+I/J/C or Cmd+Option+I
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I', 'i', 'J', 'j', 'C', 'c'].includes(e.key)) ||
        ((e.ctrlKey || e.metaKey) && (e.key === 'U' || e.key === 'u'))
      ) {
        e.preventDefault();
        e.stopPropagation();
        triggerSecurityWarning('أدوات الفحص والتطوير معطلة لحماية حقوق المحتوى.', 'DEVTOOLS_INSPECTION_ATTEMPT');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        antiCaptureService.clearClipboard();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
    };
  }, [triggerSecurityWarning]);

  return (
    <div
      ref={containerRef}
      className={`protected-media-container protected-content-unselectable ${className}`}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onDragStart={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        overflow: 'hidden',
        background: '#07050e',
        ...style,
      }}
    >
      {/* Target Content (Video or PDF) */}
      <div
        style={{
          width: '100%',
          height: '100%',
          filter: isShielded ? 'blur(28px) grayscale(100%)' : 'none',
          opacity: isShielded ? 0.05 : 1,
          transition: 'filter 0.2s ease, opacity 0.2s ease',
          pointerEvents: isShielded ? 'none' : 'auto',
        }}
      >
        {children}
      </div>

      {/* Active Privacy Blackout Shield (Activated on blur, overlay, screen recorder, or screenshot key) */}
      {isShielded && (
        <div
          className="protected-media-shield-blackout"
          onClick={() => {
            setIsShielded(false);
            window.focus();
          }}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(6, 4, 14, 0.96)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            zIndex: 40,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            textAlign: 'center',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '2px solid rgba(239, 68, 68, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ef4444',
              marginBottom: '1.25rem',
              boxShadow: '0 0 30px rgba(239, 68, 68, 0.3)',
            }}
          >
            <ShieldAlert size={34} />
          </div>

          <h3
            style={{
              fontSize: '1.3rem',
              fontWeight: 800,
              color: '#ffffff',
              marginBottom: '0.6rem',
            }}
          >
            حماية الخصوصية ومكافحة التسجيل نشطة
          </h3>

          <p
            style={{
              maxWidth: 480,
              color: 'rgba(255, 255, 255, 0.75)',
              fontSize: '0.9rem',
              lineHeight: 1.6,
              marginBottom: '1.25rem',
            }}
          >
            {shieldReason || 'تم حجب الشاشة لمنع التقاط وتسجيل المحتوى التعليمي. المحتوى مرخص حصرياً للتلميذ المشترك.'}
          </p>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.5rem 1.25rem',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              borderRadius: '999px',
              fontSize: '0.85rem',
              color: '#facc15',
              fontWeight: 700,
            }}
          >
            <Lock size={15} />
            <span>انقر داخل الشاشة لاستئناف المشاهدة</span>
          </div>
        </div>
      )}

      {/* Security Toast Warning Banner */}
      {securityToast.show && (
        <div
          style={{
            position: 'absolute',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(220, 38, 38, 0.95)',
            color: '#ffffff',
            padding: '0.65rem 1.25rem',
            borderRadius: '999px',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            fontSize: '0.85rem',
            fontWeight: 700,
            boxShadow: '0 8px 30px rgba(0, 0, 0, 0.6)',
            zIndex: 50,
            pointerEvents: 'none',
            animation: 'fadeInDown 0.3s ease',
            whiteSpace: 'nowrap',
          }}
        >
          <AlertTriangle size={18} />
          <span>{securityToast.message}</span>
        </div>
      )}
    </div>
  );
};


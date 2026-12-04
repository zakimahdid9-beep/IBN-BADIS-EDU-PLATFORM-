// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — ANTI-CAPTURE & CONTENT PROTECTION SERVICE
// Defenses against Screenshots, Screen Recording, DevTools Inspection & Unauthorized Copies
// ==============================================================================

export type CaptureIncidentType =
  | 'SCREENSHOT_ATTEMPT_DETECTED'
  | 'SCREEN_RECORDING_DETECTED'
  | 'PRINT_ATTEMPT_DETECTED'
  | 'WINDOW_BLUR_OVERLAY_TRIGGER'
  | 'DEVTOOLS_INSPECTION_ATTEMPT'
  | 'TAMPER_DETECTION_TRIGGER';

export interface IncidentPayload {
  type: CaptureIncidentType;
  details?: string;
  studentId?: string;
  studentName?: string;
  materialId?: string;
  materialTitle?: string;
}

// Global declaration for Native Android / Capacitor / WebView bridge
declare global {
  interface Window {
    Android?: {
      enableFlagSecure?: () => void;
      disableFlagSecure?: () => void;
      isNativeApp?: () => boolean;
    };
    Capacitor?: {
      Plugins?: {
        ScreenProtection?: {
          enable?: () => Promise<void>;
          disable?: () => Promise<void>;
        };
      };
    };
  }
}

export interface MediaStreamTokenResult {
  streamUrl: string;
  token: string;
  expiresInSeconds: number;
  error?: string;
  status?: number;
}

function getSafeAuthHeadersForMedia(): { headers: Record<string, string>; fallbackContact: string } {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  let fallbackContact = '';

  if (typeof window === 'undefined') {
    return { headers, fallbackContact };
  }

  try {
    // 1. Admin verification header (only when admin session is actively verified)
    if (sessionStorage.getItem('ibn_badis_admin_verified_code') === '1602') {
      headers['x-admin-key'] = '1602';
      const adminToken = sessionStorage.getItem('ibn_badis_admin_token') || localStorage.getItem('ibn_badis_admin_token');
      if (adminToken) headers['Authorization'] = `Bearer ${adminToken}`;
    }

    // 2. Teacher verification headers (so teachers can preview their own paid/free videos)
    const activeTeacherRaw = sessionStorage.getItem('ibn_badis_active_teacher_session');
    if (activeTeacherRaw) {
      const teacher = JSON.parse(activeTeacherRaw);
      if (teacher?.code) headers['x-teacher-code'] = teacher.code;
    }
    if (!headers['Authorization']) {
      const teacherToken = sessionStorage.getItem('ibn_badis_teacher_token') || localStorage.getItem('ibn_badis_teacher_token');
      if (teacherToken) headers['Authorization'] = `Bearer ${teacherToken}`;
    }

    // 3. Student JWT session token + contact fallback
    if (!headers['Authorization']) {
      const studentToken = sessionStorage.getItem('ibn_badis_auth_token') || localStorage.getItem('ibn_badis_auth_token');
      if (studentToken) headers['Authorization'] = `Bearer ${studentToken}`;
    }

    fallbackContact = localStorage.getItem('ibn_badis_active_student_contact') || '';
    if (!fallbackContact) {
      const profileRaw = localStorage.getItem('ibn_badis_active_profile');
      if (profileRaw) {
        const p = JSON.parse(profileRaw);
        fallbackContact = p?.email || p?.phone || '';
      }
    }
  } catch {
    // Storage access guard
  }

  return { headers, fallbackContact };
}

export const antiCaptureService = {
  /**
   * Request an expiring HMAC signed token for secure media streaming
   */
  async getMediaStreamToken(
    materialId: string,
    studentContact?: string
  ): Promise<MediaStreamTokenResult | null> {
    try {
      const { headers, fallbackContact } = getSafeAuthHeadersForMedia();
      const effectiveContact = (studentContact || fallbackContact || '').trim();

      const res = await fetch('/api/media/token', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          materialId,
          studentContact: effectiveContact || undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.streamUrl) {
        return {
          streamUrl: data.streamUrl,
          token: data.token,
          expiresInSeconds: data.expiresInSeconds || 14400,
        };
      }

      return {
        streamUrl: '',
        token: '',
        expiresInSeconds: 0,
        error: data.error || `تعذر الحصول على تصريح التشغيل (${res.status})`,
        status: res.status,
      };
    } catch (err) {
      console.warn('Could not acquire media token:', err);
    }
    return null;
  },

  /**
   * Log suspicious activity or screenshot attempt to the backend audit engine
   */
  async logIncident(payload: IncidentPayload): Promise<void> {
    try {
      await fetch('/api/security/log-incident', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      // Non-blocking
    }
  },

  /**
   * Activate native Android FLAG_SECURE if running in a native Android WebView wrapper
   * This forces Android OS to render a 100% black frame to Mobizen, AZ Recorder & screenshots
   */
  enableNativeFlagSecure(): void {
    if (typeof window === 'undefined') return;

    try {
      if (window.Android?.enableFlagSecure) {
        window.Android.enableFlagSecure();
      } else if (window.Capacitor?.Plugins?.ScreenProtection?.enable) {
        window.Capacitor.Plugins.ScreenProtection.enable();
      }
    } catch (err) {
      console.warn('Native FLAG_SECURE activation note:', err);
    }
  },

  /**
   * Release native Android FLAG_SECURE when exiting protected media view
   */
  disableNativeFlagSecure(): void {
    if (typeof window === 'undefined') return;

    try {
      if (window.Android?.disableFlagSecure) {
        window.Android.disableFlagSecure();
      } else if (window.Capacitor?.Plugins?.ScreenProtection?.disable) {
        window.Capacitor.Plugins.ScreenProtection.disable();
      }
    } catch (err) {
      console.warn('Native FLAG_SECURE release note:', err);
    }
  },

  /**
   * Clear system clipboard on suspected screenshot key presses
   */
  async clearClipboard(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText('');
      } catch {
        // May fail if document does not have focus
      }
    }
  },

  /**
   * Formats watermark display text for a student
   */
  generateWatermarkText(studentName?: string, studentId?: string, contact?: string): string {
    const name = (studentName || 'تلميذ منصة ابن باديس').trim();
    const id = (studentId || contact || 'IBN-BADIS-STUDENT').trim();
    const dateStr = new Date().toLocaleDateString('ar-DZ', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    return `${name} • (${id}) • مدرسة جيل ابن باديس • ${dateStr}`;
  },
};


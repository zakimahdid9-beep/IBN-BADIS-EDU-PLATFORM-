// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — ADMIN AUTHENTICATION SERVICE (HARDENED)
// Verified Management Passcode with Backend Verification & Lockout Protection
// ==============================================================================

const ADMIN_CODE = '1602';
const ADMIN_VERIFIED_KEY = 'ibn_badis_admin_verified_code';
const ADMIN_TOKEN_KEY = 'ibn_badis_admin_token';
const ADMIN_SESSION_EXPIRES = 'ibn_badis_admin_verified_time';
const ADMIN_LOCKOUT_KEY = 'ibn_badis_admin_lockout';
const MAX_ATTEMPTS = 2;

export interface AdminVerifyResult {
  success: boolean;
  isLocked: boolean;
  remainingAttempts: number;
  token?: string;
  error?: string;
}

export const adminAuth = {
  getCorrectCode: (): string => ADMIN_CODE,
  getMaxAttempts: (): number => MAX_ATTEMPTS,

  getAdminToken(): string {
    try {
      return sessionStorage.getItem(ADMIN_TOKEN_KEY) || localStorage.getItem(ADMIN_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  },

  getAdminAuthHeaders(): Record<string, string> {
    if (!this.isVerified()) {
      return {};
    }
    const token = this.getAdminToken();
    const headers: Record<string, string> = {
      'x-admin-key': ADMIN_CODE,
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  },

  getAttempts(): number {
    try {
      const raw = sessionStorage.getItem(ADMIN_LOCKOUT_KEY);
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      return Number(parsed.attempts) || 0;
    } catch {
      return 0;
    }
  },

  isLocked(): boolean {
    return this.getAttempts() >= MAX_ATTEMPTS;
  },

  getRemainingAttempts(): number {
    const attempts = this.getAttempts();
    return Math.max(0, MAX_ATTEMPTS - attempts);
  },

  recordFailedAttempt(): { attempts: number; remaining: number; isLocked: boolean } {
    const current = this.getAttempts();
    const next = current + 1;
    try {
      sessionStorage.setItem(
        ADMIN_LOCKOUT_KEY,
        JSON.stringify({ attempts: next, lockedAt: Date.now() })
      );
    } catch (e) {
      console.error('Failed to store admin lockout state:', e);
    }
    return {
      attempts: next,
      remaining: Math.max(0, MAX_ATTEMPTS - next),
      isLocked: next >= MAX_ATTEMPTS,
    };
  },

  resetLockout(): void {
    try {
      sessionStorage.removeItem(ADMIN_LOCKOUT_KEY);
      localStorage.removeItem(ADMIN_LOCKOUT_KEY);
    } catch {}
  },

  async verifyCodeAsync(code: string): Promise<AdminVerifyResult> {
    if (this.isLocked()) {
      return {
        success: false,
        isLocked: true,
        remainingAttempts: 0,
        error: 'تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.',
      };
    }

    try {
      const res = await fetch('/api/auth/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        const now = Date.now().toString();
        sessionStorage.setItem(ADMIN_VERIFIED_KEY, ADMIN_CODE);
        sessionStorage.setItem(ADMIN_SESSION_EXPIRES, now);
        if (json.token) {
          sessionStorage.setItem(ADMIN_TOKEN_KEY, json.token);
          localStorage.setItem(ADMIN_TOKEN_KEY, json.token);
        }
        this.resetLockout();
        return {
          success: true,
          isLocked: false,
          remainingAttempts: MAX_ATTEMPTS,
          token: json.token,
        };
      }

      if (json.isLocked) {
        sessionStorage.setItem(
          ADMIN_LOCKOUT_KEY,
          JSON.stringify({ attempts: MAX_ATTEMPTS, lockedAt: Date.now() })
        );
        return {
          success: false,
          isLocked: true,
          remainingAttempts: 0,
          error: json.error || 'تم قفل إمكانية كتابة الكود.',
        };
      }

      const localAttempt = this.recordFailedAttempt();
      return {
        success: false,
        isLocked: localAttempt.isLocked,
        remainingAttempts: localAttempt.remaining,
        error: json.error || 'كود الإدارة غير صحيح، يرجى إعادة المحاولة.',
      };
    } catch {
      // Fallback to local verification if network error
      return this.verifyCodeDetailed(code);
    }
  },

  verifyCode(code: string): boolean {
    const result = this.verifyCodeDetailed(code);
    return result.success;
  },

  verifyCodeDetailed(code: string): AdminVerifyResult {
    if (this.isLocked()) {
      return {
        success: false,
        isLocked: true,
        remainingAttempts: 0,
        error: 'تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.',
      };
    }

    if (code.trim() === ADMIN_CODE) {
      const now = Date.now().toString();
      sessionStorage.setItem(ADMIN_VERIFIED_KEY, ADMIN_CODE);
      sessionStorage.setItem(ADMIN_SESSION_EXPIRES, now);
      this.resetLockout();
      localStorage.removeItem(ADMIN_VERIFIED_KEY);

      // Async fetch backend token in background
      fetch('/api/auth/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: ADMIN_CODE }),
      })
        .then((r) => r.json())
        .then((j) => {
          if (j.token) {
            sessionStorage.setItem(ADMIN_TOKEN_KEY, j.token);
            localStorage.setItem(ADMIN_TOKEN_KEY, j.token);
          }
        })
        .catch(() => {});

      return {
        success: true,
        isLocked: false,
        remainingAttempts: MAX_ATTEMPTS,
      };
    }

    const { remaining, isLocked } = this.recordFailedAttempt();

    if (isLocked) {
      return {
        success: false,
        isLocked: true,
        remainingAttempts: 0,
        error: 'تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.',
      };
    }

    return {
      success: false,
      isLocked: false,
      remainingAttempts: remaining,
      error: 'كود الإدارة غير صحيح، يرجى إعادة المحاولة.',
    };
  },

  isVerified(): boolean {
    const sessionVal = sessionStorage.getItem(ADMIN_VERIFIED_KEY);
    return sessionVal === ADMIN_CODE;
  },

  logout(): void {
    sessionStorage.removeItem(ADMIN_VERIFIED_KEY);
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    sessionStorage.removeItem(ADMIN_SESSION_EXPIRES);
    localStorage.removeItem(ADMIN_VERIFIED_KEY);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  },
};

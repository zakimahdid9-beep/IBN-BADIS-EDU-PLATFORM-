// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — TEACHER AUTHENTICATION & MANAGEMENT SERVICE
// Default Experimental Teacher: صالح يعقوب (Code: 2080)
// ==============================================================================

import { adminAuth } from './adminAuth';

export interface TeacherAccount {
  id: string;
  name: string;
  code: string;
  subject: string;
  branch: string;
  phone?: string;
  email?: string;
  createdAt: string;
}

const TEACHERS_STORAGE_KEY = 'ibn_badis_teachers_list';
const ACTIVE_TEACHER_KEY = 'ibn_badis_active_teacher_session';
const TEACHER_TOKEN_KEY = 'ibn_badis_teacher_token';
const TEACHER_LOCKOUT_KEY = 'ibn_badis_teacher_lockout';
const MAX_TEACHER_ATTEMPTS = 2;

// Clean up any legacy permanent localStorage lockout from prior versions
try {
  localStorage.removeItem(TEACHER_LOCKOUT_KEY);
} catch {}

// Reset lockout state when user exits or reloads the platform
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    try {
      sessionStorage.removeItem(TEACHER_LOCKOUT_KEY);
    } catch {}
  });
}

export const DEFAULT_TEACHERS: TeacherAccount[] = [
  {
    id: 'teacher-2080-saleh-yacoub',
    name: 'صالح يعقوب',
    code: '2080',
    subject: 'التسيير المحاسبي والمالي',
    branch: 'شعبة تسيير واقتصاد (BAC)',
    createdAt: new Date('2026-09-01T08:00:00Z').toISOString(),
  },
  {
    id: 'teacher-6685-allaf-hatem',
    name: 'علّاف حاتم',
    code: '6685',
    subject: 'الفيزياء',
    branch: 'شعبة علوم تجريبية (BAC)',
    createdAt: new Date('2026-09-01T08:00:00Z').toISOString(),
  },
  {
    id: 'teacher-7234-salman-djamel',
    name: 'سلمان جمال',
    code: '7234',
    subject: 'الرياضيات',
    branch: 'شعبة علوم تجريبية (BAC)',
    createdAt: new Date('2026-09-01T08:00:00Z').toISOString(),
  },
  {
    id: 'teacher-6743-said-samir',
    name: 'صيد سمير',
    code: '6743',
    subject: 'العربية',
    branch: 'شعبة علوم تجريبية (BAC)',
    createdAt: new Date('2026-09-01T08:00:00Z').toISOString(),
  },
  {
    id: 'teacher-2074-ould-laroussi',
    name: 'ولد لعروسي نذير',
    code: '2074',
    subject: 'الفلسفة',
    branch: 'شعبة علوم تجريبية (BAC)',
    createdAt: new Date('2026-09-01T08:00:00Z').toISOString(),
  },
  {
    id: 'teacher-3791-daoudi-meryem',
    name: 'داودي مريم',
    code: '3791',
    subject: 'الفرنسية',
    branch: 'شعبة علوم تجريبية (BAC)',
    createdAt: new Date('2026-09-01T08:00:00Z').toISOString(),
  },
  {
    id: 'teacher-4273-deghim',
    name: 'دغيم',
    code: '4273',
    subject: 'الإنجليزية',
    branch: 'شعبة علوم تجريبية (BAC)',
    createdAt: new Date('2026-09-01T08:00:00Z').toISOString(),
  },
  {
    id: 'teacher-5731-salima-djarboua',
    name: 'جربوعة سليمة',
    code: '5731',
    subject: 'الرياضيات',
    branch: 'شعبة تسيير واقتصاد (BAC)',
    createdAt: new Date('2026-09-01T08:00:00Z').toISOString(),
  },
  {
    id: 'teacher-8812-abdelli-bachir',
    name: 'عبدلي بشير',
    code: '8812',
    subject: 'العلوم الطبيعية',
    branch: 'شعبة علوم تجريبية (BAC)',
    createdAt: new Date('2026-09-01T08:00:00Z').toISOString(),
  },
];

// Helper to normalize teacher names for flexible matching
export const normalizeTeacherName = (rawName: string): string => {
  const n = (rawName || '').trim().toLowerCase();
  if (n.includes('يعقوب') || n.includes('صالح')) return 'صالح يعقوب';
  if (n.includes('علاف') || n.includes('علّاف') || n.includes('حاتم')) return 'علّاف حاتم';
  if (n.includes('سلمان') || n.includes('سمان') || n.includes('جمال')) return 'سلمان جمال';
  if (n.includes('صيد') || n.includes('سمير')) return 'صيد سمير';
  if (n.includes('عراسي') || n.includes('العراسي') || n.includes('عروسي') || n.includes('لعروسي') || n.includes('نذير')) return 'ولد لعروسي نذير';
  if (n.includes('داودي') || n.includes('دادوي') || n.includes('مريم')) return 'داودي مريم';
  if (n.includes('دغيم') || n.includes('ضغيم') || n.includes('deghim') || n.includes('dghim')) return 'دغيم';
  if (n.includes('جربوعة') || n.includes('سليمة')) return 'جربوعة سليمة';
  if (n.includes('عبدلي') || n.includes('بشير') || n.includes('abdelli')) return 'عبدلي بشير';
  return rawName.trim();
};

const getStoredTeachers = (): TeacherAccount[] => {
  try {
    const raw = localStorage.getItem(TEACHERS_STORAGE_KEY);
    let list: TeacherAccount[] = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) list = [];

    // Ensure all verified teachers are present and synced with their codes
    let modified = false;
    for (const dt of DEFAULT_TEACHERS) {
      const idx = list.findIndex((t) => t.code === dt.code);
      if (idx === -1) {
        list.push(dt);
        modified = true;
      } else {
        if (list[idx].name !== dt.name || list[idx].subject !== dt.subject || list[idx].branch !== dt.branch) {
          list[idx].name = dt.name;
          list[idx].subject = dt.subject;
          list[idx].branch = dt.branch;
          modified = true;
        }
      }
    }

    if (modified || !raw) {
      localStorage.setItem(TEACHERS_STORAGE_KEY, JSON.stringify(list));
    }
    return list;
  } catch {
    return DEFAULT_TEACHERS;
  }
};

const saveStoredTeachers = (teachers: TeacherAccount[]): void => {
  try {
    localStorage.setItem(TEACHERS_STORAGE_KEY, JSON.stringify(teachers));
  } catch (err) {
    console.error('Failed to save teachers to localStorage:', err);
  }
};

export const teacherAuth = {
  // Retrieve all registered teachers (Admin use)
  getAllTeachers(): TeacherAccount[] {
    return getStoredTeachers();
  },

  // Add a new teacher (Admin use)
  addTeacher(data: Omit<TeacherAccount, 'id' | 'createdAt'>): TeacherAccount {
    const teachers = getStoredTeachers();
    const cleanCode = data.code.trim();

    // Check if code is already taken
    if (teachers.some((t) => t.code === cleanCode)) {
      throw new Error(`كود الأستاذ (${cleanCode}) مستخدم بالفعل لأستاذ آخر.`);
    }

    const newTeacher: TeacherAccount = {
      id: `teacher-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: data.name.trim(),
      code: cleanCode,
      subject: data.subject.trim(),
      branch: data.branch.trim(),
      phone: data.phone?.trim() || '',
      email: data.email?.trim() || '',
      createdAt: new Date().toISOString(),
    };

    const updated = [newTeacher, ...teachers];
    saveStoredTeachers(updated);

    // Sync newly created teacher to backend registry if online
    try {
      fetch('/api/teachers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...adminAuth.getAdminAuthHeaders(),
        },
        body: JSON.stringify(newTeacher),
      }).catch(() => {});
    } catch {}

    return newTeacher;
  },

  // Sync dynamically registered teachers from backend (if admin-verified, merges codes too)
  async syncFromBackend(): Promise<TeacherAccount[]> {
    try {
      const res = await fetch('/api/teachers', {
        headers: { ...adminAuth.getAdminAuthHeaders() },
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        const remoteList: Partial<TeacherAccount>[] = json.teachers || [];
        const local = getStoredTeachers();
        const map = new Map<string, TeacherAccount>();
        for (const t of local) map.set(t.id, t);
        for (const rt of remoteList) {
          if (!rt.id) continue;
          const prev = map.get(rt.id);
          if (prev) {
            map.set(rt.id, { ...prev, ...rt, code: rt.code || prev.code });
          } else if (rt.code) {
            map.set(rt.id, {
              id: rt.id,
              name: rt.name || '',
              code: rt.code,
              subject: rt.subject || '',
              branch: rt.branch || '',
              phone: rt.phone || '',
              email: rt.email || '',
              createdAt: rt.createdAt || new Date().toISOString(),
            });
          }
        }
        const merged = Array.from(map.values());
        saveStoredTeachers(merged);
        return merged;
      }
    } catch {}
    return getStoredTeachers();
  },

  // Update a teacher
  updateTeacher(id: string, updates: Partial<Omit<TeacherAccount, 'id' | 'createdAt'>>): TeacherAccount {
    const teachers = getStoredTeachers();
    const idx = teachers.findIndex((t) => t.id === id);
    if (idx === -1) {
      throw new Error('الأستاذ غير موجود');
    }

    if (updates.code) {
      const cleanCode = updates.code.trim();
      if (teachers.some((t) => t.code === cleanCode && t.id !== id)) {
        throw new Error(`كود الأستاذ (${cleanCode}) مستخدم بالفعل.`);
      }
    }

    const updatedTeacher = {
      ...teachers[idx],
      ...updates,
    };
    teachers[idx] = updatedTeacher;
    saveStoredTeachers(teachers);

    try {
      fetch(`/api/teachers/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...adminAuth.getAdminAuthHeaders(),
        },
        body: JSON.stringify(updates),
      }).catch(() => {});
    } catch {}

    // If active session matches this teacher, update session too
    const active = this.getActiveTeacher();
    if (active && active.id === id) {
      sessionStorage.setItem(ACTIVE_TEACHER_KEY, JSON.stringify(updatedTeacher));
    }

    return updatedTeacher;
  },

  // Delete a teacher
  deleteTeacher(id: string): void {
    const teachers = getStoredTeachers();
    const target = teachers.find((t) => t.id === id);
    const isDefault = DEFAULT_TEACHERS.some((t) => t.code === target?.code);
    if (isDefault) {
      throw new Error('لا يمكن حذف الأستاذ الأساسي المعتمد في المنصة.');
    }
    const filtered = teachers.filter((t) => t.id !== id);
    saveStoredTeachers(filtered);

    try {
      fetch(`/api/teachers/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { ...adminAuth.getAdminAuthHeaders() },
      }).catch(() => {});
    } catch {}

    const active = this.getActiveTeacher();
    if (active && active.id === id) {
      this.logout();
    }
  },

  getMaxAttempts(): number {
    return MAX_TEACHER_ATTEMPTS;
  },

  getAttempts(): number {
    try {
      const raw = sessionStorage.getItem(TEACHER_LOCKOUT_KEY);
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      return Number(parsed.attempts) || 0;
    } catch {
      return 0;
    }
  },

  isLocked(): boolean {
    return this.getAttempts() >= MAX_TEACHER_ATTEMPTS;
  },

  getRemainingAttempts(): number {
    const attempts = this.getAttempts();
    return Math.max(0, MAX_TEACHER_ATTEMPTS - attempts);
  },

  recordFailedAttempt(): { attempts: number; remaining: number; isLocked: boolean } {
    const current = this.getAttempts();
    const next = current + 1;
    try {
      sessionStorage.setItem(
        TEACHER_LOCKOUT_KEY,
        JSON.stringify({ attempts: next, lockedAt: Date.now() })
      );
    } catch (e) {
      console.error('Failed to store teacher lockout state:', e);
    }
    return {
      attempts: next,
      remaining: Math.max(0, MAX_TEACHER_ATTEMPTS - next),
      isLocked: next >= MAX_TEACHER_ATTEMPTS,
    };
  },

  resetLockout(): void {
    try {
      sessionStorage.removeItem(TEACHER_LOCKOUT_KEY);
      localStorage.removeItem(TEACHER_LOCKOUT_KEY);
    } catch {}
  },

  // Verify teacher passcode during login (Max 2 attempts)
  verifyCode(code: string): {
    success: boolean;
    teacher?: TeacherAccount;
    error?: string;
    isLocked?: boolean;
    remainingAttempts?: number;
  } {
    if (this.isLocked()) {
      return {
        success: false,
        isLocked: true,
        remainingAttempts: 0,
        error: 'تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.',
      };
    }


    const cleanCode = code.trim();
    if (!cleanCode) {
      return {
        success: false,
        isLocked: false,
        remainingAttempts: this.getRemainingAttempts(),
        error: 'يرجى إدخال كود الأستاذ.',
      };
    }

    const teachers = getStoredTeachers();
    const match = teachers.find((t) => t.code === cleanCode);

    if (match) {
      sessionStorage.setItem(ACTIVE_TEACHER_KEY, JSON.stringify(match));
      this.resetLockout();

      // Async fetch backend session token
      fetch('/api/auth/teacher/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: cleanCode, teacherId: match.id }),
      })
        .then((r) => r.json())
        .then((j) => {
          if (j.token) {
            sessionStorage.setItem(TEACHER_TOKEN_KEY, j.token);
            localStorage.setItem(TEACHER_TOKEN_KEY, j.token);
          }
        })
        .catch(() => {});

      return {
        success: true,
        teacher: match,
        isLocked: false,
        remainingAttempts: MAX_TEACHER_ATTEMPTS,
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
      error: 'كود الأستاذ غير صحيح، يرجى إعادة المحاولة.',
    };
  },

  // Async backend verification with cryptographic token
  async verifyCodeAsync(code: string): Promise<{
    success: boolean;
    teacher?: TeacherAccount;
    error?: string;
    isLocked?: boolean;
    remainingAttempts?: number;
    token?: string;
  }> {
    if (this.isLocked()) {
      return {
        success: false,
        isLocked: true,
        remainingAttempts: 0,
        error: 'تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.',
      };
    }

    const cleanCode = code.trim();
    try {
      const res = await fetch('/api/auth/teacher/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: cleanCode }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        if (json.token) {
          sessionStorage.setItem(TEACHER_TOKEN_KEY, json.token);
          localStorage.setItem(TEACHER_TOKEN_KEY, json.token);
        }
        const teachers = getStoredTeachers();
        const match = teachers.find((t) => t.code === cleanCode) || {
          id: json.teacher.id,
          name: json.teacher.name,
          code: cleanCode,
          subject: json.teacher.subject,
          branch: json.teacher.branch,
          createdAt: new Date().toISOString(),
        };
        sessionStorage.setItem(ACTIVE_TEACHER_KEY, JSON.stringify(match));
        this.resetLockout();
        return {
          success: true,
          teacher: match,
          isLocked: false,
          remainingAttempts: MAX_TEACHER_ATTEMPTS,
          token: json.token,
        };
      }

      if (json.isLocked) {
        sessionStorage.setItem(
          TEACHER_LOCKOUT_KEY,
          JSON.stringify({ attempts: MAX_TEACHER_ATTEMPTS, lockedAt: Date.now() })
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
        error: json.error || 'كود الأستاذ غير صحيح، يرجى إعادة المحاولة.',
      };
    } catch {
      return this.verifyCode(code);
    }
  },

  // Token helpers
  getTeacherToken(): string {
    try {
      return sessionStorage.getItem(TEACHER_TOKEN_KEY) || localStorage.getItem(TEACHER_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  },

  getTeacherAuthHeaders(): Record<string, string> {
    const token = this.getTeacherToken();
    const active = this.getActiveTeacher();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (active?.code) headers['x-teacher-code'] = active.code;
    return headers;
  },

  // Check if a teacher is currently logged in
  isTeacherVerified(): boolean {
    const raw = sessionStorage.getItem(ACTIVE_TEACHER_KEY);
    return !!raw;
  },

  // Get active teacher session
  getActiveTeacher(): TeacherAccount | null {
    try {
      const raw = sessionStorage.getItem(ACTIVE_TEACHER_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  // Logout teacher
  logout(): void {
    sessionStorage.removeItem(ACTIVE_TEACHER_KEY);
    sessionStorage.removeItem(TEACHER_TOKEN_KEY);
    localStorage.removeItem(TEACHER_TOKEN_KEY);
  },
};

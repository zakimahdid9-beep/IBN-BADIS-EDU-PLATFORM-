// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — COURSE ENROLLMENTS & PAID ACCESS SERVICE
// Handles student registration for paid courses/materials and admin payment approvals
// ==============================================================================

import { adminAuth } from './adminAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type StudentGender = 'male' | 'female';
export type CoursePaymentMethod = 'baridimob' | 'ccp' | 'cash' | 'dahabia';
export type EnrollmentStatus = 'paid' | 'pending' | 'cancelled';

export interface CourseEnrollment {
  id: string;
  // Student Information
  firstName: string;
  lastName: string;
  studentName: string;
  gender: StudentGender;
  email: string;
  phone: string;
  branch: string;
  // Course / Material Information
  courseId: string;
  courseTitle: string;
  courseType: 'video' | 'pdf';
  teacherName?: string;
  subjectName?: string;
  amount: number;
  currency: string;
  // Payment Details
  paymentMethod: CoursePaymentMethod;
  receiptNumber?: string;
  notes?: string;
  // Admin Verification & Access Control
  isPaid: boolean; // هل تم دفع حقوق هذه الدورة أم لا
  status: EnrollmentStatus;
  createdAt: string;
  updatedAt: string;
}

const ENROLLMENTS_STORAGE_KEY = 'ibn_badis_course_enrollments';
const ENROLLMENT_CHANGE_EVENT = 'ibn_badis_course_enrollment_change_event';
const ACTIVE_STUDENT_CONTACT_KEY = 'ibn_badis_active_student_contact';

const notifyChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ENROLLMENT_CHANGE_EVENT));
  }
};

const getStoredEnrollments = (): CourseEnrollment[] => {
  try {
    const raw = localStorage.getItem(ENROLLMENTS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ENROLLMENTS_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    
    // Purge any legacy mock or test registrations
    const cleaned = parsed.filter(
      (e) =>
        e.id !== 'enr-001' &&
        e.id !== 'enr-002' &&
        !e.id.startsWith('mock-') &&
        !e.email?.includes('@example.com') &&
        e.email !== 'mohamed.bouzid@example.com' &&
        e.email !== 'ikram.mansouri@example.com'
    );
    if (cleaned.length !== parsed.length) {
      localStorage.setItem(ENROLLMENTS_STORAGE_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return [];
  }
};

const saveStoredEnrollments = (list: CourseEnrollment[]): void => {
  try {
    localStorage.setItem(ENROLLMENTS_STORAGE_KEY, JSON.stringify(list));
    notifyChange();
  } catch (err) {
    console.error('Failed to save enrollments:', err);
  }
};

// Sync with shared backend across all devices
const syncWithBackend = async () => {
  try {
    const res = await fetch('/api/enrollments');
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.enrollments) && json.enrollments.length > 0) {
        const local = getStoredEnrollments();
        const map = new Map<string, CourseEnrollment>();
        for (const e of local) map.set(e.id, e);
        for (const e of json.enrollments) map.set(e.id, e);
        const merged = Array.from(map.values());
        localStorage.setItem(ENROLLMENTS_STORAGE_KEY, JSON.stringify(merged));
        notifyChange();
      }
    }
  } catch {}
};

if (typeof window !== 'undefined') {
  setTimeout(syncWithBackend, 300);
}

export const courseEnrollmentService = {
  /**
   * Subscribe to real-time enrollment changes (student registration or admin approval)
   */
  subscribe(callback: () => void): () => void {
    const handler = () => callback();
    window.addEventListener(ENROLLMENT_CHANGE_EVENT, handler);

    let realtimeChannel: any = null;
    if (isSupabaseConfigured() && supabase) {
      try {
        realtimeChannel = supabase
          .channel('realtime_course_enrollments')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'course_enrollments' },
            () => {
              syncWithBackend();
              callback();
            }
          )
          .subscribe();
      } catch (err) {
        console.warn('Realtime enrollment fallback:', err);
      }
    }

    return () => {
      window.removeEventListener(ENROLLMENT_CHANGE_EVENT, handler);
      if (realtimeChannel && supabase) {
        supabase.removeChannel(realtimeChannel);
      }
    };
  },

  /**
   * Get all registered course enrollments (for Admin Dashboard)
   */
  getAllEnrollments(): CourseEnrollment[] {
    return getStoredEnrollments();
  },

  /**
   * Get enrollments for a specific student identifier (email or phone)
   */
  getEnrollmentsForStudent(contact: string): CourseEnrollment[] {
    const list = getStoredEnrollments();
    const clean = contact.trim().toLowerCase();
    if (!clean) return [];
    return list.filter(
      (e) => e.email.toLowerCase() === clean || e.phone.replace(/\s+/g, '') === clean.replace(/\s+/g, '')
    );
  },

  /**
   * Get remembered student contact from active session/device
   */
  getActiveStudentContact(): string {
    try {
      return localStorage.getItem(ACTIVE_STUDENT_CONTACT_KEY) || '';
    } catch {
      return '';
    }
  },

  /**
   * Save student contact to active session/device
   */
  setActiveStudentContact(contact: string): void {
    try {
      localStorage.setItem(ACTIVE_STUDENT_CONTACT_KEY, contact.trim());
      notifyChange();
    } catch {
      // ignore
    }
  },

  /**
   * Check if student has unlocked/paid access to a specific course
   */
  hasAccessToCourse(courseId: string, studentContact?: string): boolean {
    const list = getStoredEnrollments();
    const contactToCheck = (studentContact || this.getActiveStudentContact()).trim().toLowerCase();

    // If specific contact provided, check for active paid enrollment
    if (contactToCheck) {
      const match = list.find(
        (e) =>
          e.courseId === courseId &&
          (e.email.toLowerCase() === contactToCheck ||
            e.phone.replace(/\s+/g, '') === contactToCheck.replace(/\s+/g, '')) &&
          e.isPaid
      );
      if (match) return true;
    }

    // Fallback device-level check: Has any registration for this course on this device been approved?
    try {
      const approvedCacheRaw = localStorage.getItem('ibn_badis_approved_courses_device');
      if (approvedCacheRaw) {
        const approvedIds: string[] = JSON.parse(approvedCacheRaw);
        if (approvedIds.includes(courseId)) {
          // Double-check that it is indeed marked isPaid in the master list
          const isStillPaid = list.some((e) => e.courseId === courseId && e.isPaid);
          if (isStillPaid) return true;
        }
      }
    } catch {
      // ignore
    }

    return false;
  },

  /**
   * Register a new course registration from a student
   */
  registerCourse(
    data: Omit<CourseEnrollment, 'id' | 'studentName' | 'currency' | 'isPaid' | 'status' | 'createdAt' | 'updatedAt'>
  ): CourseEnrollment {
    const list = getStoredEnrollments();
    const now = new Date().toISOString();
    const studentName = `${data.firstName} ${data.lastName}`.trim();

    const newRecord: CourseEnrollment = {
      id: `enr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      ...data,
      studentName,
      currency: 'دج',
      isPaid: false, // Default: Pending admin approval
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    // Save student contact for future checks
    this.setActiveStudentContact(data.phone || data.email);

    const updated = [newRecord, ...list];
    saveStoredEnrollments(updated);

    // Sync to shared backend
    try {
      fetch('/api/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRecord),
      }).catch(() => {});
    } catch {}

    return newRecord;
  },

  /**
   * Toggle payment status by Admin (Approved / Paid vs Pending)
   */
  togglePaymentStatus(id: string): CourseEnrollment {
    const list = getStoredEnrollments();
    const idx = list.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error('طلب التسجيل غير موجود');

    const current = list[idx];
    const newIsPaid = !current.isPaid;
    const now = new Date().toISOString();

    const updated: CourseEnrollment = {
      ...current,
      isPaid: newIsPaid,
      status: newIsPaid ? 'paid' : 'pending',
      updatedAt: now,
    };

    list[idx] = updated;

    // Maintain device approved cache
    try {
      const approvedCacheRaw = localStorage.getItem('ibn_badis_approved_courses_device');
      let approvedIds: string[] = approvedCacheRaw ? JSON.parse(approvedCacheRaw) : [];
      if (newIsPaid) {
        if (!approvedIds.includes(current.courseId)) {
          approvedIds.push(current.courseId);
        }
      } else {
        // Only remove if no other paid enrollment exists for this course
        const otherPaid = list.some((e) => e.id !== id && e.courseId === current.courseId && e.isPaid);
        if (!otherPaid) {
          approvedIds = approvedIds.filter((cid) => cid !== current.courseId);
        }
      }
      localStorage.setItem('ibn_badis_approved_courses_device', JSON.stringify(approvedIds));
    } catch {
      // ignore
    }

    saveStoredEnrollments(list);

    // Sync to shared backend
    try {
      fetch(`/api/enrollments/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...adminAuth.getAdminAuthHeaders() },
        body: JSON.stringify(updated),
      }).catch(() => {});
    } catch {}

    return updated;
  },

  /**
   * Explicitly set payment status
   */
  setPaymentStatus(id: string, isPaid: boolean): CourseEnrollment {
    const list = getStoredEnrollments();
    const idx = list.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error('طلب التسجيل غير موجود');

    const current = list[idx];
    const now = new Date().toISOString();

    const updated: CourseEnrollment = {
      ...current,
      isPaid,
      status: isPaid ? 'paid' : 'pending',
      updatedAt: now,
    };

    list[idx] = updated;

    try {
      const approvedCacheRaw = localStorage.getItem('ibn_badis_approved_courses_device');
      let approvedIds: string[] = approvedCacheRaw ? JSON.parse(approvedCacheRaw) : [];
      if (isPaid) {
        if (!approvedIds.includes(current.courseId)) {
          approvedIds.push(current.courseId);
        }
      } else {
        const otherPaid = list.some((e) => e.id !== id && e.courseId === current.courseId && e.isPaid);
        if (!otherPaid) {
          approvedIds = approvedIds.filter((cid) => cid !== current.courseId);
        }
      }
      localStorage.setItem('ibn_badis_approved_courses_device', JSON.stringify(approvedIds));
    } catch {
      // ignore
    }

    saveStoredEnrollments(list);

    // Sync to shared backend
    try {
      fetch(`/api/enrollments/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...adminAuth.getAdminAuthHeaders() },
        body: JSON.stringify(updated),
      }).catch(() => {});
    } catch {}

    return updated;
  },

  /**
   * Delete enrollment record
   */
  deleteEnrollment(id: string): void {
    const list = getStoredEnrollments();
    const filtered = list.filter((e) => e.id !== id);
    saveStoredEnrollments(filtered);
    try {
      fetch(`/api/enrollments/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: adminAuth.getAdminAuthHeaders(),
      }).catch(() => {});
    } catch {}
  },

  /**
   * Clear all enrollment records (Admin operation)
   */
  clearAllEnrollments(): void {
    try {
      localStorage.setItem(ENROLLMENTS_STORAGE_KEY, JSON.stringify([]));
      localStorage.removeItem(ACTIVE_STUDENT_CONTACT_KEY);
      notifyChange();
      fetch('/api/enrollments/all', {
        method: 'DELETE',
        headers: adminAuth.getAdminAuthHeaders(),
      }).catch(() => {});
    } catch (err) {
      console.error('Failed to clear enrollments:', err);
    }
  },

  /**
   * Summary stats for Admin
   */
  getStats() {
    const list = getStoredEnrollments();
    const paidList = list.filter((e) => e.isPaid);
    const pendingList = list.filter((e) => !e.isPaid);
    const totalRevenue = paidList.reduce((acc, curr) => acc + (curr.amount || 0), 0);

    return {
      totalRevenue,
      paidCount: paidList.length,
      pendingCount: pendingList.length,
      totalCount: list.length,
    };
  },
};

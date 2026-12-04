// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — COURSE & OFFER REGISTRATION SERVICE
// Handles student registrations for subject courses & promotional offers
// Syncs instantly with Admin Dashboard (Students DB + Subscriptions / Payments)
// ==============================================================================

import { subscriptionService, type PaymentMethod } from './subscriptionService';
import { profileService } from './profileService';
import { dbSync } from './dbSync';

export interface CourseRegistration {
  id: string;
  studentName: string;
  studentPhone: string;
  wilaya: string;
  branch: string;
  subjectName: string;
  courseName: string; // e.g. "عرض الوحدة الأولى - مادة القانون"
  amount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: string;
}

const REGISTRATIONS_KEY = 'ibn_badis_course_registrations_list';
const REGISTRATION_EVENT = 'ibn_badis_course_registration_event';

const getStoredRegistrations = (): CourseRegistration[] => {
  try {
    const raw = localStorage.getItem(REGISTRATIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveStoredRegistrations = (list: CourseRegistration[]): void => {
  try {
    localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(list));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(REGISTRATION_EVENT, { detail: list }));
    }
  } catch (err) {
    console.error('Failed to save course registrations:', err);
  }
};

export const courseRegistrationService = {
  /**
   * Get all course registrations
   */
  getAllRegistrations(): CourseRegistration[] {
    return getStoredRegistrations();
  },

  /**
   * Register a student into a course / offer
   * Automatically updates Admin Subscriptions AND Students Directory
   */
  async registerStudent(data: {
    studentName: string;
    studentPhone: string;
    wilaya: string;
    branch: string;
    subjectName: string;
    courseName: string;
    amount?: number;
    paymentMethod?: PaymentMethod;
    notes?: string;
  }): Promise<CourseRegistration> {
    const id = `reg-crs-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();
    const amount = data.amount || 2500;
    const paymentMethod: PaymentMethod = data.paymentMethod || 'baridimob';

    const newRecord: CourseRegistration = {
      id,
      studentName: data.studentName.trim(),
      studentPhone: data.studentPhone.trim(),
      wilaya: data.wilaya.trim() || 'الجزائر',
      branch: data.branch.trim(),
      subjectName: data.subjectName.trim(),
      courseName: data.courseName.trim(),
      amount,
      paymentMethod,
      notes: data.notes?.trim() || '',
      createdAt: now,
    };

    // 1. Save in local course registrations log
    const existing = getStoredRegistrations();
    saveStoredRegistrations([newRecord, ...existing]);

    // 2. Automatically sync with Admin Subscriptions & Payments Tab
    try {
      subscriptionService.addSubscription({
        studentName: newRecord.studentName,
        studentPhone: newRecord.studentPhone,
        branch: `${newRecord.branch} [${newRecord.courseName}]`,
        month: newRecord.courseName, // Shows course name prominently
        amount: newRecord.amount,
        paymentStatus: 'pending',
        paymentMethod: newRecord.paymentMethod,
        receiptNumber: '',
        notes: `تسجيل جديد عبر الموقع: ${newRecord.courseName} | الولاية: ${newRecord.wilaya}${newRecord.notes ? ` | ملاحظة: ${newRecord.notes}` : ''}`,
      });
    } catch (err) {
      console.warn('Subscription sync note:', err);
    }

    // 3. Automatically sync with Admin Students Directory Tab & Real-time alerts
    try {
      const parts = newRecord.studentName.split(' ');
      const firstName = parts[0] || newRecord.studentName;
      const lastName = parts.slice(1).join(' ') || '(مسجل بالدورة)';

      const profile = await profileService.createProfile({
        firstName,
        lastName,
        phone: newRecord.studentPhone,
        email: `${firstName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'etudiant'}${Math.floor(100 + Math.random() * 900)}@ibnbadis.dz`,
        branch: `${newRecord.branch} — [${newRecord.courseName}]`,
        address: newRecord.wilaya,
        gender: 'boy',
        role: 'student',
        password: 'Student@2026',
      });
      dbSync.notifyRegistration(profile);
    } catch (err) {
      console.warn('Profile creation sync note:', err);
    }

    return newRecord;
  },

  /**
   * Subscribe to new registrations
   */
  subscribe(callback: (list: CourseRegistration[]) => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<CourseRegistration[]>).detail;
      callback(detail || getStoredRegistrations());
    };
    window.addEventListener(REGISTRATION_EVENT, handler);
    return () => window.removeEventListener(REGISTRATION_EVENT, handler);
  },
};

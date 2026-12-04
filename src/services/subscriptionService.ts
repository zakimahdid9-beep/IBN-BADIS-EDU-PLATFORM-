// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — SUBSCRIPTIONS & PAYMENTS SERVICE
// Restricted exclusively to Admin Management (Hidden from teachers and students)
// ==============================================================================

import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type PaymentStatus = 'paid' | 'pending' | 'overdue' | 'cancelled';
export type PaymentMethod = 'baridimob' | 'ccp' | 'cash' | 'bank_transfer';

export interface StudentSubscription {
  id: string;
  studentName: string;
  studentPhone: string;
  branch: string;
  month: string; // e.g. "أكتوبر 2026"
  amount: number; // e.g. 3500
  currency: string;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  receiptNumber?: string;
  paymentDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

const SUBSCRIPTIONS_STORAGE_KEY = 'ibn_badis_subscriptions_list';
const SUBSCRIPTION_CHANGE_EVENT = 'ibn_badis_subscription_change_event';

const notifyChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SUBSCRIPTION_CHANGE_EVENT));
  }
};

const INITIAL_SUBSCRIPTIONS: StudentSubscription[] = [
  {
    id: 'sub-001',
    studentName: 'محمد أمين بوزيد',
    studentPhone: '0661234567',
    branch: 'شعبة تقني رياضي (BAC)',
    month: 'أكتوبر 2026',
    amount: 3500,
    currency: 'دج',
    paymentStatus: 'paid',
    paymentMethod: 'baridimob',
    receiptNumber: 'BM-2026-8841',
    paymentDate: '2026-09-20',
    notes: 'تم التحقق من الوصل عبر بريدي موب',
    createdAt: new Date('2026-09-20T10:00:00Z').toISOString(),
    updatedAt: new Date('2026-09-20T10:00:00Z').toISOString(),
  },
  {
    id: 'sub-002',
    studentName: 'سارة لعماري',
    studentPhone: '0552345678',
    branch: 'شعبة علوم تجريبية (BAC)',
    month: 'أكتوبر 2026',
    amount: 3500,
    currency: 'دج',
    paymentStatus: 'paid',
    paymentMethod: 'ccp',
    receiptNumber: 'CCP-09412',
    paymentDate: '2026-09-22',
    notes: 'حوالة بريدية CCP',
    createdAt: new Date('2026-09-22T14:30:00Z').toISOString(),
    updatedAt: new Date('2026-09-22T14:30:00Z').toISOString(),
  },
  {
    id: 'sub-003',
    studentName: 'أحمد بن خليفة',
    studentPhone: '0770987654',
    branch: 'شعبة رياضيات (BAC)',
    month: 'أكتوبر 2026',
    amount: 3500,
    currency: 'دج',
    paymentStatus: 'pending',
    paymentMethod: 'baridimob',
    receiptNumber: '',
    paymentDate: '',
    notes: 'في انتظار رفع وصل التحويل',
    createdAt: new Date('2026-09-25T09:15:00Z').toISOString(),
    updatedAt: new Date('2026-09-25T09:15:00Z').toISOString(),
  },
];

const getStoredSubscriptions = (): StudentSubscription[] => {
  try {
    const raw = localStorage.getItem(SUBSCRIPTIONS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(SUBSCRIPTIONS_STORAGE_KEY, JSON.stringify(INITIAL_SUBSCRIPTIONS));
      return INITIAL_SUBSCRIPTIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_SUBSCRIPTIONS;
  } catch {
    return INITIAL_SUBSCRIPTIONS;
  }
};

const saveStoredSubscriptions = (list: StudentSubscription[]): void => {
  try {
    localStorage.setItem(SUBSCRIPTIONS_STORAGE_KEY, JSON.stringify(list));
    notifyChange();
  } catch (err) {
    console.error('Failed to save subscriptions:', err);
  }
};

export const subscriptionService = {
  subscribe(callback: () => void): () => void {
    const handler = () => callback();
    window.addEventListener(SUBSCRIPTION_CHANGE_EVENT, handler);

    let realtimeChannel: any = null;
    if (isSupabaseConfigured() && supabase) {
      try {
        realtimeChannel = supabase
          .channel('realtime_student_subscriptions')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'student_subscriptions' },
            () => {
              callback();
            }
          )
          .subscribe();
      } catch (err) {
        console.warn('Realtime subscription fallback:', err);
      }
    }

    return () => {
      window.removeEventListener(SUBSCRIPTION_CHANGE_EVENT, handler);
      if (realtimeChannel && supabase) {
        supabase.removeChannel(realtimeChannel);
      }
    };
  },

  getAllSubscriptions(): StudentSubscription[] {
    return getStoredSubscriptions();
  },

  addSubscription(data: Omit<StudentSubscription, 'id' | 'createdAt' | 'updatedAt' | 'currency'>): StudentSubscription {
    const list = getStoredSubscriptions();
    const now = new Date().toISOString();
    const newSub: StudentSubscription = {
      id: `sub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      ...data,
      currency: 'دج',
      createdAt: now,
      updatedAt: now,
    };

    const updated = [newSub, ...list];
    saveStoredSubscriptions(updated);
    return newSub;
  },

  updateStatus(id: string, status: PaymentStatus): StudentSubscription {
    const list = getStoredSubscriptions();
    const idx = list.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('الاشتراك غير موجود');

    const updated = {
      ...list[idx],
      paymentStatus: status,
      updatedAt: new Date().toISOString(),
    };

    list[idx] = updated;
    saveStoredSubscriptions(list);
    return updated;
  },

  updateSubscription(id: string, updates: Partial<StudentSubscription>): StudentSubscription {
    const list = getStoredSubscriptions();
    const idx = list.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('الاشتراك غير موجود');

    const updated = {
      ...list[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    list[idx] = updated;
    saveStoredSubscriptions(list);
    return updated;
  },

  deleteSubscription(id: string): void {
    const list = getStoredSubscriptions();
    const filtered = list.filter((s) => s.id !== id);
    saveStoredSubscriptions(filtered);
  },

  getStats() {
    const list = getStoredSubscriptions();
    const totalRevenue = list
      .filter((s) => s.paymentStatus === 'paid')
      .reduce((acc, curr) => acc + (curr.amount || 0), 0);
    const paidCount = list.filter((s) => s.paymentStatus === 'paid').length;
    const pendingCount = list.filter((s) => s.paymentStatus === 'pending').length;
    const overdueCount = list.filter((s) => s.paymentStatus === 'overdue').length;

    return {
      totalRevenue,
      paidCount,
      pendingCount,
      overdueCount,
      totalCount: list.length,
    };
  },
};

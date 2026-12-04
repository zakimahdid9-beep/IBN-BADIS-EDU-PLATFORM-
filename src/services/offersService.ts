// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — OFFERS SERVICE
// Handles persistent open teacher course offers, visible to matching students
// ==============================================================================

import type { TeacherOffer, CreateOfferPayload } from '../types/offer';

const OFFERS_STORAGE_KEY = 'ibn_badis_teacher_offers';
const OFFERS_CHANGE_EVENT = 'ibn_badis_offers_change_event';

const notifyOffersChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OFFERS_CHANGE_EVENT));
  }
};

const getStoredOffers = (): TeacherOffer[] => {
  try {
    const raw = localStorage.getItem(OFFERS_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const saveStoredOffers = (offers: TeacherOffer[]): void => {
  try {
    localStorage.setItem(OFFERS_STORAGE_KEY, JSON.stringify(offers));
    notifyOffersChange();
  } catch (err) {
    console.error('Failed to save offers to localStorage:', err);
  }
};

export const offersService = {
  subscribeToChanges(callback: () => void): () => void {
    const handler = () => callback();
    window.addEventListener(OFFERS_CHANGE_EVENT, handler);
    return () => window.removeEventListener(OFFERS_CHANGE_EVENT, handler);
  },

  getAllOffers(): TeacherOffer[] {
    return getStoredOffers();
  },

  getOffersForTeacher(teacherId: string): TeacherOffer[] {
    const all = getStoredOffers();
    return all.filter((o) => o.teacherId === teacherId);
  },

  // Retrieve visible offers matching student's selected criteria
  getMatchingOffers(params: {
    stage?: string;
    yearLevel?: string;
    branch?: string;
    subjectName?: string;
  }): TeacherOffer[] {
    const all = getStoredOffers();
    return all.filter((o) => {
      if (o.isHidden) return false;

      if (params.branch) {
        const normTarget = params.branch.trim().toLowerCase();
        const normOffer = o.branch.trim().toLowerCase();
        if (!normOffer.includes(normTarget) && !normTarget.includes(normOffer)) {
          return false;
        }
      }

      if (params.subjectName) {
        const normSub = params.subjectName.trim().toLowerCase();
        const normOfferSub = o.subjectName.trim().toLowerCase();
        if (!normOfferSub.includes(normSub) && !normSub.includes(normOfferSub)) {
          return false;
        }
      }

      return true;
    });
  },

  createOffer(payload: CreateOfferPayload, teacher: { id: string; name: string }): TeacherOffer {
    const now = new Date().toISOString();
    const newOffer: TeacherOffer = {
      id: `offer-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      title: payload.title.trim(),
      description: payload.description.trim(),
      coverUrl: payload.coverUrl?.trim() || '',
      attachmentType: payload.attachmentType,
      attachmentUrl: payload.attachmentUrl?.trim() || '',
      attachmentName: payload.attachmentName?.trim() || '',
      stage: payload.stage.trim(),
      yearLevel: payload.yearLevel.trim(),
      branch: payload.branch.trim(),
      subjectName: payload.subjectName.trim(),
      price: payload.price ?? 0,
      isHidden: false,
      teacherId: teacher.id,
      teacherName: teacher.name,
      createdAt: now,
      updatedAt: now,
    };

    const existing = getStoredOffers();
    const updated = [newOffer, ...existing];
    saveStoredOffers(updated);
    return newOffer;
  },

  updateOffer(id: string, updates: Partial<CreateOfferPayload & { isHidden?: boolean }>): TeacherOffer {
    const existing = getStoredOffers();
    const idx = existing.findIndex((o) => o.id === id);
    if (idx === -1) {
      throw new Error('العرض المطلوب غير موجود.');
    }

    const updatedOffer: TeacherOffer = {
      ...existing[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    existing[idx] = updatedOffer;
    saveStoredOffers(existing);
    return updatedOffer;
  },

  toggleHideOffer(id: string): TeacherOffer {
    const existing = getStoredOffers();
    const idx = existing.findIndex((o) => o.id === id);
    if (idx === -1) {
      throw new Error('العرض المطلوب غير موجود.');
    }

    const updatedOffer: TeacherOffer = {
      ...existing[idx],
      isHidden: !existing[idx].isHidden,
      updatedAt: new Date().toISOString(),
    };

    existing[idx] = updatedOffer;
    saveStoredOffers(existing);
    return updatedOffer;
  },

  deleteOffer(id: string): void {
    const existing = getStoredOffers();
    const filtered = existing.filter((o) => o.id !== id);
    saveStoredOffers(filtered);
  },
};

// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — ANNOUNCEMENTS SERVICE
// Managed exclusively by Administration for broadcast notices (Text or PDF)
// ==============================================================================

export interface PlatformAnnouncement {
  id: string;
  title: string;
  type: 'text' | 'pdf';
  content?: string;
  pdfUrl?: string;
  pdfFileName?: string;
  pdfFileSize?: number;
  targetBranch: 'ALL' | string;
  publishDate: string;
  isActive: boolean;
  createdAt: string;
}

const ANNOUNCEMENTS_STORAGE_KEY = 'ibn_badis_announcements_list';
const ANNOUNCEMENT_CHANGE_EVENT = 'ibn_badis_announcement_change_event';

const notifyChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ANNOUNCEMENT_CHANGE_EVENT));
  }
};

const INITIAL_ANNOUNCEMENTS: PlatformAnnouncement[] = [
  {
    id: 'ann-001',
    title: 'افتتاح التسجيلات والدروس لموسم 2026 / 2027',
    type: 'text',
    content:
      'ترحب إدارة المنصة التعليمية جيل ابن باديس بجميع تلامذتنا الأعزاء وأوليائهم. نعلمكم بانطلاق سلسلة الدروس وحصص المتابعة الأسبوعية لجميع الشعب.',
    targetBranch: 'ALL',
    publishDate: new Date('2026-09-15T09:00:00Z').toISOString(),
    isActive: true,
    createdAt: new Date('2026-09-15T09:00:00Z').toISOString(),
  },
  {
    id: 'ann-002',
    title: 'برنامج المراجعة الخاصة بشعبة تقني رياضي — بكالوريا 2027',
    type: 'text',
    content:
      'خاص بتلاميذ شعبة تقني رياضي: سيتم برمجة حصص دعم مكثفة في مادة التكنولوجيا والعلوم الفيزيائية مع نخبة الأساتذة، يرجى متابعة بنك الفيديوهات والملفات أولاً بأول.',
    targetBranch: 'شعبة تقني رياضي (BAC)',
    publishDate: new Date('2026-09-22T11:00:00Z').toISOString(),
    isActive: true,
    createdAt: new Date('2026-09-22T11:00:00Z').toISOString(),
  },
];

const getStoredAnnouncements = (): PlatformAnnouncement[] => {
  try {
    const raw = localStorage.getItem(ANNOUNCEMENTS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ANNOUNCEMENTS_STORAGE_KEY, JSON.stringify(INITIAL_ANNOUNCEMENTS));
      return INITIAL_ANNOUNCEMENTS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_ANNOUNCEMENTS;
  } catch {
    return INITIAL_ANNOUNCEMENTS;
  }
};

const saveStoredAnnouncements = (list: PlatformAnnouncement[]): void => {
  try {
    localStorage.setItem(ANNOUNCEMENTS_STORAGE_KEY, JSON.stringify(list));
    notifyChange();
  } catch (err) {
    console.error('Failed to save announcements:', err);
  }
};

export const announcementService = {
  subscribe(callback: () => void): () => void {
    const handler = () => callback();
    window.addEventListener(ANNOUNCEMENT_CHANGE_EVENT, handler);
    return () => window.removeEventListener(ANNOUNCEMENT_CHANGE_EVENT, handler);
  },

  getAllAnnouncements(): PlatformAnnouncement[] {
    return getStoredAnnouncements();
  },

  getAnnouncementsForStudent(branch?: string): PlatformAnnouncement[] {
    const all = getStoredAnnouncements().filter((a) => a.isActive);
    if (!branch) return all.filter((a) => a.targetBranch === 'ALL');
    return all.filter((a) => a.targetBranch === 'ALL' || a.targetBranch === branch);
  },

  createAnnouncement(data: {
    title: string;
    type: 'text' | 'pdf';
    content?: string;
    pdfUrl?: string;
    pdfFileName?: string;
    pdfFileSize?: number;
    targetBranch: 'ALL' | string;
  }): PlatformAnnouncement {
    const list = getStoredAnnouncements();
    const now = new Date().toISOString();
    const newAnn: PlatformAnnouncement = {
      id: `ann-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: data.title.trim(),
      type: data.type,
      content: data.content?.trim() || '',
      pdfUrl: data.pdfUrl || '',
      pdfFileName: data.pdfFileName || '',
      pdfFileSize: data.pdfFileSize || 0,
      targetBranch: data.targetBranch,
      publishDate: now,
      isActive: true,
      createdAt: now,
    };

    const updated = [newAnn, ...list];
    saveStoredAnnouncements(updated);
    return newAnn;
  },

  deleteAnnouncement(id: string): void {
    const list = getStoredAnnouncements();
    const filtered = list.filter((a) => a.id !== id);
    saveStoredAnnouncements(filtered);
  },

  toggleActive(id: string): PlatformAnnouncement {
    const list = getStoredAnnouncements();
    const idx = list.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('الإعلان غير موجود');

    const updated = {
      ...list[idx],
      isActive: !list[idx].isActive,
    };

    list[idx] = updated;
    saveStoredAnnouncements(list);
    return updated;
  },
};

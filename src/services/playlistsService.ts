// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — PLAYLISTS SERVICE
// Manages teacher playlists (Videos, PDFs, or mixed) with custom item ordering
// ==============================================================================

import type { TeacherPlaylist, CreatePlaylistPayload } from '../types/playlist';

const PLAYLISTS_STORAGE_KEY = 'ibn_badis_teacher_playlists';
const PLAYLISTS_CHANGE_EVENT = 'ibn_badis_playlists_change_event';

const notifyPlaylistsChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PLAYLISTS_CHANGE_EVENT));
  }
};

const getStoredPlaylists = (): TeacherPlaylist[] => {
  try {
    const raw = localStorage.getItem(PLAYLISTS_STORAGE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

const saveStoredPlaylists = (playlists: TeacherPlaylist[]): void => {
  try {
    localStorage.setItem(PLAYLISTS_STORAGE_KEY, JSON.stringify(playlists));
    notifyPlaylistsChange();
  } catch (err) {
    console.error('Failed to save playlists to localStorage:', err);
  }
};

export const playlistsService = {
  subscribeToChanges(callback: () => void): () => void {
    const handler = () => callback();
    window.addEventListener(PLAYLISTS_CHANGE_EVENT, handler);
    return () => window.removeEventListener(PLAYLISTS_CHANGE_EVENT, handler);
  },

  getAllPlaylists(): TeacherPlaylist[] {
    return getStoredPlaylists();
  },

  getPlaylistsForTeacher(teacherId: string): TeacherPlaylist[] {
    const all = getStoredPlaylists();
    return all.filter((p) => p.teacherId === teacherId);
  },

  getMatchingPlaylists(params: {
    branch?: string;
    subjectName?: string;
  }): TeacherPlaylist[] {
    const all = getStoredPlaylists();
    return all.filter((p) => {
      if (params.branch) {
        const normTarget = params.branch.trim().toLowerCase();
        const normPl = p.branch.trim().toLowerCase();
        if (!normPl.includes(normTarget) && !normTarget.includes(normPl)) {
          return false;
        }
      }

      if (params.subjectName) {
        const normSub = params.subjectName.trim().toLowerCase();
        const normPlSub = p.subjectName.trim().toLowerCase();
        if (!normPlSub.includes(normSub) && !normSub.includes(normPlSub)) {
          return false;
        }
      }

      return true;
    });
  },

  createPlaylist(payload: CreatePlaylistPayload, teacher: { id: string; name: string }): TeacherPlaylist {
    const now = new Date().toISOString();
    const newPlaylist: TeacherPlaylist = {
      id: `pl-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      name: payload.name.trim(),
      description: payload.description?.trim() || '',
      coverUrl: payload.coverUrl?.trim() || '',
      contentType: payload.contentType,
      stage: payload.stage.trim(),
      yearLevel: payload.yearLevel.trim(),
      branch: payload.branch.trim(),
      subjectName: payload.subjectName.trim(),
      orderedItemIds: payload.orderedItemIds || [],
      teacherId: teacher.id,
      teacherName: teacher.name,
      createdAt: now,
      updatedAt: now,
    };

    const existing = getStoredPlaylists();
    const updated = [newPlaylist, ...existing];
    saveStoredPlaylists(updated);
    return newPlaylist;
  },

  updatePlaylist(id: string, updates: Partial<CreatePlaylistPayload>): TeacherPlaylist {
    const existing = getStoredPlaylists();
    const idx = existing.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new Error('قائمة التشغيل غير موجودة.');
    }

    const updatedPlaylist: TeacherPlaylist = {
      ...existing[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    existing[idx] = updatedPlaylist;
    saveStoredPlaylists(existing);
    return updatedPlaylist;
  },

  reorderPlaylistItems(playlistId: string, orderedItemIds: string[]): TeacherPlaylist {
    return this.updatePlaylist(playlistId, { orderedItemIds });
  },

  deletePlaylist(id: string): void {
    const existing = getStoredPlaylists();
    const filtered = existing.filter((p) => p.id !== id);
    saveStoredPlaylists(filtered);
  },
};

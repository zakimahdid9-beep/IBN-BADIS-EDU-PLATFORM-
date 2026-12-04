// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — TEACHER MATERIALS SERVICE (SUPABASE CLOUD & REALTIME)
// Direct Supabase Storage, PostgreSQL persistence, Realtime replication & caching
// ==============================================================================

import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { localDb } from './localDb';
import { teacherAuth } from './teacherAuth';
import { adminAuth } from './adminAuth';
import type { StudentProfile } from '../types/auth';
import type { TeacherMaterial, CreateMaterialPayload, MaterialCategory } from '../types/material';

// In-memory active blob object URL cache for temporary fallbacks
const activeObjectUrlCache = new Map<string, string>();

// SWR Cache for query acceleration and request deduplication (15 seconds TTL)
interface CacheEntry {
  timestamp: number;
  data: TeacherMaterial[];
}
const materialsQueryCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 3000;

function getWriteAuthHeaders(): Record<string, string> {
  return {
    ...teacherAuth.getTeacherAuthHeaders(),
    ...adminAuth.getAdminAuthHeaders(),
  };
}

// Custom event for real-time reactivity across tabs and components
const MATERIAL_CHANGE_EVENT = 'ibn_badis_material_change_event';

const notifyMaterialChange = () => {
  // Invalidate in-memory cache on any modification
  materialsQueryCache.clear();

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MATERIAL_CHANGE_EVENT));

    // Broadcast across browser tabs
    try {
      if ('BroadcastChannel' in window) {
        const bc = new BroadcastChannel('ibn_badis_materials_channel');
        bc.postMessage({ type: 'MATERIAL_CHANGED', timestamp: Date.now() });
        bc.close();
      }
    } catch {}
  }
};

// Listen to cross-tab material changes
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    const listenChannel = new BroadcastChannel('ibn_badis_materials_channel');
    listenChannel.onmessage = (event) => {
      if (event.data?.type === 'MATERIAL_CHANGED') {
        materialsQueryCache.clear();
        window.dispatchEvent(new CustomEvent(MATERIAL_CHANGE_EVENT));
      }
    };
  } catch {}
}

// Arabic text normalizer for search and cross-branch matching
function cleanArabic(str: string): string {
  return (str || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F\u0670]/g, '') // remove tashkeel
    .replace(/[()\-_\/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchBranch(a: string, b: string): boolean {
  const ca = cleanArabic(a);
  const cb = cleanArabic(b);
  if (!ca || !cb) return false;
  if (ca === cb || ca.includes(cb) || cb.includes(ca)) return true;

  // Keywords matching
  const keywords = ['تسيير', 'علوم تجريبيه', 'رياضيات', 'تقني', 'اداب', 'لغات', 'جذع مشترك'];
  for (const kw of keywords) {
    if (ca.includes(kw) && cb.includes(kw)) return true;
  }
  return false;
}

function matchSubject(a: string, b: string): boolean {
  const ca = cleanArabic(a);
  const cb = cleanArabic(b);
  if (!ca || !cb) return false;
  if (ca === cb || ca.includes(cb) || cb.includes(ca)) return true;

  // Synonyms matching
  if ((ca.includes('فيزيا') || ca.includes('فيزيائيه')) && (cb.includes('فيزيا') || cb.includes('فيزيائيه'))) return true;
  if ((ca.includes('تسيير') || ca.includes('محاسب')) && (cb.includes('تسيير') || cb.includes('محاسب'))) return true;
  if ((ca.includes('طبيع') || ca.includes('علوم الطبيعه')) && (cb.includes('طبيع') || cb.includes('علوم الطبيعه'))) return true;
  if (ca.includes('رياضيات') && cb.includes('رياضيات')) return true;
  if (ca.includes('فلسف') && cb.includes('فلسف')) return true;
  if (ca.includes('عربي') && cb.includes('عربي')) return true;
  if (ca.includes('فرنسي') && cb.includes('فرنسي')) return true;
  if (ca.includes('انجليز') && cb.includes('انجليز')) return true;
  if (ca.includes('اسلامي') && cb.includes('اسلامي')) return true;
  if (ca.includes('تاريخ') && cb.includes('تاريخ')) return true;
  return false;
}

export const materialsService = {
  /**
   * Subscribe to real-time material additions/deletions/updates
   */
  subscribeToChanges(callback: () => void): () => void {
    const handler = () => callback();
    window.addEventListener(MATERIAL_CHANGE_EVENT, handler);

    let realtimeChannel: any = null;
    if (isSupabaseConfigured() && supabase) {
      try {
        realtimeChannel = supabase
          .channel('realtime_teacher_materials')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'teacher_materials' },
            () => {
              materialsQueryCache.clear();
              callback();
            }
          )
          .subscribe();
      } catch (err) {
        console.warn('Realtime subscription fallback:', err);
      }
    }

    return () => {
      window.removeEventListener(MATERIAL_CHANGE_EVENT, handler);
      if (realtimeChannel && supabase) {
        supabase.removeChannel(realtimeChannel);
      }
    };
  },

  /**
   * Upload and save a material from a local File (Optimized with live upload progress)
   */
  async uploadMaterial(
    file: File,
    payload: CreateMaterialPayload,
    currentUser: StudentProfile,
    onProgress?: (percent: number) => void
  ): Promise<TeacherMaterial> {
    if (!currentUser || currentUser.role === 'student') {
      throw new Error('غير مصرح: لا يملك التلاميذ صلاحية رفع المواد التعليمية.');
    }

    const teacherName = `${currentUser.firstName} ${currentUser.lastName}`.trim();
    let record: TeacherMaterial | null = null;
    const matId = `mat-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    // 1. Primary: Direct high-speed upload to Local Backend Server with real-time XHR progress
    try {
      record = await new Promise<TeacherMaterial>((resolve, reject) => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('title', payload.title.trim());
        formData.append('type', payload.type);
        formData.append('category', payload.category || 'lesson');
        formData.append('branch', payload.branch.trim());
        formData.append('subjectName', payload.subjectName.trim());
        formData.append('unitOrLesson', payload.unitOrLesson.trim());
        formData.append('playlist', (payload.playlist || payload.unitOrLesson).trim());
        formData.append('coverUrl', (payload.coverUrl || '').trim());
        formData.append('description', (payload.description || '').trim());
        formData.append('isPaid', payload.isPaid ? 'true' : 'false');
        formData.append('price', (payload.price || 0).toString());
        formData.append('teacherId', currentUser.id);
        formData.append('teacherName', teacherName);
        if (payload.yearLevel) formData.append('yearLevel', payload.yearLevel.trim());
        if (payload.term) formData.append('term', payload.term.trim());
        if (payload.unit) formData.append('unit', payload.unit.trim());
        if (payload.lesson) formData.append('lesson', payload.lesson.trim());

        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/materials/upload', true);
        xhr.timeout = 0;

        // Attach authentication headers
        const authHeaders = getWriteAuthHeaders();
        for (const [key, val] of Object.entries(authHeaders)) {
          xhr.setRequestHeader(key, val);
        }

        // Live Upload Progress reporting
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && onProgress) {
            const percent = Math.min(99, Math.round((event.loaded / event.total) * 100));
            onProgress(percent);
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const resJson = JSON.parse(xhr.responseText);
              if (resJson.material) {
                if (onProgress) onProgress(100);
                resolve(resJson.material);
              } else {
                const err = new Error(resJson.error || 'استجابة غير متوقعة من خادم الرفع.');
                (err as Error & { httpStatus?: number }).httpStatus = xhr.status;
                reject(err);
              }
            } catch {
              const err = new Error('فشل معالجة استجابة الخادم.');
              (err as Error & { httpStatus?: number }).httpStatus = xhr.status;
              reject(err);
            }
          } else {
            try {
              const resJson = JSON.parse(xhr.responseText);
              const err = new Error(resJson.error || `فشل الرفع برمز (${xhr.status})`);
              (err as Error & { httpStatus?: number }).httpStatus = xhr.status;
              reject(err);
            } catch {
              const err = new Error(`فشل رفع الملف برمز خطأ (${xhr.status})`);
              (err as Error & { httpStatus?: number }).httpStatus = xhr.status;
              reject(err);
            }
          }
        };

        xhr.onerror = () => {
          const err = new Error('تعذر الاتصال بخادم الرفع.');
          (err as Error & { isNetworkError?: boolean }).isNetworkError = true;
          reject(err);
        };

        xhr.ontimeout = () => {
          const err = new Error('انتهت مهلة الاتصال بخادم الرفع.');
          (err as Error & { isNetworkError?: boolean }).isNetworkError = true;
          reject(err);
        };

        xhr.send(formData);
      });
    } catch (uploadErr: unknown) {
      const typedErr = uploadErr as { isNetworkError?: boolean; httpStatus?: number };
      // If the server explicitly rejected the upload (400/403/413/500), surface the error instead of creating a broken local blob
      if (!typedErr?.isNetworkError && (typedErr?.httpStatus ?? 0) >= 400) {
        throw uploadErr;
      }
      console.warn('Backend upload unreachable, falling back to local IndexedDB:', uploadErr);
    }

    // 2. Secondary fallback: IndexedDB local persistence ONLY when offline / network unreachable
    if (!record) {
      const fallbackUrl = URL.createObjectURL(file);
      activeObjectUrlCache.set(matId, fallbackUrl);

      record = {
        id: matId,
        title: payload.title.trim(),
        type: payload.type,
        category: payload.category || 'lesson',
        branch: payload.branch.trim(),
        subjectId: payload.subjectId,
        subjectName: payload.subjectName.trim(),
        unitOrLesson: payload.unitOrLesson.trim(),
        playlist: payload.playlist?.trim() || payload.unitOrLesson.trim(),
        coverUrl: payload.coverUrl?.trim() || '',
        description: payload.description?.trim() || '',
        isPaid: Boolean(payload.isPaid),
        price: payload.isPaid ? Number(payload.price) || 0 : 0,
        fileUrl: fallbackUrl,
        storageKey: `local_${matId}`,
        fileName: file.name,
        fileSize: file.size,
        fileMimeType: file.type || (payload.type === 'pdf' ? 'application/pdf' : 'video/mp4'),
        teacherId: currentUser.id,
        teacherName,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        yearLevel: payload.yearLevel?.trim() || '',
        term: payload.term?.trim() || 'الفصل الأول',
        unit: payload.unit?.trim() || payload.unitOrLesson.trim(),
        lesson: payload.lesson?.trim() || payload.title.trim(),
      };
      if (onProgress) onProgress(100);
    }

    // Always mirror to local IndexedDB for instant cache
    try {
      await localDb.saveMaterial(
        record,
        record.fileUrl?.startsWith('blob:') ? file : undefined
      );
    } catch {}

    notifyMaterialChange();
    return record;
  },

  /**
   * Clone/link an already uploaded material to multiple additional branches in one fast call
   * Avoids re-uploading large video files multiple times across branches
   */
  async cloneMaterialToBranches(
    original: TeacherMaterial,
    branches: string[],
    currentUser: StudentProfile
  ): Promise<TeacherMaterial[]> {
    if (!currentUser || currentUser.role === 'student') {
      throw new Error('غير مصرح: لا يملك التلاميذ صلاحية نسخ أو نشر المواد.');
    }

    const targets = Array.from(
      new Set(branches.map((b) => b.trim()).filter((b) => b && b !== original.branch))
    );
    if (targets.length === 0) return [];

    // 1. Primary: atomic backend clone (shares physical fileUrl without re-upload)
    if (!original.fileUrl?.startsWith('blob:')) {
      try {
        const res = await fetch('/api/materials/clone', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...getWriteAuthHeaders(),
          },
          body: JSON.stringify({
            sourceMaterialId: original.id,
            branches: targets,
            teacherId: currentUser.id,
          }),
        });

        const resJson = await res.json().catch(() => ({}));
        if (res.ok && Array.isArray(resJson.materials)) {
          for (const created of resJson.materials as TeacherMaterial[]) {
            try {
              await localDb.saveMaterial(created);
            } catch {}
          }
          notifyMaterialChange();
          return resJson.materials;
        }
        if (res.status >= 400) {
          throw new Error(resJson.error || `فشل ربط المحتوى بالشعب (${res.status})`);
        }
      } catch (err) {
        if (err instanceof Error && !err.message.includes('Failed to fetch')) {
          throw err;
        }
      }
    }

    // 2. Fallback: IndexedDB local clone (reuses blob if original was stored locally)
    let sourceBlob: Blob | undefined;
    if (original.fileUrl?.startsWith('blob:')) {
      try {
        sourceBlob = (await localDb.getMaterialBlob(original.id)) || undefined;
      } catch {}
    }

    const createdList: TeacherMaterial[] = [];
    for (const branch of targets) {
      const matId = `mat-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const now = new Date().toISOString();
      const cloned: TeacherMaterial = {
        ...original,
        id: matId,
        branch,
        createdAt: now,
        updatedAt: now,
      };
      try {
        await localDb.saveMaterial(cloned, sourceBlob);
      } catch {}
      createdList.push(cloned);
    }

    notifyMaterialChange();
    return createdList;
  },

  /**
   * Clone/link an already uploaded material to an additional branch
   */
  async cloneMaterialForBranch(
    original: TeacherMaterial,
    newBranch: string,
    currentUser: StudentProfile
  ): Promise<TeacherMaterial> {
    const created = await this.cloneMaterialToBranches(original, [newBranch], currentUser);
    return created[0] || { ...original, branch: newBranch.trim() };
  },

  /**
   * Add a video directly via Video Link/URL
   */
  async addVideoByUrl(
    payload: {
      title: string;
      branch: string;
      subjectName: string;
      unitOrLesson: string;
      videoUrl: string;
      playlist?: string;
      coverUrl?: string;
      description?: string;
      category?: MaterialCategory;
      isPaid?: boolean;
      price?: number;
      yearLevel?: string;
      term?: string;
      unit?: string;
      lesson?: string;
    },
    teacher: { id: string; name: string }
  ): Promise<TeacherMaterial> {
    const materialId = `mat-vid-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    let record: TeacherMaterial = {
      id: materialId,
      title: payload.title.trim(),
      type: 'video',
      category: payload.category || 'lesson',
      branch: payload.branch.trim(),
      subjectName: payload.subjectName.trim(),
      unitOrLesson: payload.unitOrLesson.trim(),
      playlist: payload.playlist?.trim() || payload.unitOrLesson.trim(),
      coverUrl: payload.coverUrl?.trim() || '',
      description: payload.description?.trim() || '',
      isPaid: Boolean(payload.isPaid),
      price: payload.isPaid ? Number(payload.price) || 0 : 0,
      yearLevel: payload.yearLevel?.trim() || '',
      term: payload.term?.trim() || 'الفصل الأول',
      unit: payload.unit?.trim() || payload.unitOrLesson.trim(),
      lesson: payload.lesson?.trim() || payload.title.trim(),
      fileUrl: payload.videoUrl.trim(),
      storageKey: `video_link_${materialId}`,
      fileName: payload.title.trim(),
      fileSize: 0,
      fileMimeType: 'video/mp4',
      teacherId: teacher.id,
      teacherName: teacher.name,
      createdAt: now,
      updatedAt: now,
    };

    // 1. Primary: Save to Express/Vite Backend first and honor server validation
    try {
      const res = await fetch('/api/materials/url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getWriteAuthHeaders(),
        },
        body: JSON.stringify({ ...record, videoUrl: record.fileUrl }),
      });
      const resJson = await res.json().catch(() => ({}));
      if (res.ok && resJson.material) {
        record = resJson.material;
      } else if (res.status >= 400) {
        throw new Error(resJson.error || `تعذر حفظ رابط الفيديو (${res.status})`);
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes('Failed to fetch')) {
        throw err;
      }
    }

    // 2. Non-blocking Supabase Cloud sync if configured
    if (isSupabaseConfigured() && supabase) {
      Promise.resolve(
        supabase.from('teacher_materials').upsert({
          id: record.id,
          title: record.title,
          type: record.type,
          category: record.category,
          branch: record.branch,
          subject_name: record.subjectName,
          unit_or_lesson: record.unitOrLesson,
          playlist: record.playlist,
          cover_url: record.coverUrl,
          description: record.description,
          is_paid: record.isPaid,
          price: record.price,
          file_url: record.fileUrl,
          storage_key: record.storageKey,
          file_name: record.fileName,
          file_size: record.fileSize,
          file_mime_type: record.fileMimeType,
          teacher_id: record.teacherId,
          teacher_name: record.teacherName,
          year_level: record.yearLevel || '',
          term: record.term || 'الفصل الأول',
          unit: record.unit || record.unitOrLesson,
          lesson: record.lesson || record.title,
          created_at: record.createdAt,
          updated_at: record.updatedAt,
        })
      ).catch(() => {});
    }

    // Always mirror to local IndexedDB
    try {
      await localDb.saveMaterial(record);
    } catch {}

    notifyMaterialChange();
    return record;
  },

  /**
   * Upload a Video file directly from teacher computer (MP4, WebM, MOV, MKV, etc.)
   */
  async uploadVideoDirect(
    file: File,
    payload: {
      title: string;
      branch: string;
      subjectName: string;
      unitOrLesson: string;
      playlist?: string;
      coverUrl?: string;
      description?: string;
      category?: MaterialCategory;
      isPaid?: boolean;
      price?: number;
      yearLevel?: string;
      term?: string;
      unit?: string;
      lesson?: string;
    },
    teacher: { id: string; name: string },
    onProgress?: (percent: number) => void
  ): Promise<TeacherMaterial> {
    return this.uploadMaterial(
      file,
      {
        title: payload.title,
        type: 'video',
        category: payload.category || 'lesson',
        branch: payload.branch,
        subjectName: payload.subjectName,
        unitOrLesson: payload.unitOrLesson,
        playlist: payload.playlist,
        coverUrl: payload.coverUrl,
        description: payload.description,
        isPaid: payload.isPaid,
        price: payload.price,
        yearLevel: payload.yearLevel,
        term: payload.term,
        unit: payload.unit,
        lesson: payload.lesson,
      },
      {
        id: teacher.id,
        firstName: teacher.name,
        lastName: '',
        phone: '',
        email: '',
        branch: payload.branch,
        gender: 'boy',
        role: 'teacher',
        createdAt: '',
        updatedAt: '',
      },
      onProgress
    );
  },

  /**
   * Upload a PDF file directly from teacher computer
   */
  async uploadPdfDirect(
    file: File,
    payload: {
      title: string;
      branch: string;
      subjectName: string;
      unitOrLesson: string;
      playlist?: string;
      coverUrl?: string;
      description?: string;
      category?: MaterialCategory;
      isPaid?: boolean;
      price?: number;
      yearLevel?: string;
      term?: string;
      unit?: string;
      lesson?: string;
    },
    teacher: { id: string; name: string },
    onProgress?: (percent: number) => void
  ): Promise<TeacherMaterial> {
    return this.uploadMaterial(
      file,
      {
        title: payload.title,
        type: 'pdf',
        category: payload.category || 'lesson',
        branch: payload.branch,
        subjectName: payload.subjectName,
        unitOrLesson: payload.unitOrLesson,
        playlist: payload.playlist,
        coverUrl: payload.coverUrl,
        description: payload.description,
        isPaid: payload.isPaid,
        price: payload.price,
        yearLevel: payload.yearLevel,
        term: payload.term,
        unit: payload.unit,
        lesson: payload.lesson,
      },
      {
        id: teacher.id,
        firstName: teacher.name,
        lastName: '',
        phone: '',
        email: '',
        branch: payload.branch,
        gender: 'boy',
        role: 'teacher',
        createdAt: '',
        updatedAt: '',
      },
      onProgress
    );
  },

  /**
   * Resolve an active playable / previewable URL for a material
   */
  async resolveFileUrl(material: TeacherMaterial): Promise<string> {
    if (!material.fileUrl) return '';

    // If already a persistent relative URL or full remote URL (Supabase Storage URL or remote host), return immediately
    if (
      material.fileUrl.startsWith('http://') ||
      material.fileUrl.startsWith('https://') ||
      material.fileUrl.startsWith('/uploads/')
    ) {
      return material.fileUrl;
    }

    // In-memory cache fallback for blob URLs
    if (activeObjectUrlCache.has(material.id)) {
      return activeObjectUrlCache.get(material.id)!;
    }

    // Check IndexedDB blob if available
    try {
      const blob = await localDb.getMaterialBlob(material.id);
      if (blob) {
        const url = URL.createObjectURL(blob);
        activeObjectUrlCache.set(material.id, url);
        return url;
      }
    } catch {}

    return material.fileUrl;
  },

  /**
   * Get all platform materials (Used by Admin & Teacher Dashboard)
   */
  async getAllMaterials(): Promise<TeacherMaterial[]> {
    const cacheKey = '__ALL_MATERIALS__';
    const cached = materialsQueryCache.get(cacheKey);
    const now = Date.now();
    if (cached && now - cached.timestamp < CACHE_TTL_MS) {
      return cached.data;
    }

    let list: TeacherMaterial[] = [];

    // 1. Fetch from Express backend first (immediate local persistence & zero network latency)
    try {
      const res = await fetch('/api/materials', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        list = json.materials || [];
      }
    } catch (err) {
      console.warn('Failed to fetch from backend, checking Supabase/localDb:', err);
    }

    // 2. Secondary: If backend was empty, check Supabase Cloud Database if configured
    if (list.length === 0 && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('teacher_materials')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          list = data.map((d) => ({
            id: d.id,
            title: d.title,
            type: d.type,
            category: d.category,
            branch: d.branch,
            subjectName: d.subject_name,
            unitOrLesson: d.unit_or_lesson,
            playlist: d.playlist || d.unit_or_lesson,
            coverUrl: d.cover_url || '',
            description: d.description || '',
            isPaid: Boolean(d.is_paid),
            price: Number(d.price) || 0,
            fileUrl: d.file_url,
            storageKey: d.storage_key,
            fileName: d.file_name,
            fileSize: d.file_size || 0,
            fileMimeType: d.file_mime_type,
            teacherId: d.teacher_id,
            teacherName: d.teacher_name,
            yearLevel: d.year_level || '',
            term: d.term || 'الفصل الأول',
            unit: d.unit || d.unit_or_lesson,
            lesson: d.lesson || d.title,
            createdAt: d.created_at,
            updatedAt: d.updated_at,
          }));
        }
      } catch (err) {
        console.warn('Supabase fetch note:', err);
      }
    }

    // 3. Fallback to Local IndexedDB
    if (list.length === 0) {
      list = await localDb.getAllMaterials();
    }

    const hydrated = await this.hydrateUrls(list);
    materialsQueryCache.set(cacheKey, { timestamp: now, data: hydrated });
    return hydrated;
  },

  /**
   * Get all materials for a teacher
   */
  async getMaterialsForTeacher(
    teacherId: string,
    currentUser: StudentProfile | { id: string; role: string }
  ): Promise<TeacherMaterial[]> {
    const all = await this.getAllMaterials();
    if (currentUser.role === 'admin') {
      return all;
    }
    return all.filter((m) => m.teacherId === teacherId);
  },

  /**
   * Get materials matching a specific subject and branch (For Students & Public)
   * Intelligent Arabic normalizer, SWR cache & Supabase Cloud integration
   */
  async getMaterialsForSubject(
    branch: string,
    subjectName: string
  ): Promise<TeacherMaterial[]> {
    const cacheKey = `SUBJ::${branch.trim()}::${subjectName.trim()}`;
    const cached = materialsQueryCache.get(cacheKey);
    const now = Date.now();
    if (cached && now - cached.timestamp < CACHE_TTL_MS) {
      return cached.data;
    }

    let list: TeacherMaterial[] = [];

    // 1. Fetch from Express Backend first (instant response)
    try {
      const query = new URLSearchParams({
        branch: branch.trim(),
        subjectName: subjectName.trim(),
      });
      const res = await fetch(`/api/materials?${query.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        list = json.materials || [];
      }
    } catch (err) {
      console.warn('Backend materials query note, falling back:', err);
    }

    // 2. Secondary: If backend was empty, check Supabase Cloud
    if (list.length === 0 && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('teacher_materials')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const allFromSupa: TeacherMaterial[] = data.map((d) => ({
            id: d.id,
            title: d.title,
            type: d.type,
            category: d.category,
            branch: d.branch,
            subjectName: d.subject_name,
            unitOrLesson: d.unit_or_lesson,
            playlist: d.playlist || d.unit_or_lesson,
            coverUrl: d.cover_url || '',
            description: d.description || '',
            isPaid: Boolean(d.is_paid),
            price: Number(d.price) || 0,
            fileUrl: d.file_url,
            storageKey: d.storage_key,
            fileName: d.file_name,
            fileSize: d.file_size || 0,
            fileMimeType: d.file_mime_type,
            teacherId: d.teacher_id,
            teacherName: d.teacher_name,
            yearLevel: d.year_level || '',
            term: d.term || 'الفصل الأول',
            unit: d.unit || d.unit_or_lesson,
            lesson: d.lesson || d.title,
            createdAt: d.created_at,
            updatedAt: d.updated_at,
          }));

          list = allFromSupa.filter((m) => {
            return matchBranch(m.branch, branch) && matchSubject(m.subjectName, subjectName);
          });
        }
      } catch (err) {
        console.warn('Supabase query note:', err);
      }
    }

    // 3. Fallback to Local IndexedDB
    if (list.length === 0) {
      list = await localDb.getMaterialsBySubject(branch, subjectName);
    }

    // Purge mock/legacy seed materials
    const realList = list.filter((m) => !m.id.startsWith('seed-'));
    const hydrated = await this.hydrateUrls(realList);

    materialsQueryCache.set(cacheKey, { timestamp: now, data: hydrated });
    return hydrated;
  },

  /**
   * Update an existing material
   */
  async updateMaterial(
    id: string,
    updates: Partial<TeacherMaterial>,
    currentUser?: StudentProfile | { id?: string; role?: string }
  ): Promise<TeacherMaterial> {
    if (currentUser && currentUser.role === 'student') {
      throw new Error('غير مصرح: لا يملك التلاميذ صلاحية تعديل المواد التعليمية.');
    }

    const all = await this.getAllMaterials();
    const existing = all.find((m) => m.id === id);
    if (!existing) {
      throw new Error('المحتوى المطلوب غير موجود.');
    }

    if (currentUser?.role === 'teacher' && currentUser.id && existing.teacherId !== currentUser.id) {
      throw new Error('غير مصرح: يستطيع الأستاذ تعديل محتواه الشخصي فقط.');
    }

    let serverUpdated: TeacherMaterial | null = null;

    // 1. Update in Express backend first and surface server validation/auth errors
    try {
      const res = await fetch(`/api/materials/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getWriteAuthHeaders(),
        },
        body: JSON.stringify({
          ...updates,
          teacherId: currentUser?.id || existing.teacherId,
        }),
      });
      const resJson = await res.json().catch(() => ({}));
      if (res.ok && resJson.material) {
        serverUpdated = resJson.material;
      } else if (res.status >= 400 && res.status !== 404) {
        throw new Error(resJson.error || `تعذر حفظ التعديلات (${res.status})`);
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes('Failed to fetch')) {
        throw err;
      }
      console.warn('Backend update note:', err);
    }

    // 2. Non-blocking mirror to Supabase Cloud
    if (isSupabaseConfigured() && supabase) {
      const supaUpdates: Record<string, any> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.title !== undefined) supaUpdates.title = updates.title;
      if (updates.branch !== undefined) supaUpdates.branch = updates.branch;
      if (updates.subjectName !== undefined) supaUpdates.subject_name = updates.subjectName;
      if (updates.unitOrLesson !== undefined) supaUpdates.unit_or_lesson = updates.unitOrLesson;
      if (updates.playlist !== undefined) supaUpdates.playlist = updates.playlist;
      if (updates.coverUrl !== undefined) supaUpdates.cover_url = updates.coverUrl;
      if (updates.category !== undefined) supaUpdates.category = updates.category;
      if (updates.description !== undefined) supaUpdates.description = updates.description;
      if (updates.isPaid !== undefined) supaUpdates.is_paid = updates.isPaid;
      if (updates.price !== undefined) supaUpdates.price = updates.price;
      if (updates.yearLevel !== undefined) supaUpdates.year_level = updates.yearLevel;
      if (updates.term !== undefined) supaUpdates.term = updates.term;
      if (updates.unit !== undefined) supaUpdates.unit = updates.unit;
      if (updates.lesson !== undefined) supaUpdates.lesson = updates.lesson;

      Promise.resolve(
        supabase.from('teacher_materials').update(supaUpdates).eq('id', id)
      ).catch(() => {});
    }

    // 3. Mirror in local IndexedDB safely (save if not yet cached in IndexedDB)
    let updated: TeacherMaterial = serverUpdated || {
      ...existing,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };
    try {
      updated = await localDb.updateMaterial(id, updates);
    } catch {
      try {
        await localDb.saveMaterial(updated);
      } catch {}
    }

    notifyMaterialChange();
    return serverUpdated || updated;
  },

  /**
   * Delete a material from Storage and Database
   */
  async deleteMaterial(
    id: string,
    currentUser?: StudentProfile | { id?: string; role?: string }
  ): Promise<void> {
    if (currentUser && currentUser.role === 'student') {
      throw new Error('غير مصرح: لا يملك التلاميذ صلاحية حذف المواد التعليمية.');
    }

    const all = await this.getAllMaterials();
    const existing = all.find((m) => m.id === id);
    if (!existing) {
      return;
    }

    if (currentUser && currentUser.role === 'teacher' && currentUser.id && existing.teacherId !== currentUser.id) {
      throw new Error('غير مصرح: يستطيع الأستاذ حذف محتواه الشخصي فقط.');
    }

    // 1. Delete from Express Backend first (preserves shared files used by other branch clones)
    try {
      const teacherParam = currentUser?.id || existing.teacherId;
      const query = teacherParam ? `?teacherId=${encodeURIComponent(teacherParam)}` : '';
      const res = await fetch(`/api/materials/${encodeURIComponent(id)}${query}`, {
        method: 'DELETE',
        headers: getWriteAuthHeaders(),
      });
      if (!res.ok && res.status >= 400 && res.status !== 404) {
        const resJson = await res.json().catch(() => ({}));
        throw new Error(resJson.error || `تعذر حذف المادة (${res.status})`);
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes('Failed to fetch')) {
        throw err;
      }
      console.warn('Backend delete note:', err);
    }

    // 2. Non-blocking remove from Supabase Storage & DB
    if (isSupabaseConfigured() && supabase) {
      const hasSibling = all.some((m) => m.id !== id && m.storageKey === existing.storageKey);
      if (existing.storageKey && !hasSibling) {
        Promise.resolve(
          supabase.storage.from('teacher_materials').remove([existing.storageKey])
        ).catch(() => {});
      }
      Promise.resolve(
        supabase.from('teacher_materials').delete().eq('id', id)
      ).catch(() => {});
    }

    // 3. Revoke active Object URL
    if (activeObjectUrlCache.has(id)) {
      const cachedUrl = activeObjectUrlCache.get(id);
      if (cachedUrl?.startsWith('blob:')) {
        try { URL.revokeObjectURL(cachedUrl); } catch {}
      }
      activeObjectUrlCache.delete(id);
    }

    // 4. Delete from local IndexedDB
    try {
      await localDb.deleteMaterial(id);
    } catch {}

    notifyMaterialChange();
  },

  /**
   * Helper: Hydrate URLs for list of materials
   */
  async hydrateUrls(list: TeacherMaterial[]): Promise<TeacherMaterial[]> {
    const results: TeacherMaterial[] = [];
    for (const item of list) {
      const liveUrl = await this.resolveFileUrl(item);
      results.push({ ...item, fileUrl: liveUrl });
    }
    return results;
  },

  /**
   * Get raw Blob for download or direct handling
   */
  async getMaterialBlob(id: string): Promise<Blob | null> {
    try {
      const all = await this.getAllMaterials();
      const match = all.find((m) => m.id === id);
      if (match?.fileUrl) {
        const res = await fetch(match.fileUrl);
        if (res.ok) {
          return await res.blob();
        }
      }
    } catch {}
    return localDb.getMaterialBlob(id);
  },
};

// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — TEACHER PLAYLISTS MODEL
// Playlists for Videos, PDFs, or mixed content with custom ordering
// ==============================================================================

export type PlaylistContentType = 'video' | 'pdf' | 'mixed';

export interface TeacherPlaylist {
  id: string;
  name: string;                     // اسم قائمة التشغيل
  description?: string;             // وصف القائمة
  coverUrl?: string;                // صورة الغلاف (Cover)
  contentType: PlaylistContentType; // فيديوهات / PDF / كلاهما
  stage: string;                    // الطور: ثانوي / متوسط / ابتدائي
  yearLevel: string;                // السنة: مثلاً "الثالثة ثانوي (بكالوريا)"
  branch: string;                   // الشعبة
  subjectName: string;              // المادة
  orderedItemIds: string[];         // ترتيب معرّفات المواد (Material IDs) داخل القائمة
  teacherId: string;                // معرّف الأستاذ
  teacherName: string;              // اسم الأستاذ
  createdAt: string;
  updatedAt: string;
}

export interface CreatePlaylistPayload {
  name: string;
  description?: string;
  coverUrl?: string;
  contentType: PlaylistContentType;
  stage: string;
  yearLevel: string;
  branch: string;
  subjectName: string;
  orderedItemIds: string[];
}

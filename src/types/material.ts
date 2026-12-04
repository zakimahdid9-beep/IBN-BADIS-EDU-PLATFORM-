export type MaterialType = 'pdf' | 'video';
export type MaterialCategory = 'lesson' | 'exercise'; // lesson: دروس, exercise: تمارين

export interface TeacherMaterial {
  id: string;
  title: string;                 // عنوان الدرس / المحتوى
  type: MaterialType;            // 'pdf' | 'video'
  category: MaterialCategory;    // 'lesson' | 'exercise'
  branch: string;                // الشعبة (e.g. "شعبة علوم تجريبية (BAC)")
  subjectId?: string;            // معرف المادة (e.g. "curr-sci-math")
  subjectName: string;           // اسم المادة (e.g. "الرياضيات")
  unitOrLesson: string;          // الدرس / المحور (e.g. "الدوال العددية")
  playlist?: string;             // اسم قائمة التشغيل (Playlist) للدروس أو التمارين
  coverUrl?: string;             // رابط أو صورة الغلاف (Cover) للفيديو أو الـ PDF
  description?: string;          // وصف اختياري
  isPaid?: boolean;              // هل المحتوى مدفوع (true) أم مجاني (false)
  price?: number;                // سعر المحتوى بالدينار الجزائري (دج)
  fileUrl: string;               // Permanent object URL or Remote URL
  storageKey: string;            // Storage path or storage identifier
  fileName: string;              // Original file name
  fileSize: number;              // Size in bytes
  fileMimeType: string;          // e.g. "application/pdf", "video/mp4"
  teacherId: string;             // Teacher user id
  teacherName: string;           // Teacher name
  createdAt: string;             // ISO Date
  updatedAt: string;             // ISO Date
  yearLevel?: string;            // السنة الدراسية: "السنة الأولى ثانوي" | "السنة الثانية ثانوي" | "السنة الثالثة ثانوي"
  term?: string;                 // الفصل (e.g. "الفصل الأول", "الفصل الثاني", "الفصل الثالث")
  unit?: string;                 // الوحدة (e.g. "الوحدة 2: الاهتلاكات ونقص قيمة التثبيتات")
  lesson?: string;               // الدرس (e.g. "الدرس 1: الاهتلاك الخطي")
}

export interface CreateMaterialPayload {
  title: string;
  type: MaterialType;
  category: MaterialCategory;
  branch: string;
  yearLevel?: string;
  subjectId?: string;
  subjectName: string;
  unitOrLesson: string;
  playlist?: string;
  coverUrl?: string;
  description?: string;
  isPaid?: boolean;
  price?: number;
  term?: string;
  unit?: string;
  lesson?: string;
}

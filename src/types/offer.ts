// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — TEACHER OFFERS MODEL
// Offers are open, independent of trimesters/terms or fixed durations
// ==============================================================================

export type OfferAttachmentType = 'none' | 'video' | 'pdf';

export interface TeacherOffer {
  id: string;
  title: string;                    // عنوان العرض
  description: string;              // وصف العرض وتفاصيله
  coverUrl?: string;                // صورة الغلاف (Cover)
  attachmentType: OfferAttachmentType; // نوع المرفق (فيديو / PDF / بدون)
  attachmentUrl?: string;           // رابط الفيديو أو الملف المرفق
  attachmentName?: string;          // اسم الملف المرفق
  stage: string;                    // الطور: ثانوي / متوسط / ابتدائي
  yearLevel: string;                // السنة: مثلاً "الثالثة ثانوي (بكالوريا)" أو "الأولى ثانوي"
  branch: string;                   // الشعبة (e.g. "شعبة تسيير واقتصاد (BAC)")
  subjectName: string;              // المادة (e.g. "القانون")
  price?: number;                   // السعر (دج) — اختياري أو 0
  isHidden: boolean;                // حالة الإخفاء / الإظهار (يحدده الأستاذ)
  teacherId: string;                // معرّف الأستاذ
  teacherName: string;              // اسم الأستاذ
  createdAt: string;                // تاريخ الإنشاء
  updatedAt: string;                // تاريخ آخر تحديث
}

export interface CreateOfferPayload {
  title: string;
  description: string;
  coverUrl?: string;
  attachmentType: OfferAttachmentType;
  attachmentUrl?: string;
  attachmentName?: string;
  stage: string;
  yearLevel: string;
  branch: string;
  subjectName: string;
  price?: number;
}

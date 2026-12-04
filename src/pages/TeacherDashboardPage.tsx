import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Button } from '../components/common/Button';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { PdfViewerModal } from '../components/common/PdfViewerModal';
import { VideoPlayerModal } from '../components/common/VideoPlayerModal';
import { EditMaterialModal } from '../components/common/EditMaterialModal';
import { materialsService } from '../services/materialsService';
import { teacherAuth, type TeacherAccount, normalizeTeacherName } from '../services/teacherAuth';
import { liveStreamService, type LiveStream } from '../services/liveStreamService';
import { navigateTo } from '../routes/navigate';
import type { TeacherMaterial } from '../types/material';
import {
  GraduationCap,
  FileText,
  Video,
  Upload,
  Trash2,
  Edit3,
  Eye,
  Search,
  Layers,
  Sparkles,
  Radio,
  Plus,
  Play,
  LogOut,
  Calendar,
  Film,
  Check,
} from 'lucide-react';

export type SecondaryYearLevel = 'السنة الأولى ثانوي' | 'السنة الثانية ثانوي' | 'السنة الثالثة ثانوي';

export const SECONDARY_YEARS: { id: SecondaryYearLevel; label: string; badge: string; desc: string }[] = [
  { id: 'السنة الأولى ثانوي', label: 'السنة الأولى ثانوي', badge: '1AS', desc: 'الجذع المشترك' },
  { id: 'السنة الثانية ثانوي', label: 'السنة الثانية ثانوي', badge: '2AS', desc: 'الشعب التخصصية' },
  { id: 'السنة الثالثة ثانوي', label: 'السنة الثالثة ثانوي', badge: '3AS (بكالوريا)', desc: 'شهادة البكالوريا' },
];

export const BRANCHES_BY_YEAR: Record<SecondaryYearLevel, string[]> = {
  'السنة الأولى ثانوي': [
    'جذع مشترك علوم وتكنولوجيا',
    'جذع مشترك آداب',
  ],
  'السنة الثانية ثانوي': [
    'شعبة علوم تجريبية (2AS)',
    'شعبة رياضيات (2AS)',
    'شعبة تقني رياضي (2AS)',
    'شعبة تسيير واقتصاد (2AS)',
    'شعبة آداب وفلسفة (2AS)',
    'شعبة لغات أجنبية (2AS)',
  ],
  'السنة الثالثة ثانوي': [
    'شعبة علوم تجريبية (BAC)',
    'شعبة رياضيات (BAC)',
    'شعبة تقني رياضي (BAC)',
    'شعبة تسيير واقتصاد (BAC)',
    'شعبة آداب وفلسفة (BAC)',
    'شعبة لغات أجنبية (BAC)',
  ],
};

const ALL_BRANCHES = [
  'شعبة علوم تجريبية (BAC)',
  'شعبة رياضيات (BAC)',
  'شعبة تقني رياضي (BAC)',
  'شعبة تسيير واقتصاد (BAC)',
  'شعبة آداب وفلسفة (BAC)',
  'شعبة لغات أجنبية (BAC)',
  'شعبة علوم تجريبية (2AS)',
  'شعبة رياضيات (2AS)',
  'شعبة تقني رياضي (2AS)',
  'شعبة تسيير واقتصاد (2AS)',
  'شعبة آداب وفلسفة (2AS)',
  'شعبة لغات أجنبية (2AS)',
  'جذع مشترك علوم وتكنولوجيا',
  'جذع مشترك آداب',
  'التعليم المتوسط — شهادة BEM',
];

// Helper to get suggested units for any subject
const getSuggestedUnitsForSubject = (subjectName: string): string[] => {
  const s = subjectName.trim().toLowerCase();

  if (s.includes('تسيير') || s.includes('محاسب')) {
    return [
      'الوحدة 1: المبادئ المحاسبية العامة',
      'الوحدة 2: الاهتلاكات ونقص قيمة التثبيتات',
      'الوحدة 3: تسوية المخزونات',
      'الوحدة 4: تسوية عناصر الأصول الأخرى',
      'الوحدة 5: مؤونات الأعباء والخصوم غير الجارية',
      'الوحدة 6: تسوية الأعباء والمنتوجات',
      'الوحدة 7: حساب النتائج والميزانية الختامية',
      'الوحدة 8: تحليل النتائج حسب الطبيعة والوظيفة',
      'الوحدة 9: الميزانية الوظيفية وتحليل التوازن المالي',
      'الوحدة 10: إعداد جدول تدفقات الخزينة',
      'الوحدة 11: إتمام الدورة المحاسبية',
    ];
  }
  if (s.includes('اقتصاد')) {
    return [
      'الوحدة 1: النقود والصيرفة',
      'الوحدة 2: السوق والأسعار',
      'الوحدة 3: النظام المصرفي والبنك المركزي',
      'الوحدة 4: التجارة الخارجية وميزان المدفوعات',
      'الوحدة 5: الصرف والسياسات الاقتصادية',
      'الوحدة 6: التضخم والبطالة',
      'الوحدة 7: النمو الاقتصادي والتنمية',
    ];
  }
  if (s.includes('قانون')) {
    return [
      'الوحدة 1: عقد البيع والالتزامات',
      'الوحدة 2: عقد الإيجار',
      'الوحدة 3: عقد العمل وعلاقات العمل',
      'الوحدة 4: شركة المساهمة',
      'الوحدة 5: شركة التضامن والمسؤولية المحدودة',
    ];
  }
  if (s.includes('فيزيا')) {
    return [
      'الوحدة الأولى: المتابعة الزمنية لتحول كيميائي',
      'الوحدة الثانية: التحولات النووية',
      'الوحدة الثالثة: الظواهر الكهربائية (RC و RL)',
      'الوحدة الرابعة: تطور جملة كيميائية نحو حالة التوازن',
      'الوحدة الخامسة: دراسة حركة جملة ميكانيكية',
      'الوحدة السادسة: مراقبة تطور جملة كيميائية',
    ];
  }
  if (s.includes('رياضيات')) {
    return [
      'الوحدة الأولى: الدوال العددية والاشتقاقية',
      'الوحدة الثانية: المتتاليات العددية',
      'الوحدة الثالثة: الدوال الأسية واللوغاريتمية',
      'الوحدة الرابعة: التزايد المقارن والتكامل',
      'الوحدة الخامسة: الاحتمالات والمتغيرات العشوائية',
      'الوحدة السادسة: الأعداد المركبة والتحويلات النقطية',
      'الوحدة السابعة: الهندسة في الفضاء',
    ];
  }
  if (s.includes('طبيع') || s.includes('علوم الطبيعة')) {
    return [
      'الوحدة 1: تركيب البروتين',
      'الوحدة 2: العلاقة بين بنية ووظيفة البروتين',
      'الوحدة 3: النشاط الإنزيمي للبروتينات',
      'الوحدة 4: دور البروتينات في الدفاع عن الذات (المناعة)',
      'الوحدة 5: دور البروتينات في الاتصال العصبي',
      'الوحدة 6: آليات تحويل الطاقة الضوئية إلى طاقة كيميائية كامنة',
      'الوحدة 7: آليات تحويل الطاقة في الجزيئات العضوية',
      'الوحدة 8: الجيولوجيا والتكتونية العامة',
    ];
  }
  if (s.includes('فلسف')) {
    return [
      'الإشكالية الأولى: في السؤال بين المشكلة والإشكالية',
      'الإشكالية الثانية: في الفكر بين المبدأ والواقع (المنطق)',
      'الإشكالية الثالثة: في فلسفة العلوم (الرياضيات والبيولوجيا)',
      'الإشكالية الرابعة: في الشعور بالأنا والشعور بالغير',
      'الإشكالية الخامسة: في الأخلاق والسياسة والحق والواجب',
    ];
  }
  if (s.includes('عرب')) {
    return [
      'الوحدة 1: عصر الضعف والانحطاط (المدائح والزهد)',
      'الوحدة 2: شعر المنفى والإحياء',
      'الوحدة 3: شعر المهجر والرومانسية',
      'الوحدة 4: ظاهرة الحزن والألم والشعر الحر',
      'الوحدة 5: شعر الثورة التحريرية والقضية الفلسطينية',
      'الوحدة 6: فن المقال ورواده والتقويم النقدي',
    ];
  }
  if (s.includes('فرنس')) {
    return [
      'Le texte d\'histoire (النص التاريخي)',
      'Le texte argumentatif / Le débat d\'idées (النص الحجاجي)',
      'L\'appel / Le texte exhortatif (النداء)',
    ];
  }
  if (s.includes('إنجليز') || s.includes('انجليز')) {
    return [
      'Unit 1 — Ancient Civilizations',
      'Unit 2 — Ethics in Business',
      'Unit 3 — Education in the World',
      'Unit 4 — Feelings and Emotions / Astronomy',
    ];
  }

  return [
    'الوحدة الأولى: المفاهيم الأساسية',
    'الوحدة الثانية: التطبيقات والتمارين المحلولة',
    'الوحدة الثالثة: النماذج والامتحانات',
  ];
};

// Helper for respectful greeting
const getTeacherGreeting = (teacherName: string): string => {
  const norm = (teacherName || '').trim();
  const isFemale =
    norm.includes('مريم') ||
    norm.includes('سليمة') ||
    norm.includes('فاطمة') ||
    norm.includes('أمينة') ||
    norm.includes('داودي') ||
    norm.includes('جربوعة');

  const cleanName = norm
    .replace(/^(الأستاذة|أستاذة|الاستاذة|استاذة|الأستاذ|أستاذ|الاستاذ|استاذ|دكتور|الدكتور|د\.)\s*/, '')
    .trim();

  if (isFemale) {
    return `مرحباً أستاذة ${cleanName}`;
  }
  return `مرحباً أستاذ ${cleanName}`;
};

type TeacherTab = 'overview' | 'videos' | 'pdfs' | 'live' | 'add';

export const TeacherDashboardPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TeacherTab>('overview');

  // Teacher Profile / Session
  const [currentTeacher, setCurrentTeacher] = useState<TeacherAccount>(() => {
    const active = teacherAuth.getActiveTeacher();
    if (active) return active;
    return {
      id: '',
      name: '',
      code: '',
      subject: 'الرياضيات',
      branch: 'شعبة علوم تجريبية (BAC)',
      createdAt: new Date().toISOString(),
    };
  });

  // Verify access
  useEffect(() => {
    if (!teacherAuth.isTeacherVerified()) {
      navigateTo('/teacher-login');
      return;
    }
    const active = teacherAuth.getActiveTeacher();
    if (active) {
      setCurrentTeacher(active);
    } else {
      navigateTo('/teacher-login');
    }
  }, []);

  // Materials & Streams State
  const [materials, setMaterials] = useState<TeacherMaterial[]>([]);
  const [streams, setStreams] = useState<LiveStream[]>([]);

  // Search & Filter within teacher content
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('ALL');

  // Success / Error Alerts
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Modals for preview and edit
  const [previewPdfMaterial, setPreviewPdfMaterial] = useState<TeacherMaterial | null>(null);
  const [previewVideoMaterial, setPreviewVideoMaterial] = useState<TeacherMaterial | null>(null);
  const [editingMaterial, setEditingMaterial] = useState<TeacherMaterial | null>(null);

  // --------------------------------------------------------------------------
  // UNIFIED CONTENT CREATION STATE (Yaqoub Saleh Standard Model for All Teachers)
  // --------------------------------------------------------------------------
  // Teacher subjects list
  const teacherSubjects = useMemo(() => {
    const name = (currentTeacher.name || '').toLowerCase();
    const sub = (currentTeacher.subject || '').trim();

    if (name.includes('يعقوب') || name.includes('صالح') || currentTeacher.code === '2080') {
      return ['التسيير المحاسبي والمالي', 'الاقتصاد', 'القانون'];
    }
    if (name.includes('علاف') || name.includes('علّاف') || name.includes('حاتم')) {
      return ['الفيزياء'];
    }
    if (name.includes('سلمان') || name.includes('جمال')) {
      return ['الرياضيات'];
    }
    if (name.includes('جربوعة') || name.includes('سليمة')) {
      return ['الرياضيات'];
    }
    if (name.includes('عبدلي') || name.includes('بشير')) {
      return ['العلوم الطبيعية'];
    }
    if (name.includes('صيد') || name.includes('سمير')) {
      return ['العربية'];
    }
    if (name.includes('داودي') || name.includes('مريم')) {
      return ['الفرنسية'];
    }
    if (name.includes('دغيم') || name.includes('ضغيم')) {
      return ['الإنجليزية'];
    }
    if (name.includes('عروسي') || name.includes('عراسي') || name.includes('نذير')) {
      return ['الفلسفة'];
    }

    return [sub || 'الرياضيات'];
  }, [currentTeacher]);

  const [formSubject, setFormSubject] = useState<string>(teacherSubjects[0] || 'الرياضيات');

  // Default branches according to subject/teacher
  const getDefaultBranchesForSubject = useCallback((sub: string) => {
    if (sub.includes('تسيير') || sub.includes('محاسب') || sub.includes('اقتصاد') || sub.includes('قانون')) {
      return ['شعبة تسيير واقتصاد (BAC)'];
    }
    if (sub.includes('فيزيا')) {
      return [
        'شعبة علوم تجريبية (BAC)',
        'شعبة رياضيات (BAC)',
        'شعبة تقني رياضي (BAC)',
      ];
    }
    if (sub.includes('طبيع')) {
      return [
        'شعبة علوم تجريبية (BAC)',
        'شعبة رياضيات (BAC)',
      ];
    }
    if (sub.includes('رياضيات')) {
      if ((currentTeacher.name || '').includes('جربوعة')) {
        return ['شعبة تسيير واقتصاد (BAC)'];
      }
      return [
        'شعبة علوم تجريبية (BAC)',
        'شعبة رياضيات (BAC)',
        'شعبة تقني رياضي (BAC)',
        'شعبة آداب وفلسفة (BAC)',
      ];
    }
    // Languages and Philosophy for all branches
    return ALL_BRANCHES.filter((b) => !b.includes('BEM') && !b.includes('2AS') && !b.includes('مشترك'));
  }, [currentTeacher.name]);

  const [formYear, setFormYear] = useState<SecondaryYearLevel>('السنة الثالثة ثانوي');

  // Helper to get default branches according to year & subject
  const getDefaultBranchesForYear = useCallback(
    (year: SecondaryYearLevel, sub: string): string[] => {
      const yearBranches = BRANCHES_BY_YEAR[year] || BRANCHES_BY_YEAR['السنة الثالثة ثانوي'];

      if (year === 'السنة الأولى ثانوي') {
        if (sub.includes('فيزيا') || sub.includes('طبيع') || sub.includes('تكنولوجي')) {
          return ['جذع مشترك علوم وتكنولوجيا'];
        }
        if (sub.includes('فلسف')) {
          return []; // Philosophy not in 1AS
        }
        return ['جذع مشترك علوم وتكنولوجيا', 'جذع مشترك آداب'];
      }

      if (year === 'السنة الثانية ثانوي') {
        if (sub.includes('فلسف')) {
          return ['شعبة آداب وفلسفة (2AS)']; // Philosophy only in Arts & Philosophy for 2AS
        }
        if (sub.includes('تسيير') || sub.includes('محاسب') || sub.includes('اقتصاد') || sub.includes('قانون')) {
          return ['شعبة تسيير واقتصاد (2AS)'];
        }
        if (sub.includes('فيزيا')) {
          return [
            'شعبة علوم تجريبية (2AS)',
            'شعبة رياضيات (2AS)',
            'شعبة تقني رياضي (2AS)',
          ];
        }
        if (sub.includes('طبيع')) {
          return [
            'شعبة علوم تجريبية (2AS)',
            'شعبة رياضيات (2AS)',
          ];
        }
        if (sub.includes('رياضيات')) {
          return [
            'شعبة علوم تجريبية (2AS)',
            'شعبة رياضيات (2AS)',
            'شعبة تقني رياضي (2AS)',
            'شعبة آداب وفلسفة (2AS)',
          ];
        }
        return yearBranches;
      }

      // Default: 3AS
      return getDefaultBranchesForSubject(sub);
    },
    [getDefaultBranchesForSubject]
  );

  const [formBranches, setFormBranches] = useState<string[]>(() =>
    getDefaultBranchesForYear('السنة الثالثة ثانوي', teacherSubjects[0] || 'الرياضيات')
  );

  // Update default subject and branches when teacher loads
  useEffect(() => {
    if (teacherSubjects.length > 0) {
      setFormSubject(teacherSubjects[0]);
      setFormBranches(getDefaultBranchesForYear(formYear, teacherSubjects[0]));
    }
  }, [teacherSubjects, formYear, getDefaultBranchesForYear]);

  const [formTerm, setFormTerm] = useState('الفصل الأول');
  const [formUnit, setFormUnit] = useState('');
  const [formLesson, setFormLesson] = useState('');
  const [formContentType, setFormContentType] = useState<'video' | 'pdf'>('video');
  const [selectedFormFile, setSelectedFormFile] = useState<File | null>(null);
  const [formCoverUrl, setFormCoverUrl] = useState('');
  const [formIsPaid, setFormIsPaid] = useState(false);
  const [formPrice, setFormPrice] = useState<number | string>(2000);
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadStatusText, setUploadStatusText] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverFileRef = useRef<HTMLInputElement>(null);

  // Live Stream Form
  const [isCreatingStream, setIsCreatingStream] = useState(false);
  const [streamTitle, setStreamTitle] = useState('');
  const [streamBranch, setStreamBranch] = useState(ALL_BRANCHES[0]);
  const streamSubject = formSubject;
  const [streamDate, setStreamDate] = useState('');
  const [streamTime, setStreamTime] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [streamDesc, setStreamDesc] = useState('');

  // Helper for uploading cover image from local device (with light compression to keep mobile loads fast)
  const handleCoverFileUpload = (
    file: File,
    setter: (val: string) => void,
    errorSetter?: (err: string | null) => void
  ) => {
    if (!file.type.startsWith('image/')) {
      if (errorSetter) errorSetter('يرجى اختيار ملف صورة صالح (PNG, JPG, WEBP, GIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      if (errorSetter) errorSetter('حجم الصورة كبير جداً (الأقصى 5 ميغابايت).');
      return;
    }
    const readAsOriginal = () => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        if (result) setter(result);
      };
      reader.onerror = () => {
        if (errorSetter) errorSetter('تعذر قراءة ملف الصورة من جهازك.');
      };
      reader.readAsDataURL(file);
    };

    if (file.size <= 220 * 1024 || file.type === 'image/gif') {
      readAsOriginal();
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxWidth = 800;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          readAsOriginal();
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        URL.revokeObjectURL(objectUrl);
        setter(compressed);
      } catch {
        URL.revokeObjectURL(objectUrl);
        readAsOriginal();
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      readAsOriginal();
    };
    img.src = objectUrl;
  };

  // Load teacher materials
  const loadTeacherContent = useCallback(async () => {
    if (!currentTeacher.name) return;
    try {
      const all = await materialsService.getAllMaterials();
      const teacherMaterials = all.filter(
        (m) =>
          m.teacherId === currentTeacher.id ||
          normalizeTeacherName(m.teacherName) === normalizeTeacherName(currentTeacher.name)
      );
      setMaterials(teacherMaterials);

      const teacherStreams = liveStreamService.getStreamsForTeacher(currentTeacher.id);
      setStreams(teacherStreams);
    } catch (err) {
      console.error('Failed to load teacher content:', err);
    }
  }, [currentTeacher]);

  useEffect(() => {
    loadTeacherContent();
    const unsubMat = materialsService.subscribeToChanges(() => loadTeacherContent());
    const unsubStream = liveStreamService.subscribe(() => {
      setStreams(liveStreamService.getStreamsForTeacher(currentTeacher.id));
    });

    return () => {
      unsubMat();
      unsubStream();
    };
  }, [loadTeacherContent, currentTeacher.id]);

  // Filtered lists
  const teacherVideos = materials.filter((m) => m.type === 'video');
  const teacherPdfs = materials.filter((m) => m.type === 'pdf');

  const filteredVideos = teacherVideos.filter((v) => {
    const matchesSearch =
      !searchQuery ||
      v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.unitOrLesson.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBranch = selectedBranchFilter === 'ALL' || v.branch === selectedBranchFilter;
    return matchesSearch && matchesBranch;
  });

  const filteredPdfs = teacherPdfs.filter((p) => {
    const matchesSearch =
      !searchQuery ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.unitOrLesson.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBranch = selectedBranchFilter === 'ALL' || p.branch === selectedBranchFilter;
    return matchesSearch && matchesBranch;
  });

  // Handle Unified Publish (Yaqoub Saleh Standard Model)
  const handlePublishUnifiedContent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formLesson.trim()) {
      setActionError('يرجى إدخال عنوان الدرس.');
      return;
    }
    if (!formUnit.trim()) {
      setActionError('يرجى تحديد أو كتابة عنوان الوحدة.');
      return;
    }
    if (formBranches.length === 0) {
      if (formYear === 'السنة الأولى ثانوي' && formSubject.includes('فلسف')) {
        setActionError('مادة الفلسفة غير مدرجة في المنهاج الرسمي للسنة الأولى ثانوي، يرجى اختيار سنة دراسية أخرى.');
      } else {
        setActionError('يرجى اختيار شعبة واحدة على الأقل.');
      }
      return;
    }
    if (!selectedFormFile) {
      setActionError(formContentType === 'video' ? 'يرجى اختيار ملف الفيديو من جهازك.' : 'يرجى اختيار ملف PDF من جهازك.');
      return;
    }

    setIsSubmittingForm(true);
    setUploadProgress(0);
    setUploadStatusText('جاري تحضير ورفع الملف...');
    setActionError(null);
    try {
      const primaryBranch = formBranches[0];
      const teacherProfile = {
        id: currentTeacher.id || `teacher-${currentTeacher.code}`,
        firstName: currentTeacher.name || 'أستاذ',
        lastName: '',
        role: 'teacher',
        branch: primaryBranch,
        gender: 'boy',
      } as any;

      // Upload the file ONCE to backend storage with live progress %
      const uploadedPrimary = await materialsService.uploadMaterial(
        selectedFormFile,
        {
          title: formLesson.trim(),
          type: formContentType,
          category: 'lesson',
          branch: primaryBranch,
          yearLevel: formYear,
          subjectName: formSubject,
          unitOrLesson: formUnit.trim(),
          playlist: formUnit.trim(),
          coverUrl: formCoverUrl.trim(),
          isPaid: formIsPaid,
          price: formIsPaid ? Number(formPrice) || 0 : 0,
          term: formTerm,
          unit: formUnit.trim(),
          lesson: formLesson.trim(),
        },
        teacherProfile,
        (percent) => {
          setUploadProgress(percent);
          setUploadStatusText(
            percent >= 99 ? 'جاري معالجة الملف وحفظه...' : `جاري رفع الملف... ${percent}%`
          );
        }
      );

      // Clone/link to any additional selected branches instantly without re-uploading the file
      const remainingBranches = formBranches.slice(1);
      if (remainingBranches.length > 0) {
        setUploadStatusText(`جاري ربط المحتوى ببقية الشعب (${remainingBranches.length})...`);
        await materialsService.cloneMaterialToBranches(uploadedPrimary, remainingBranches, teacherProfile);
      }

      const publishedLesson = formLesson;
      setFormLesson('');
      setSelectedFormFile(null);
      setFormCoverUrl('');
      setFormIsPaid(false);
      setFormPrice(2000);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (coverFileRef.current) coverFileRef.current.value = '';

      setActionSuccess(`تم نشر (${publishedLesson}) بنجاح في ${formTerm} — ${formUnit}!`);
      setTimeout(() => setActionSuccess(null), 5000);
      await loadTeacherContent();
      setActiveTab(formContentType === 'video' ? 'videos' : 'pdfs');
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'فشل نشر المحتوى التعليمي.');
    } finally {
      setIsSubmittingForm(false);
      setUploadProgress(0);
      setUploadStatusText('');
    }
  };

  // Handle Delete Material
  const handleDeleteMaterial = async (id: string, title: string) => {
    if (!window.confirm(`هل أنت متأكد من حذف المادة التعليمية: "${title}"؟`)) return;
    try {
      await materialsService.deleteMaterial(id);
      loadTeacherContent();
      setActionSuccess('تم حذف المادة بنجاح.');
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'فشل الحذف');
    }
  };

  // Handle Edit Material Save
  const handleSaveEdit = async (id: string, updates: Partial<TeacherMaterial>) => {
    try {
      await materialsService.updateMaterial(id, updates);
      await loadTeacherContent();
      setActionSuccess('تم حفظ التعديلات بنجاح.');
      setTimeout(() => setActionSuccess(null), 3000);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'فشل حفظ التعديلات.');
    }
  };

  // Handle Create Live Stream
  const handleCreateLiveStream = (e: React.FormEvent) => {
    e.preventDefault();
    if (!streamTitle || !streamDate) {
      setActionError('يرجى تحديد عنوان وتاريخ البث المباشر.');
      return;
    }

    const scheduledTime = `${streamDate} ${streamTime || '18:00'}`;
    liveStreamService.createStream({
      title: streamTitle,
      branch: streamBranch,
      subjectName: streamSubject,
      scheduledTime,
      teacherId: currentTeacher.id,
      teacherName: currentTeacher.name,
      streamUrl,
      description: streamDesc,
    });

    setStreamTitle('');
    setStreamDate('');
    setStreamTime('');
    setStreamUrl('');
    setStreamDesc('');
    setIsCreatingStream(false);
    setActionSuccess('تمت جدولة البث المباشر بنجاح! سيتم إشعار التلاميذ المستهدفين.');
    setTimeout(() => setActionSuccess(null), 5000);
  };

  // Handle Start / End Stream
  const handleStartStream = (id: string) => {
    liveStreamService.startStream(id);
    setActionSuccess('تم بدء البث المباشر بنجاح! أنت الآن على الهواء مباشرة.');
    setTimeout(() => setActionSuccess(null), 4000);
  };

  const handleEndStream = (id: string) => {
    if (!window.confirm('هل تريد إنهاء جلسة البث المباشر الحالية؟')) return;
    liveStreamService.endStream(id);
    setActionSuccess('تم إنهاء البث المباشر بنجاح.');
    setTimeout(() => setActionSuccess(null), 4000);
  };

  const handleDeleteStream = (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا البث المباشر؟')) return;
    liveStreamService.deleteStream(id);
  };

  // Handle Logout
  const handleLogout = () => {
    teacherAuth.logout();
    navigateTo('/teacher-login');
  };

  const suggestedUnits = useMemo(() => getSuggestedUnitsForSubject(formSubject), [formSubject]);

  return (
    <div className="admin-page" style={{ minHeight: '90vh' }}>
      <div className="container admin-container">
        {/* Breadcrumb — Clean, no duplicate الرئيسية */}
        <Breadcrumb
          items={[
            { label: 'لوحة الأستاذ', isCurrent: true },
          ]}
        />

        {/* Global Notifications */}
        {actionSuccess && (
          <div
            style={{
              margin: '1rem 0',
              padding: '0.85rem 1.25rem',
              borderRadius: 'var(--radius-lg)',
              background: 'rgba(16, 185, 129, 0.15)',
              border: '1px solid #10b981',
              color: '#34d399',
              fontWeight: 700,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <Check size={18} />
            <span>{actionSuccess}</span>
          </div>
        )}

        {actionError && (
          <div
            style={{
              margin: '1rem 0',
              padding: '0.85rem 1.25rem',
              borderRadius: 'var(--radius-lg)',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid #ef4444',
              color: '#f87171',
              fontWeight: 700,
              fontSize: '0.9rem',
            }}
          >
            {actionError}
          </div>
        )}

        {/* Top Header Card */}
        <div
          className="admin-header-card glass-card-gold"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '1.75rem',
            borderRadius: 'var(--radius-2xl)',
            marginBottom: '1.75rem',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 'var(--radius-xl)',
                background: 'rgba(245, 158, 11, 0.2)',
                border: '2px solid var(--border-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-gold-400)',
                flexShrink: 0,
              }}
            >
              <GraduationCap size={32} />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 900, color: '#fff' }}>
                  {getTeacherGreeting(currentTeacher.name)}
                </h1>
                <span
                  style={{
                    fontSize: '0.78rem',
                    background: 'rgba(245, 158, 11, 0.18)',
                    color: 'var(--color-gold-400)',
                    padding: '0.2rem 0.65rem',
                    borderRadius: 'var(--radius-full)',
                    fontWeight: 800,
                    border: '1px solid var(--border-gold)',
                  }}
                >
                  كود الدخول: {currentTeacher.code}
                </span>
              </div>

              <p style={{ margin: '0.35rem 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                مدرّس مادة {currentTeacher.subject} • المنصة التعليمية جيل ابن باديس
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Button
              type="button"
              variant="gold"
              size="sm"
              leftIcon={<Plus size={16} />}
              onClick={() => setActiveTab('add')}
            >
              + إضافة محتوى
            </Button>
            <Button
              type="button"
              variant="glass"
              size="sm"
              leftIcon={<LogOut size={16} />}
              onClick={handleLogout}
            >
              تسجيل الخروج
            </Button>
          </div>
        </div>

        {/* Navigation Tabs Bar — 'نظرة عامة' instead of duplicate 'الرئيسية' */}
        <div className="admin-tabs-bar" style={{ marginBottom: '1.5rem', overflowX: 'auto' }}>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'overview' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <Sparkles size={17} />
            <span>نظرة عامة</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'videos' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('videos')}
          >
            <Video size={17} />
            <span>فيديو</span>
            <span className="tab-count-badge">{teacherVideos.length}</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'pdfs' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('pdfs')}
          >
            <FileText size={17} />
            <span>ملفات PDF</span>
            <span className="tab-count-badge">{teacherPdfs.length}</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'live' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('live')}
          >
            <Radio size={17} />
            <span>البث المباشر</span>
            <span className="tab-count-badge">{streams.length}</span>
          </button>

          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'add' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('add')}
          >
            <Plus size={17} />
            <span>إضافة محتوى تعليمي</span>
          </button>
        </div>

        {/* =====================================================================
            TAB 1: OVERVIEW (نظرة عامة)
            ===================================================================== */}
        {activeTab === 'overview' && (
          <div>
            {/* Quick Summary Grid */}
            <div className="admin-stats-summary-grid" style={{ marginBottom: '1.75rem' }}>
              <div className="admin-stat-card glass-card">
                <div
                  className="admin-stat-icon-wrap"
                  style={{ background: 'rgba(124, 58, 237, 0.18)', color: 'var(--color-primary-300)' }}
                >
                  <Film size={24} />
                </div>
                <div className="admin-stat-info">
                  <span className="admin-stat-value">{teacherVideos.length}</span>
                  <span className="admin-stat-label">فيديوهات منشورة</span>
                </div>
              </div>

              <div className="admin-stat-card glass-card">
                <div
                  className="admin-stat-icon-wrap"
                  style={{ background: 'rgba(245, 158, 11, 0.18)', color: 'var(--color-gold-400)' }}
                >
                  <FileText size={24} />
                </div>
                <div className="admin-stat-info">
                  <span className="admin-stat-value">{teacherPdfs.length}</span>
                  <span className="admin-stat-label">ملفات PDF ومراجع</span>
                </div>
              </div>

              <div className="admin-stat-card glass-card">
                <div
                  className="admin-stat-icon-wrap"
                  style={{ background: 'rgba(239, 68, 68, 0.18)', color: '#f87171' }}
                >
                  <Radio size={24} />
                </div>
                <div className="admin-stat-info">
                  <span className="admin-stat-value">{streams.length}</span>
                  <span className="admin-stat-label">جلسات بث مباشر</span>
                </div>
              </div>

              <div className="admin-stat-card glass-card">
                <div
                  className="admin-stat-icon-wrap"
                  style={{ background: 'rgba(16, 185, 129, 0.18)', color: '#34d399' }}
                >
                  <GraduationCap size={24} />
                </div>
                <div className="admin-stat-info">
                  <span className="admin-stat-value">{materials.length}</span>
                  <span className="admin-stat-label">إجمالي المواد المنشورة</span>
                </div>
              </div>
            </div>

            {/* Recent Uploads Showcase */}
            <div className="glass-card" style={{ padding: '1.5rem', borderRadius: 'var(--radius-xl)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h4 style={{ margin: 0, fontWeight: 800 }}>آخر المواد التعليمية المنشورة من طرفك</h4>
                <Button
                  type="button"
                  variant="glass"
                  size="sm"
                  onClick={() => setActiveTab('videos')}
                >
                  عرض جميع المحتويات
                </Button>
              </div>

              {materials.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
                  لم تقم بنشر أي دروس أو ملفات بعد. اضغط على "إضافة محتوى تعليمي" للبدء.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {materials.slice(0, 5).map((m) => (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.85rem 1rem',
                        borderRadius: 'var(--radius-md)',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid var(--border-subtle)',
                        gap: '1rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 'var(--radius-sm)',
                            background: m.type === 'video' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                            color: m.type === 'video' ? 'var(--color-gold-400)' : '#34d399',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {m.type === 'video' ? <Video size={18} /> : <FileText size={18} />}
                        </div>
                        <div>
                          <strong style={{ fontSize: '0.95rem', color: '#fff' }}>{m.title}</strong>
                          <div style={{ display: 'flex', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                            <span>{m.subjectName}</span>
                            {m.yearLevel && (
                              <>
                                <span>•</span>
                                <span style={{ color: '#60a5fa', fontWeight: 700 }}>{m.yearLevel}</span>
                              </>
                            )}
                            <span>•</span>
                            <span>{m.branch}</span>
                            {m.term && (
                              <>
                                <span>•</span>
                                <span style={{ color: 'var(--color-gold-400)' }}>{m.term}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {m.type === 'video' ? (
                          <button
                            type="button"
                            className="action-icon-btn edit-btn"
                            title="تشغيل الفيديو"
                            onClick={() => setPreviewVideoMaterial(m)}
                          >
                            <Play size={15} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="action-icon-btn edit-btn"
                            title="مطالعة الملف"
                            onClick={() => setPreviewPdfMaterial(m)}
                          >
                            <Eye size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =====================================================================
            TAB 2: VIDEOS (فيديو)
            ===================================================================== */}
        {activeTab === 'videos' && (
          <div>
            <div className="admin-filter-bar glass-card" style={{ marginBottom: '1.25rem' }}>
              <div className="admin-search-wrapper">
                <Search size={18} className="search-icon" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث في فيديوهاتك..."
                  className="admin-search-input"
                />
              </div>

              <div className="admin-select-wrapper">
                <Layers size={18} className="select-icon" />
                <select
                  value={selectedBranchFilter}
                  onChange={(e) => setSelectedBranchFilter(e.target.value)}
                  className="admin-filter-select"
                >
                  <option value="ALL">جميع الشعب ({teacherVideos.length})</option>
                  {ALL_BRANCHES.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <Button
                type="button"
                variant="gold"
                size="md"
                leftIcon={<Plus size={16} />}
                onClick={() => {
                  setFormContentType('video');
                  setActiveTab('add');
                }}
              >
                + إضافة فيديو
              </Button>
            </div>

            {filteredVideos.length === 0 ? (
              <div className="admin-empty-state glass-card" style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
                <Film size={42} style={{ color: 'var(--color-gold-400)', margin: '0 auto 1rem' }} />
                <h3>لا توجد فيديوهات منشورة حالياً</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                  لم تقم بنشر أي دروس فيديو بعد. اضغط على الزر أدناه لبدء النشر فوراً.
                </p>
                <Button
                  type="button"
                  variant="gold"
                  size="md"
                  onClick={() => {
                    setFormContentType('video');
                    setActiveTab('add');
                  }}
                  leftIcon={<Plus size={16} />}
                >
                  إضافة أول فيديو
                </Button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
                {filteredVideos.map((vid) => (
                  <div
                    key={vid.id}
                    className="glass-card-gold"
                    style={{
                      borderRadius: 'var(--radius-xl)',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    {/* Thumbnail */}
                    <div
                      style={{
                        position: 'relative',
                        height: 180,
                        background: 'rgba(0,0,0,0.5)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onClick={() => setPreviewVideoMaterial(vid)}
                    >
                      {vid.coverUrl ? (
                        <img src={vid.coverUrl} alt={vid.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <Video size={42} style={{ color: 'var(--color-gold-400)' }} />
                      )}
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'rgba(0,0,0,0.3)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: '50%',
                            background: 'var(--color-gold-400)',
                            color: '#000',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Play size={20} fill="#000" />
                        </div>
                      </div>
                      <div style={{ position: 'absolute', bottom: 10, right: 10, background: 'rgba(0,0,0,0.7)', color: '#fff', fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: 4 }}>
                        فيديو
                      </div>
                    </div>

                    {/* Details */}
                    <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                          <span style={{ fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', background: 'rgba(245, 158, 11, 0.15)', color: 'var(--color-gold-400)', fontWeight: 700 }}>
                            {vid.subjectName}
                          </span>
                          {vid.yearLevel && (
                            <span style={{ fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', fontWeight: 700 }}>
                              {vid.yearLevel}
                            </span>
                          )}
                          {vid.term && (
                            <span style={{ fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', background: 'rgba(255, 255, 255, 0.08)', color: '#fff' }}>
                              {vid.term}
                            </span>
                          )}
                          <span style={{ fontSize: '0.75rem', padding: '0.15rem 0.5rem', borderRadius: 'var(--radius-full)', background: vid.isPaid ? 'rgba(245, 158, 11, 0.18)' : 'rgba(16, 185, 129, 0.18)', color: vid.isPaid ? 'var(--color-gold-400)' : '#34d399', fontWeight: 800 }}>
                            {vid.isPaid ? `مدفوع (${vid.price} دج)` : 'مجاني'}
                          </span>
                        </div>

                        <h4 style={{ margin: '0 0 0.35rem', fontSize: '1.1rem', fontWeight: 800, color: '#fff' }}>
                          {vid.title}
                        </h4>

                        {vid.unit && (
                          <p style={{ margin: 0, fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                            {vid.unit}
                          </p>
                        )}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {vid.branch}
                        </span>

                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            className="action-icon-btn edit-btn"
                            title="تعديل الفيديو"
                            onClick={() => setEditingMaterial(vid)}
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            className="action-icon-btn delete-btn"
                            title="حذف الفيديو"
                            onClick={() => handleDeleteMaterial(vid.id, vid.title)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =====================================================================
            TAB 3: PDFS (ملفات PDF)
            ===================================================================== */}
        {activeTab === 'pdfs' && (
          <div>
            <div className="admin-filter-bar glass-card" style={{ marginBottom: '1.25rem' }}>
              <div className="admin-search-wrapper">
                <Search size={18} className="search-icon" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث في ملفات PDF..."
                  className="admin-search-input"
                />
              </div>

              <div className="admin-select-wrapper">
                <Layers size={18} className="select-icon" />
                <select
                  value={selectedBranchFilter}
                  onChange={(e) => setSelectedBranchFilter(e.target.value)}
                  className="admin-filter-select"
                >
                  <option value="ALL">جميع الشعب ({teacherPdfs.length})</option>
                  {ALL_BRANCHES.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <Button
                type="button"
                variant="gold"
                size="md"
                leftIcon={<Plus size={16} />}
                onClick={() => {
                  setFormContentType('pdf');
                  setActiveTab('add');
                }}
              >
                + إضافة ملف PDF
              </Button>
            </div>

            {filteredPdfs.length === 0 ? (
              <div className="admin-empty-state glass-card" style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
                <FileText size={42} style={{ color: 'var(--color-gold-400)', margin: '0 auto 1rem' }} />
                <h3>لا توجد ملفات PDF منشورة حالياً</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                  لم تقم بنشر أي ملخصات أو سلاسل PDF بعد. اضغط على الزر أدناه لبدء النشر.
                </p>
                <Button
                  type="button"
                  variant="gold"
                  size="md"
                  onClick={() => {
                    setFormContentType('pdf');
                    setActiveTab('add');
                  }}
                  leftIcon={<Plus size={16} />}
                >
                  إضافة أول ملف PDF
                </Button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.25rem' }}>
                {filteredPdfs.map((pdf) => (
                  <div
                    key={pdf.id}
                    className="glass-card-gold"
                    style={{
                      borderRadius: 'var(--radius-xl)',
                      padding: '1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      border: '1px solid var(--border-medium)',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 'var(--radius-md)',
                            background: 'rgba(16, 185, 129, 0.15)',
                            color: '#34d399',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <FileText size={24} />
                        </div>

                        <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.55rem', borderRadius: 'var(--radius-full)', background: pdf.isPaid ? 'rgba(245, 158, 11, 0.18)' : 'rgba(16, 185, 129, 0.18)', color: pdf.isPaid ? 'var(--color-gold-400)' : '#34d399', fontWeight: 800 }}>
                          {pdf.isPaid ? `مدفوع (${pdf.price} دج)` : 'مجاني'}
                        </span>
                      </div>

                      <h4 style={{ margin: '0 0 0.35rem', fontSize: '1.1rem', fontWeight: 800, color: '#fff' }}>
                        {pdf.title}
                      </h4>

                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                        <span>{pdf.subjectName}</span>
                        {pdf.yearLevel && (
                          <>
                            <span>•</span>
                            <span style={{ color: '#60a5fa', fontWeight: 700 }}>{pdf.yearLevel}</span>
                          </>
                        )}
                        {pdf.term && (
                          <>
                            <span>•</span>
                            <span style={{ color: 'var(--color-gold-400)' }}>{pdf.term}</span>
                          </>
                        )}
                        {pdf.unit && (
                          <>
                            <span>•</span>
                            <span>{pdf.unit}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1.25rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {pdf.branch}
                      </span>

                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="action-icon-btn edit-btn"
                          title="مطالعة الملف"
                          onClick={() => setPreviewPdfMaterial(pdf)}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="action-icon-btn edit-btn"
                          title="تعديل"
                          onClick={() => setEditingMaterial(pdf)}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          className="action-icon-btn delete-btn"
                          title="حذف"
                          onClick={() => handleDeleteMaterial(pdf.id, pdf.title)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =====================================================================
            TAB 4: LIVE STREAM (البث المباشر)
            ===================================================================== */}
        {activeTab === 'live' && (
          <div>
            <div
              className="glass-card"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1.5rem',
                borderRadius: 'var(--radius-xl)',
                marginBottom: '1.5rem',
                flexWrap: 'wrap',
                gap: '1rem',
              }}
            >
              <div>
                <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.25rem', fontWeight: 800 }}>
                  جلسات البث المباشر
                </h3>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                  جدولة وإدارة البث المباشر المخصص لتلاميذك مع التنبيه الفوري.
                </p>
              </div>

              <Button
                type="button"
                variant="gold"
                size="md"
                leftIcon={<Plus size={16} />}
                onClick={() => setIsCreatingStream(true)}
              >
                + جدولة بث جديد
              </Button>
            </div>

            {isCreatingStream && (
              <div className="glass-card-gold" style={{ padding: '1.75rem', borderRadius: 'var(--radius-xl)', marginBottom: '1.5rem' }}>
                <h4 style={{ margin: '0 0 1.25rem', fontWeight: 800 }}>جدولة جلسة بث مباشر جديدة</h4>
                <form onSubmit={handleCreateLiveStream} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">عنوان البث*</label>
                    <input
                      type="text"
                      required
                      value={streamTitle}
                      onChange={(e) => setStreamTitle(e.target.value)}
                      placeholder="مثال: مراجعة شاملة للامتحان"
                      className="form-input"
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">المادة*</label>
                    <input
                      type="text"
                      readOnly
                      value={streamSubject}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">الشعبة المستهدفة*</label>
                    <select
                      value={streamBranch}
                      onChange={(e) => setStreamBranch(e.target.value)}
                      className="form-input"
                    >
                      {ALL_BRANCHES.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">تاريخ البث*</label>
                    <input
                      type="date"
                      required
                      value={streamDate}
                      onChange={(e) => setStreamDate(e.target.value)}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">وقت البث*</label>
                    <input
                      type="time"
                      value={streamTime}
                      onChange={(e) => setStreamTime(e.target.value)}
                      className="form-input"
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">رابط البث (YouTube/Zoom/Meet)*</label>
                    <input
                      type="url"
                      value={streamUrl}
                      onChange={(e) => setStreamUrl(e.target.value)}
                      placeholder="https://..."
                      className="form-input"
                      dir="ltr"
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                    <Button type="button" variant="glass" size="md" onClick={() => setIsCreatingStream(false)}>
                      إلغاء
                    </Button>
                    <Button type="submit" variant="gold" size="md">
                      تأكيد وجدولة
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {streams.length === 0 ? (
              <div className="admin-empty-state glass-card" style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
                <Radio size={42} style={{ color: 'var(--color-gold-400)', margin: '0 auto 1rem' }} />
                <h3>لا توجد جلسات بث مباشر مجدولة</h3>
                <p style={{ color: 'var(--text-secondary)' }}>
                  يمكنك جدولة بث مباشر في أي وقت للتفاعل المباشر مع تلاميذك.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {streams.map((st) => (
                  <div
                    key={st.id}
                    className="glass-card"
                    style={{
                      padding: '1.25rem 1.5rem',
                      borderRadius: 'var(--radius-lg)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '1rem',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                        <span
                          style={{
                            fontSize: '0.75rem',
                            padding: '0.15rem 0.5rem',
                            borderRadius: 'var(--radius-full)',
                            background: st.status === 'live' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                            color: st.status === 'live' ? '#f87171' : 'var(--color-gold-400)',
                            fontWeight: 800,
                          }}
                        >
                          {st.status === 'live' ? 'مباشر الآن' : 'مجدول'}
                        </span>
                        <strong style={{ fontSize: '1.05rem', color: '#fff' }}>{st.title}</strong>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        <Calendar size={14} />
                        <span>{st.scheduledTime}</span>
                        <span>•</span>
                        <span>{st.branch}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {st.status !== 'live' ? (
                        <Button
                          type="button"
                          variant="gold"
                          size="sm"
                          onClick={() => handleStartStream(st.id)}
                        >
                          بدء البث الآن
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="glass"
                          size="sm"
                          onClick={() => handleEndStream(st.id)}
                          style={{ color: '#ef4444', borderColor: '#ef4444' }}
                        >
                          إنهاء البث
                        </Button>
                      )}
                      <button
                        type="button"
                        className="action-icon-btn delete-btn"
                        onClick={() => handleDeleteStream(st.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =====================================================================
            TAB 5: ADD CONTENT (النموذج الموحد ليعقوب صالح المطبق على جميع الأساتذة)
            ===================================================================== */}
        {activeTab === 'add' && (
          <div className="glass-card-gold" style={{ padding: '2rem', borderRadius: 'var(--radius-xl)' }}>
            <div style={{ textAlign: 'center', maxWidth: 650, margin: '0 auto 2rem' }}>
              <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.45rem', fontWeight: 800 }}>
                إضافة محتوى تعليمي جديد
              </h3>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                المحتوى الذي تنشره هنا سيظهر فورًا لتلاميذك في الفصل والوحدة المحددة.
              </p>
            </div>

            <form onSubmit={handlePublishUnifiedContent} style={{ maxWidth: 720, margin: '0 auto' }}>
              {/* 1. المادة — مخصصة حسب الأستاذ والمواد التي يدرسها */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: 700 }}>1. المادة*</label>
                {teacherSubjects.length > 1 ? (
                  <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                    {teacherSubjects.map((sub) => {
                      const isSelected = formSubject === sub;
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => {
                            setFormSubject(sub);
                            setFormBranches(getDefaultBranchesForYear(formYear, sub));
                          }}
                          style={{
                            padding: '0.65rem 1.25rem',
                            borderRadius: 'var(--radius-md)',
                            border: isSelected ? '2px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                            background: isSelected ? 'rgba(245, 158, 11, 0.22)' : 'rgba(0, 0, 0, 0.25)',
                            color: isSelected ? 'var(--color-gold-400)' : 'var(--text-secondary)',
                            fontWeight: 800,
                            cursor: 'pointer',
                            fontSize: '0.95rem',
                            transition: 'all var(--transition-fast)',
                          }}
                        >
                          {sub}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    type="text"
                    readOnly
                    value={formSubject}
                    className="form-input"
                    style={{ fontWeight: 700, background: 'rgba(245, 158, 11, 0.08)', borderColor: 'var(--border-gold)' }}
                  />
                )}
              </div>

              {/* 2. السنة الدراسية — الأولى، الثانية، أو الثالثة ثانوي */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                  <label className="form-label" style={{ margin: 0, fontWeight: 700 }}>
                    <span>2. السنة الدراسية المقررة*</span>
                  </label>
                  <span
                    style={{
                      fontSize: '0.78rem',
                      background: 'rgba(59, 130, 246, 0.15)',
                      color: '#60a5fa',
                      padding: '0.15rem 0.65rem',
                      borderRadius: 'var(--radius-full)',
                      fontWeight: 700,
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                    }}
                  >
                    التعليم الثانوي
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                  {SECONDARY_YEARS.map((yr) => {
                    const isSelected = formYear === yr.id;
                    return (
                      <button
                        key={yr.id}
                        type="button"
                        onClick={() => {
                          setFormYear(yr.id);
                          setFormBranches(getDefaultBranchesForYear(yr.id, formSubject));
                        }}
                        style={{
                          padding: '0.85rem 0.75rem',
                          borderRadius: 'var(--radius-md)',
                          border: isSelected ? '2px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                          background: isSelected ? 'rgba(245, 158, 11, 0.22)' : 'rgba(0, 0, 0, 0.25)',
                          color: isSelected ? 'var(--color-gold-400)' : 'var(--text-secondary)',
                          fontWeight: 800,
                          cursor: 'pointer',
                          textAlign: 'center',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '0.35rem',
                          transition: 'all var(--transition-fast)',
                          boxShadow: isSelected ? '0 0 16px rgba(245, 158, 11, 0.25)' : 'none',
                        }}
                      >
                        <span style={{ fontSize: '0.98rem' }}>{yr.label}</span>
                        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              padding: '0.1rem 0.5rem',
                              borderRadius: 'var(--radius-full)',
                              background: isSelected ? 'var(--color-gold-400)' : 'rgba(255, 255, 255, 0.08)',
                              color: isSelected ? '#000' : 'var(--text-muted)',
                              fontWeight: 800,
                            }}
                          >
                            {yr.badge}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. الشعب المستهدفة */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <label className="form-label" style={{ margin: 0, fontWeight: 700 }}>
                    <span>3. الشُعب المستهدفة ({formYear})*</span>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        background: 'rgba(245, 158, 11, 0.18)',
                        color: 'var(--color-gold-400)',
                        padding: '0.15rem 0.55rem',
                        borderRadius: 'var(--radius-full)',
                        fontWeight: 700,
                        border: '1px solid var(--border-gold)',
                        marginRight: '0.5rem',
                      }}
                    >
                      {formBranches.length} شُعب محددة
                    </span>
                  </label>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    <button
                      type="button"
                      onClick={() => setFormBranches(getDefaultBranchesForYear(formYear, formSubject))}
                      style={{
                        fontSize: '0.75rem',
                        padding: '0.2rem 0.6rem',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                      }}
                    >
                      الشعب الأساسية
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormBranches(BRANCHES_BY_YEAR[formYear] || [])}
                      style={{
                        fontSize: '0.75rem',
                        padding: '0.2rem 0.6rem',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                      }}
                    >
                      جميع شعب {formYear}
                    </button>
                  </div>
                </div>

                {formYear === 'السنة الأولى ثانوي' && formSubject.includes('فلسف') ? (
                  <div style={{ padding: '0.85rem 1rem', borderRadius: 'var(--radius-md)', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#fca5a5', fontSize: '0.88rem' }}>
                    ملاحظة: مادة الفلسفة غير مبرمجة في المنهاج الرسمي للسنة الأولى ثانوي.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '0.5rem' }}>
                    {(BRANCHES_BY_YEAR[formYear] || []).map((b) => {
                      const isSelected = formBranches.includes(b);
                      return (
                        <button
                          key={b}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              if (formBranches.length > 1) {
                                setFormBranches(formBranches.filter((x) => x !== b));
                              }
                            } else {
                              setFormBranches([...formBranches, b]);
                            }
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.55rem 0.75rem',
                            borderRadius: 'var(--radius-md)',
                            border: isSelected ? '1.5px solid var(--color-gold-400)' : '1px solid var(--border-subtle)',
                            background: isSelected ? 'rgba(245, 158, 11, 0.14)' : 'rgba(0, 0, 0, 0.22)',
                            color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                            fontWeight: isSelected ? 700 : 500,
                            fontSize: '0.82rem',
                            cursor: 'pointer',
                            textAlign: 'right',
                            transition: 'all var(--transition-fast)',
                          }}
                        >
                          <div
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: '4px',
                              border: isSelected ? 'none' : '1.5px solid var(--border-subtle)',
                              background: isSelected ? 'var(--color-gold-400)' : 'transparent',
                              color: '#000',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {isSelected && <Check size={12} strokeWidth={3} />}
                          </div>
                          <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {b}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 4. الفصل */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: 700 }}>4. الفصل*</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                  {['الفصل الأول', 'الفصل الثاني', 'الفصل الثالث'].map((term) => {
                    const isSelected = formTerm === term;
                    return (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setFormTerm(term)}
                        style={{
                          padding: '0.75rem 1rem',
                          borderRadius: 'var(--radius-md)',
                          border: isSelected ? '2px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                          background: isSelected ? 'rgba(245, 158, 11, 0.2)' : 'rgba(0, 0, 0, 0.25)',
                          color: isSelected ? 'var(--color-gold-400)' : 'var(--text-secondary)',
                          fontWeight: 800,
                          cursor: 'pointer',
                          textAlign: 'center',
                          fontSize: '0.95rem',
                          transition: 'all var(--transition-fast)',
                        }}
                      >
                        {term}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. الوحدة */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: 700 }}>5. الوحدة*</label>
                <input
                  type="text"
                  required
                  value={formUnit}
                  onChange={(e) => setFormUnit(e.target.value)}
                  placeholder="مثال: الوحدة 1 أو اختر من القائمة المقترحة..."
                  className="form-input"
                  list="unified-units-list"
                />
                <datalist id="unified-units-list">
                  {suggestedUnits.map((u) => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
              </div>

              {/* 6. الدرس */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: 700 }}>6. الدرس*</label>
                <input
                  type="text"
                  required
                  value={formLesson}
                  onChange={(e) => setFormLesson(e.target.value)}
                  placeholder="مثال: الدرس 1: شرح المفاهيم وحل التمارين"
                  className="form-input"
                />
              </div>

              {/* 7. المحتوى: فيديو أو PDF */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: 700 }}>7. المحتوى: فيديو أو PDF*</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setFormContentType('video');
                      setSelectedFormFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: formContentType === 'video' ? '2px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                      background: formContentType === 'video' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(0, 0, 0, 0.25)',
                      color: formContentType === 'video' ? 'var(--color-gold-400)' : 'var(--text-secondary)',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      fontSize: '0.95rem',
                    }}
                  >
                    <Video size={18} />
                    <span>فيديو</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormContentType('pdf');
                      setSelectedFormFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: formContentType === 'pdf' ? '2px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                      background: formContentType === 'pdf' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(0, 0, 0, 0.25)',
                      color: formContentType === 'pdf' ? 'var(--color-gold-400)' : 'var(--text-secondary)',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      fontSize: '0.95rem',
                    }}
                  >
                    <FileText size={18} />
                    <span>ملف PDF</span>
                  </button>
                </div>
              </div>

              {/* رفع الملف من الجهاز */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: 700 }}>
                  {formContentType === 'video' ? 'رفع ملف الفيديو من جهازك*' : 'رفع ملف PDF من جهازك*'}
                </label>
                <div
                  className="upload-dropzone"
                  style={{
                    padding: '1.5rem',
                    border: '2px dashed var(--border-subtle)',
                    borderRadius: 'var(--radius-lg)',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: selectedFormFile ? 'rgba(245, 158, 11, 0.08)' : 'rgba(0, 0, 0, 0.2)',
                  }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={30} style={{ color: 'var(--color-gold-400)', margin: '0 auto 0.5rem' }} />
                  <p style={{ margin: '0 0 0.35rem', fontWeight: 700 }}>
                    {selectedFormFile
                      ? selectedFormFile.name
                      : formContentType === 'video'
                      ? 'اضغط لاختيار ملف الفيديو من جهازك'
                      : 'اضغط لاختيار ملف PDF من جهازك'}
                  </p>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {selectedFormFile
                      ? `${(selectedFormFile.size / (1024 * 1024)).toFixed(2)} MB`
                      : formContentType === 'video'
                      ? 'MP4, WEBM, MKV, MOV, AVI, 3GP'
                      : 'ملف PDF'}
                  </span>
                  <input
                    type="file"
                    ref={fileInputRef}
                    style={{ display: 'none' }}
                    accept={formContentType === 'video' ? 'video/*,.mp4,.webm,.mkv,.mov,.m4v,.3gp,.avi' : '.pdf,application/pdf'}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSelectedFormFile(file);
                        if (!formLesson) {
                          const cleanName = file.name.replace(/\.[^/.]+$/, '');
                          setFormLesson(cleanName);
                        }
                      }
                    }}
                  />
                </div>
              </div>

              {/* صورة الغلاف (اختياري) */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: 700 }}>صورة الغلاف (اختياري)</label>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <Button
                    type="button"
                    variant="glass"
                    size="sm"
                    onClick={() => coverFileRef.current?.click()}
                    leftIcon={<Upload size={14} />}
                  >
                    رفع صورة من جهازك
                  </Button>
                  <input
                    type="file"
                    ref={coverFileRef}
                    style={{ display: 'none' }}
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleCoverFileUpload(f, setFormCoverUrl, setActionError);
                    }}
                  />
                  <input
                    type="url"
                    value={formCoverUrl}
                    onChange={(e) => setFormCoverUrl(e.target.value)}
                    placeholder="أو الصق رابط صورة الغلاف مباشرة..."
                    className="form-input"
                    dir="ltr"
                    style={{ flex: 1 }}
                  />
                </div>
                {formCoverUrl && (
                  <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <img src={formCoverUrl} alt="Cover preview" style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 4 }} />
                    <span style={{ fontSize: '0.8rem', color: '#10b981' }}>تم تحديد الغلاف</span>
                    <button
                      type="button"
                      onClick={() => setFormCoverUrl('')}
                      style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '0.75rem', cursor: 'pointer' }}
                    >
                      إزالة
                    </button>
                  </div>
                )}
              </div>

              {/* خيار مجاني أو مدفوع */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <span>نوع إتاحة المحتوى للتلاميذ*</span>
                  <span style={{ fontSize: '0.78rem', color: formIsPaid ? 'var(--color-gold-400)' : '#34d399', fontWeight: 800 }}>
                    ({formIsPaid ? 'محتوى مدفوع' : 'محتوى مجاني متاح للجميع'})
                  </span>
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: formIsPaid ? '0.75rem' : 0 }}>
                  <button
                    type="button"
                    onClick={() => setFormIsPaid(false)}
                    style={{
                      padding: '0.7rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: !formIsPaid ? '2px solid #10b981' : '1px solid var(--border-subtle)',
                      background: !formIsPaid ? 'rgba(16, 185, 129, 0.15)' : 'rgba(0, 0, 0, 0.25)',
                      color: !formIsPaid ? '#34d399' : 'var(--text-secondary)',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.45rem',
                    }}
                  >
                    <span>مجاني (مشاهدة عادية للجميع)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormIsPaid(true)}
                    style={{
                      padding: '0.7rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: formIsPaid ? '2px solid var(--border-gold)' : '1px solid var(--border-subtle)',
                      background: formIsPaid ? 'rgba(245, 158, 11, 0.15)' : 'rgba(0, 0, 0, 0.25)',
                      color: formIsPaid ? 'var(--color-gold-400)' : 'var(--text-secondary)',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.45rem',
                    }}
                  >
                    <span>مدفوع (يتطلب اشتراك)</span>
                  </button>
                </div>

                {formIsPaid && (
                  <div style={{ marginTop: '0.65rem', background: 'rgba(245, 158, 11, 0.08)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: 'var(--radius-md)', padding: '0.85rem' }}>
                    <label className="form-label" style={{ fontSize: '0.825rem', color: 'var(--color-gold-400)', fontWeight: 700, marginBottom: '0.35rem' }}>
                      سعر المحتوى (بالدينار الجزائري دج)*
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="number"
                        min="100"
                        step="100"
                        required={formIsPaid}
                        value={formPrice}
                        onChange={(e) => setFormPrice(e.target.value)}
                        placeholder="مثال: 2000"
                        className="form-input"
                        style={{ flex: 1, fontWeight: 800, fontSize: '1rem', color: 'var(--color-gold-400)' }}
                      />
                      <span style={{ fontWeight: 800, color: 'var(--color-gold-400)', fontSize: '0.95rem' }}>دج</span>
                    </div>
                  </div>
                )}
              </div>

              {/* شريط التقدم المباشر أثناء الرفع */}
              {isSubmittingForm && (
                <div
                  style={{
                    marginTop: '1.25rem',
                    padding: '1rem 1.15rem',
                    borderRadius: 'var(--radius-lg)',
                    background: 'rgba(245, 158, 11, 0.08)',
                    border: '1px solid var(--border-gold)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fff' }}>
                      {uploadStatusText || 'جاري رفع المحتوى...'}
                    </span>
                    <span style={{ fontSize: '0.9rem', fontWeight: 900, color: 'var(--color-gold-400)', direction: 'ltr' }}>
                      {uploadProgress}%
                    </span>
                  </div>
                  <div
                    style={{
                      width: '100%',
                      height: 10,
                      borderRadius: 'var(--radius-full)',
                      background: 'rgba(255, 255, 255, 0.1)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${uploadProgress}%`,
                        height: '100%',
                        borderRadius: 'var(--radius-full)',
                        background: 'linear-gradient(90deg, #f59e0b, #fbbf24)',
                        transition: 'width 0.2s ease',
                      }}
                    />
                  </div>
                </div>
              )}

              {/* أزرار الإلغاء والنشر */}
              <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
                <Button
                  type="button"
                  variant="glass"
                  size="md"
                  disabled={isSubmittingForm}
                  onClick={() => setActiveTab('videos')}
                >
                  إلغاء
                </Button>
                <Button
                  type="submit"
                  variant="gold"
                  size="lg"
                  leftIcon={formContentType === 'video' ? <Video size={18} /> : <FileText size={18} />}
                  disabled={isSubmittingForm || !selectedFormFile}
                >
                  {isSubmittingForm ? `جاري النشر... (${uploadProgress}%)` : 'نشر'}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Modals */}
        {previewVideoMaterial && (
          <VideoPlayerModal
            isOpen={true}
            onClose={() => setPreviewVideoMaterial(null)}
            material={previewVideoMaterial}
          />
        )}

        {previewPdfMaterial && (
          <PdfViewerModal
            isOpen={true}
            onClose={() => setPreviewPdfMaterial(null)}
            material={previewPdfMaterial}
          />
        )}

        {editingMaterial && (
          <EditMaterialModal
            isOpen={true}
            onClose={() => setEditingMaterial(null)}
            material={editingMaterial}
            onSave={handleSaveEdit}
          />
        )}
      </div>
    </div>
  );
};

export default TeacherDashboardPage;

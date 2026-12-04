import type { AuthUser, StudentProfile, UserRole } from '../types/auth';
import type { BranchSubjectMapping } from '../types/curriculum';
import type { TeacherMaterial } from '../types/material';
import { hashSha256 } from './cryptoFallback';

const DB_NAME = 'ibn_badis_secure_db';
const DB_VERSION = 11;

interface StoredUser {
  id: string;
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredSession {
  token: string;
  userId: string;
  expiresAt: number;
}

// Normalizer to map any branch variant to the canonical branch name
export const normalizeBranchName = (rawBranch: string): string => {
  const b = (rawBranch || '').trim().toLowerCase();

  // 1AS: Common core branches
  if (b.includes('جذع مشترك علوم') || b.includes('مشترك علوم') || b.includes('علوم وتكنولوجيا')) {
    return 'جذع مشترك علوم وتكنولوجيا';
  }
  if (b.includes('جذع مشترك آداب') || b.includes('مشترك اداب') || b.includes('مشترك ادب')) {
    return 'جذع مشترك آداب';
  }

  // 2AS branches
  if (b.includes('2as') || b.includes('ثانية')) {
    if (b.includes('تقني') || b.includes('technique')) return 'شعبة تقني رياضي (2AS)';
    if (b.includes('تسيير') || b.includes('اقتصاد')) return 'شعبة تسيير واقتصاد (2AS)';
    if (b.includes('رياضيات') || b.includes('math')) return 'شعبة رياضيات (2AS)';
    if (b.includes('آداب') || b.includes('اداب')) return 'شعبة آداب وفلسفة (2AS)';
    if (b.includes('لغات') || b.includes('langue')) return 'شعبة لغات أجنبية (2AS)';
    return 'شعبة علوم تجريبية (2AS)';
  }

  // BEM
  if (b.includes('bem') || b.includes('متوسط') || b.includes('moyen')) {
    return 'التعليم المتوسط — شهادة BEM';
  }

  // 3AS / BAC
  if (b.includes('تقني') || b.includes('technique') || b.includes('tech')) {
    return 'شعبة تقني رياضي (BAC)';
  }
  if (b.includes('تسيير') || b.includes('اقتصاد') || b.includes('gestion') || b.includes('eco')) {
    return 'شعبة تسيير واقتصاد (BAC)';
  }
  if (b.includes('طبيعية') || b.includes('تجريبية') || (b.includes('علوم') && !b.includes('إسلامية'))) {
    return 'شعبة علوم تجريبية (BAC)';
  }
  if (b.includes('رياضيات') || b.includes('math')) {
    return 'شعبة رياضيات (BAC)';
  }
  if (b.includes('آداب') || b.includes('اداب') || b.includes('philo') || b.includes('lettres')) {
    return 'شعبة آداب وفلسفة (BAC)';
  }
  if (b.includes('لغات') || b.includes('langue') || b.includes('languages')) {
    return 'شعبة لغات أجنبية (BAC)';
  }
  return rawBranch.trim();
};

// Normalizer to map subject name variants to canonical Arabic subject names
export const normalizeSubjectName = (rawSubject: string): string => {
  const s = (rawSubject || '').trim().toLowerCase();
  if (s.includes('فيزيا') || s.includes('phys')) return 'الفيزياء';
  if (s.includes('رياضيات') || s.includes('math')) return 'الرياضيات';
  if (s.includes('طبيع') || s.includes('حياة') || (s.includes('علوم') && !s.includes('إسلام') && !s.includes('فيزيا') && !s.includes('اقتصاد'))) return 'العلوم الطبيعية';
  if (s.includes('عرب') || s.includes('arab')) return 'العربية';
  if (s.includes('فرنس') || s.includes('franç') || s.includes('franc')) return 'الفرنسية';
  if (s.includes('إنجليز') || s.includes('انجليز') || s.includes('anglais') || s.includes('english')) return 'الإنجليزية';
  if (s.includes('فلسف') || s.includes('philo')) return 'الفلسفة';
  if (s.includes('إسلام') || s.includes('اسلام') || s.includes('شريع') || s.includes('islam')) return 'العلوم الإسلامية';
  if (s.includes('محاسب') || s.includes('تسيير') || s.includes('comptab')) return 'التسيير المحاسبي والمالي';
  if (s.includes('اقتصاد') || s.includes('مناجمنت') || s.includes('eco')) return 'الاقتصاد';
  if (s.includes('قانون') || s.includes('droit')) return 'القانون';
  if (s.includes('ميكانيك') || s.includes('mecan')) return 'الهندسة الميكانيكية';
  if (s.includes('كهرب') || s.includes('electr')) return 'الهندسة الكهربائية';
  if (s.includes('مدني') || s.includes('civil')) return 'الهندسة المدنية';
  if (s.includes('طرائق') || s.includes('proced')) return 'هندسة الطرائق';
  if (s.includes('ألمان') || s.includes('المان') || s.includes('allem')) return 'اللغة الألمانية';
  if (s.includes('إسبان') || s.includes('اسبان') || s.includes('espag')) return 'اللغة الإسبانية';
  if (s.includes('إيطال') || s.includes('ايطال') || s.includes('ital')) return 'اللغة الإيطالية';
  return rawSubject.trim();
};

// Initial Verified Curriculum Data provided for Ibn Badis platform — Strictly Verified Distribution (No Coefficients)
export const initialCurriculumSeed: BranchSubjectMapping[] = [
  // =========================================================================
  // 1. شعبة علوم تجريبية:
  // - علوم طبيعية: عبدلي بشير
  // - فيزياء: علّاف حاتم
  // - رياضيات: سلمان جمال
  // - عربية: صيد سمير
  // - فرنسية: داودي مريم
  // - إنجليزية: دغيم
  // - فلسفة: ولد لعروسي نذير
  // =========================================================================
  {
    id: 'curr-sci-nat',
    branchNameAr: 'شعبة علوم تجريبية (BAC)',
    subjectNameAr: 'العلوم الطبيعية',
    subjectNameFr: 'Sciences Naturelles',
    subjectNameEn: 'Natural Sciences',
    teacherNameAr: 'عبدلي بشير',
    teacherNameFr: 'Abdelli Bachir',
    iconName: 'Microscope',
  },
  {
    id: 'curr-sci-phys',
    branchNameAr: 'شعبة علوم تجريبية (BAC)',
    subjectNameAr: 'الفيزياء',
    subjectNameFr: 'Sciences Physiques',
    subjectNameEn: 'Physical Sciences',
    teacherNameAr: 'علّاف حاتم',
    teacherNameFr: 'Allaf Hatem',
    iconName: 'Atom',
  },
  {
    id: 'curr-sci-math',
    branchNameAr: 'شعبة علوم تجريبية (BAC)',
    subjectNameAr: 'الرياضيات',
    subjectNameFr: 'Mathématiques',
    subjectNameEn: 'Mathematics',
    teacherNameAr: 'سلمان جمال',
    teacherNameFr: 'Salman Djamel',
    iconName: 'Binary',
  },
  {
    id: 'curr-sci-ar',
    branchNameAr: 'شعبة علوم تجريبية (BAC)',
    subjectNameAr: 'العربية',
    subjectNameFr: 'Langue Arabe',
    subjectNameEn: 'Arabic Language',
    teacherNameAr: 'صيد سمير',
    teacherNameFr: 'Said Samir',
    iconName: 'ScrollText',
  },
  {
    id: 'curr-sci-fr',
    branchNameAr: 'شعبة علوم تجريبية (BAC)',
    subjectNameAr: 'الفرنسية',
    subjectNameFr: 'Langue Française',
    subjectNameEn: 'French Language',
    teacherNameAr: 'داودي مريم',
    teacherNameFr: 'Daoudi Meryem',
    iconName: 'Languages',
  },
  {
    id: 'curr-sci-en',
    branchNameAr: 'شعبة علوم تجريبية (BAC)',
    subjectNameAr: 'الإنجليزية',
    subjectNameFr: 'Langue Anglaise',
    subjectNameEn: 'English Language',
    teacherNameAr: 'دغيم',
    teacherNameFr: 'Deghim',
    iconName: 'Globe',
  },
  {
    id: 'curr-sci-philo',
    branchNameAr: 'شعبة علوم تجريبية (BAC)',
    subjectNameAr: 'الفلسفة',
    subjectNameFr: 'Philosophie',
    subjectNameEn: 'Philosophy',
    teacherNameAr: 'ولد لعروسي نذير',
    teacherNameFr: 'Ould El Arassi Nadhir',
    iconName: 'BookOpen',
  },

  // =========================================================================
  // 2. شعبة رياضيات:
  // - علوم طبيعية: عبدلي بشير
  // - فيزياء: علّاف حاتم
  // - رياضيات: سلمان جمال
  // - عربية: صيد سمير
  // - فرنسية: داودي مريم
  // - إنجليزية: دغيم
  // - فلسفة: ولد لعروسي نذير
  // =========================================================================
  {
    id: 'curr-m-nat',
    branchNameAr: 'شعبة رياضيات (BAC)',
    subjectNameAr: 'العلوم الطبيعية',
    subjectNameFr: 'Sciences Naturelles',
    subjectNameEn: 'Natural Sciences',
    teacherNameAr: 'عبدلي بشير',
    teacherNameFr: 'Abdelli Bachir',
    iconName: 'Microscope',
  },
  {
    id: 'curr-m-phys',
    branchNameAr: 'شعبة رياضيات (BAC)',
    subjectNameAr: 'الفيزياء',
    subjectNameFr: 'Sciences Physiques',
    subjectNameEn: 'Physical Sciences',
    teacherNameAr: 'علّاف حاتم',
    teacherNameFr: 'Allaf Hatem',
    iconName: 'Atom',
  },
  {
    id: 'curr-m-math',
    branchNameAr: 'شعبة رياضيات (BAC)',
    subjectNameAr: 'الرياضيات',
    subjectNameFr: 'Mathématiques',
    subjectNameEn: 'Mathematics',
    teacherNameAr: 'سلمان جمال',
    teacherNameFr: 'Salman Djamel',
    iconName: 'Binary',
  },
  {
    id: 'curr-m-ar',
    branchNameAr: 'شعبة رياضيات (BAC)',
    subjectNameAr: 'العربية',
    subjectNameFr: 'Langue Arabe',
    subjectNameEn: 'Arabic Language',
    teacherNameAr: 'صيد سمير',
    teacherNameFr: 'Said Samir',
    iconName: 'ScrollText',
  },
  {
    id: 'curr-m-fr',
    branchNameAr: 'شعبة رياضيات (BAC)',
    subjectNameAr: 'الفرنسية',
    subjectNameFr: 'Langue Française',
    subjectNameEn: 'French Language',
    teacherNameAr: 'داودي مريم',
    teacherNameFr: 'Daoudi Meryem',
    iconName: 'Languages',
  },
  {
    id: 'curr-m-en',
    branchNameAr: 'شعبة رياضيات (BAC)',
    subjectNameAr: 'الإنجليزية',
    subjectNameFr: 'Langue Anglaise',
    subjectNameEn: 'English Language',
    teacherNameAr: 'دغيم',
    teacherNameFr: 'Deghim',
    iconName: 'Globe',
  },
  {
    id: 'curr-m-philo',
    branchNameAr: 'شعبة رياضيات (BAC)',
    subjectNameAr: 'الفلسفة',
    subjectNameFr: 'Philosophie',
    subjectNameEn: 'Philosophy',
    teacherNameAr: 'ولد لعروسي نذير',
    teacherNameFr: 'Ould El Arassi Nadhir',
    iconName: 'BookOpen',
  },

  // =========================================================================
  // 3. شعبة تقني رياضي:
  // - فيزياء: علّاف حاتم
  // - رياضيات: سلمان جمال
  // - فرنسية: داودي مريم
  // - إنجليزية: دغيم
  // - فلسفة: ولد لعروسي نذير
  // - عربية: صيد سمير
  // =========================================================================
  {
    id: 'curr-tm-phys',
    branchNameAr: 'شعبة تقني رياضي (BAC)',
    subjectNameAr: 'الفيزياء',
    subjectNameFr: 'Sciences Physiques',
    subjectNameEn: 'Physical Sciences',
    teacherNameAr: 'علّاف حاتم',
    teacherNameFr: 'Allaf Hatem',
    iconName: 'Atom',
  },
  {
    id: 'curr-tm-math',
    branchNameAr: 'شعبة تقني رياضي (BAC)',
    subjectNameAr: 'الرياضيات',
    subjectNameFr: 'Mathématiques',
    subjectNameEn: 'Mathematics',
    teacherNameAr: 'سلمان جمال',
    teacherNameFr: 'Salman Djamel',
    iconName: 'Binary',
  },
  {
    id: 'curr-tm-fr',
    branchNameAr: 'شعبة تقني رياضي (BAC)',
    subjectNameAr: 'الفرنسية',
    subjectNameFr: 'Langue Française',
    subjectNameEn: 'French Language',
    teacherNameAr: 'داودي مريم',
    teacherNameFr: 'Daoudi Meryem',
    iconName: 'Languages',
  },
  {
    id: 'curr-tm-en',
    branchNameAr: 'شعبة تقني رياضي (BAC)',
    subjectNameAr: 'الإنجليزية',
    subjectNameFr: 'Langue Anglaise',
    subjectNameEn: 'English Language',
    teacherNameAr: 'دغيم',
    teacherNameFr: 'Deghim',
    iconName: 'Globe',
  },
  {
    id: 'curr-tm-philo',
    branchNameAr: 'شعبة تقني رياضي (BAC)',
    subjectNameAr: 'الفلسفة',
    subjectNameFr: 'Philosophie',
    subjectNameEn: 'Philosophy',
    teacherNameAr: 'ولد لعروسي نذير',
    teacherNameFr: 'Ould El Arassi Nadhir',
    iconName: 'BookOpen',
  },
  {
    id: 'curr-tm-ar',
    branchNameAr: 'شعبة تقني رياضي (BAC)',
    subjectNameAr: 'العربية',
    subjectNameFr: 'Langue Arabe',
    subjectNameEn: 'Arabic Language',
    teacherNameAr: 'صيد سمير',
    teacherNameFr: 'Said Samir',
    iconName: 'ScrollText',
  },

  // =========================================================================
  // 4. شعبة تسيير واقتصاد:
  // - تسيير محاسبي ومالي: صالح يعقوب
  // - اقتصاد: صالح يعقوب
  // - قانون: صالح يعقوب
  // - رياضيات: جربوعة سليمة
  // - عربية: صيد سمير
  // - فرنسية: داودي مريم
  // - إنجليزية: دغيم
  // - فلسفة: ولد لعروسي نذير
  // =========================================================================
  {
    id: 'curr-ges-acct',
    branchNameAr: 'شعبة تسيير واقتصاد (BAC)',
    subjectNameAr: 'التسيير المحاسبي والمالي',
    subjectNameFr: 'Gestion Comptable et Financière',
    subjectNameEn: 'Accounting & Financial Management',
    teacherNameAr: 'صالح يعقوب',
    teacherNameFr: 'Saleh Yacoub',
    iconName: 'Calculator',
  },
  {
    id: 'curr-ges-eco',
    branchNameAr: 'شعبة تسيير واقتصاد (BAC)',
    subjectNameAr: 'الاقتصاد',
    subjectNameFr: 'Économie',
    subjectNameEn: 'Economics',
    teacherNameAr: 'صالح يعقوب',
    teacherNameFr: 'Saleh Yacoub',
    iconName: 'TrendingUp',
  },
  {
    id: 'curr-ges-law',
    branchNameAr: 'شعبة تسيير واقتصاد (BAC)',
    subjectNameAr: 'القانون',
    subjectNameFr: 'Droit',
    subjectNameEn: 'Law',
    teacherNameAr: 'صالح يعقوب',
    teacherNameFr: 'Saleh Yacoub',
    iconName: 'Scale',
  },
  {
    id: 'curr-ges-math',
    branchNameAr: 'شعبة تسيير واقتصاد (BAC)',
    subjectNameAr: 'الرياضيات',
    subjectNameFr: 'Mathématiques',
    subjectNameEn: 'Mathematics',
    teacherNameAr: 'جربوعة سليمة',
    teacherNameFr: 'Djarboua Salima',
    iconName: 'Binary',
  },
  {
    id: 'curr-ges-ar',
    branchNameAr: 'شعبة تسيير واقتصاد (BAC)',
    subjectNameAr: 'العربية',
    subjectNameFr: 'Langue Arabe',
    subjectNameEn: 'Arabic Language',
    teacherNameAr: 'صيد سمير',
    teacherNameFr: 'Said Samir',
    iconName: 'ScrollText',
  },
  {
    id: 'curr-ges-fr',
    branchNameAr: 'شعبة تسيير واقتصاد (BAC)',
    subjectNameAr: 'الفرنسية',
    subjectNameFr: 'Langue Française',
    subjectNameEn: 'French Language',
    teacherNameAr: 'داودي مريم',
    teacherNameFr: 'Daoudi Meryem',
    iconName: 'Languages',
  },
  {
    id: 'curr-ges-en',
    branchNameAr: 'شعبة تسيير واقتصاد (BAC)',
    subjectNameAr: 'الإنجليزية',
    subjectNameFr: 'Langue Anglaise',
    subjectNameEn: 'English Language',
    teacherNameAr: 'دغيم',
    teacherNameFr: 'Deghim',
    iconName: 'Globe',
  },
  {
    id: 'curr-ges-philo',
    branchNameAr: 'شعبة تسيير واقتصاد (BAC)',
    subjectNameAr: 'الفلسفة',
    subjectNameFr: 'Philosophie',
    subjectNameEn: 'Philosophy',
    teacherNameAr: 'ولد لعروسي نذير',
    teacherNameFr: 'Ould El Arassi Nadhir',
    iconName: 'BookOpen',
  },

  // =========================================================================
  // 5. شعبة آداب وفلسفة:
  // - فلسفة: ولد لعروسي نذير
  // - عربية: صيد سمير
  // - رياضيات: سلمان جمال
  // - فرنسية: داودي مريم
  // - إنجليزية: دغيم
  // =========================================================================
  {
    id: 'curr-lit-philo',
    branchNameAr: 'شعبة آداب وفلسفة (BAC)',
    subjectNameAr: 'الفلسفة',
    subjectNameFr: 'Philosophie',
    subjectNameEn: 'Philosophy',
    teacherNameAr: 'ولد لعروسي نذير',
    teacherNameFr: 'Ould El Arassi Nadhir',
    iconName: 'BookOpen',
  },
  {
    id: 'curr-lit-ar',
    branchNameAr: 'شعبة آداب وفلسفة (BAC)',
    subjectNameAr: 'العربية',
    subjectNameFr: 'Langue Arabe',
    subjectNameEn: 'Arabic Language',
    teacherNameAr: 'صيد سمير',
    teacherNameFr: 'Said Samir',
    iconName: 'ScrollText',
  },
  {
    id: 'curr-lit-math',
    branchNameAr: 'شعبة آداب وفلسفة (BAC)',
    subjectNameAr: 'الرياضيات',
    subjectNameFr: 'Mathématiques',
    subjectNameEn: 'Mathematics',
    teacherNameAr: 'سلمان جمال',
    teacherNameFr: 'Salman Djamel',
    iconName: 'Binary',
  },
  {
    id: 'curr-lit-fr',
    branchNameAr: 'شعبة آداب وفلسفة (BAC)',
    subjectNameAr: 'الفرنسية',
    subjectNameFr: 'Langue Française',
    subjectNameEn: 'French Language',
    teacherNameAr: 'داودي مريم',
    teacherNameFr: 'Daoudi Meryem',
    iconName: 'Languages',
  },
  {
    id: 'curr-lit-en',
    branchNameAr: 'شعبة آداب وفلسفة (BAC)',
    subjectNameAr: 'الإنجليزية',
    subjectNameFr: 'Langue Anglaise',
    subjectNameEn: 'English Language',
    teacherNameAr: 'دغيم',
    teacherNameFr: 'Deghim',
    iconName: 'Globe',
  },

  // =========================================================================
  // 6. شعبة لغات أجنبية:
  // - فرنسية: داودي مريم
  // - إنجليزية: دغيم
  // - عربية: صيد سمير
  // - فلسفة: ولد لعروسي نذير
  // =========================================================================
  {
    id: 'curr-lang-fr',
    branchNameAr: 'شعبة لغات أجنبية (BAC)',
    subjectNameAr: 'الفرنسية',
    subjectNameFr: 'Langue Française',
    subjectNameEn: 'French Language',
    teacherNameAr: 'داودي مريم',
    teacherNameFr: 'Daoudi Meryem',
    iconName: 'Languages',
  },
  {
    id: 'curr-lang-en',
    branchNameAr: 'شعبة لغات أجنبية (BAC)',
    subjectNameAr: 'الإنجليزية',
    subjectNameFr: 'Langue Anglaise',
    subjectNameEn: 'English Language',
    teacherNameAr: 'دغيم',
    teacherNameFr: 'Deghim',
    iconName: 'Globe',
  },
  {
    id: 'curr-lang-ar',
    branchNameAr: 'شعبة لغات أجنبية (BAC)',
    subjectNameAr: 'العربية',
    subjectNameFr: 'Langue Arabe',
    subjectNameEn: 'Arabic Language',
    teacherNameAr: 'صيد سمير',
    teacherNameFr: 'Said Samir',
    iconName: 'ScrollText',
  },
  {
    id: 'curr-lang-philo',
    branchNameAr: 'شعبة لغات أجنبية (BAC)',
    subjectNameAr: 'الفلسفة',
    subjectNameFr: 'Philosophie',
    subjectNameEn: 'Philosophy',
    teacherNameAr: 'ولد لعروسي نذير',
    teacherNameFr: 'Ould El Arassi Nadhir',
    iconName: 'BookOpen',
  },
];

// Helper: Open IndexedDB database with schema migration and deadlock prevention
let activeDb: IDBDatabase | null = null;
let isOpeningDb = false;
const dbWaiters: Array<(db: IDBDatabase) => void> = [];

const openDatabase = (): Promise<IDBDatabase> => {
  if (activeDb) {
    try {
      activeDb.transaction('curriculum', 'readonly');
      return Promise.resolve(activeDb);
    } catch {
      try { activeDb.close(); } catch { }
      activeDb = null;
    }
  }

  return new Promise((resolve, reject) => {
    if (isOpeningDb) {
      dbWaiters.push(resolve);
      return;
    }

    isOpeningDb = true;

    // Safety timeout to avoid hanging UI on IndexedDB lock
    const timeout = setTimeout(() => {
      isOpeningDb = false;
      if (activeDb) {
        resolve(activeDb);
      } else {
        reject(new Error('INDEXEDDB_TIMEOUT'));
      }
    }, 3500);

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onblocked = () => {
      console.warn('IndexedDB upgrade blocked by open connection, closing previous instance');
      if (activeDb) {
        try { activeDb.close(); } catch { }
        activeDb = null;
      }
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      db.onversionchange = () => {
        try { db.close(); } catch { }
        activeDb = null;
      };

      if (!db.objectStoreNames.contains('users')) {
        const userStore = db.createObjectStore('users', { keyPath: 'id' });
        userStore.createIndex('email', 'email', { unique: true });
      }

      if (!db.objectStoreNames.contains('profiles')) {
        db.createObjectStore('profiles', { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains('sessions')) {
        db.createObjectStore('sessions', { keyPath: 'token' });
      }

      // Phase 3: Dynamic Curriculum Store
      if (db.objectStoreNames.contains('curriculum')) {
        db.deleteObjectStore('curriculum');
      }
      const currStore = db.createObjectStore('curriculum', { keyPath: 'id' });
      currStore.createIndex('branchNameAr', 'branchNameAr', { unique: false });

      // Seed initial curriculum data
      currStore.transaction.oncomplete = () => {
        const tx = db.transaction('curriculum', 'readwrite');
        const store = tx.objectStore('curriculum');
        for (const item of initialCurriculumSeed) {
          store.add(item);
        }
      };

      // Teacher Materials Stores (Metadata & Permanent Blob Storage)
      if (!db.objectStoreNames.contains('teacher_materials')) {
        const matStore = db.createObjectStore('teacher_materials', { keyPath: 'id' });
        matStore.createIndex('teacherId', 'teacherId', { unique: false });
        matStore.createIndex('branch', 'branch', { unique: false });
        matStore.createIndex('subjectName', 'subjectName', { unique: false });
        matStore.createIndex('type', 'type', { unique: false });
      }

      if (!db.objectStoreNames.contains('material_blobs')) {
        db.createObjectStore('material_blobs', { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      clearTimeout(timeout);
      isOpeningDb = false;
      const db = request.result;

      db.onversionchange = () => {
        try { db.close(); } catch { }
        activeDb = null;
      };

      activeDb = db;
      ensureCurriculumSeeded(db);
      cleanUpSeedProfiles(db);

      resolve(db);
      while (dbWaiters.length > 0) {
        const waiter = dbWaiters.shift();
        if (waiter) waiter(db);
      }
    };

    request.onerror = () => {
      clearTimeout(timeout);
      isOpeningDb = false;
      reject(request.error);
    };
  });
};

const ensureCurriculumSeeded = (db: IDBDatabase) => {
  try {
    if (!db.objectStoreNames.contains('curriculum')) return;
    const tx = db.transaction('curriculum', 'readwrite');
    const store = tx.objectStore('curriculum');
    // Clear and re-populate with exact verified seed per stream
    store.clear();
    for (const item of initialCurriculumSeed) {
      store.put(item);
    }
  } catch {
    // Non-blocking
  }
};

export const initialRegisteredStudentsSeed: StudentProfile[] = [];

const cleanUpSeedProfiles = (db: IDBDatabase) => {
  try {
    const storesToClear = ['profiles', 'users'];
    for (const storeName of storesToClear) {
      if (db.objectStoreNames.contains(storeName)) {
        try {
          const tx = db.transaction(storeName, 'readwrite');
          tx.objectStore(storeName).clear();
        } catch { }
      }
    }

    // Remove only legacy seed- mock materials while preserving offline cached teacher materials and blobs
    if (db.objectStoreNames.contains('teacher_materials') && db.objectStoreNames.contains('material_blobs')) {
      try {
        const tx = db.transaction(['teacher_materials', 'material_blobs'], 'readwrite');
        const matStore = tx.objectStore('teacher_materials');
        const blobStore = tx.objectStore('material_blobs');
        const req = matStore.getAllKeys();
        req.onsuccess = () => {
          for (const key of req.result || []) {
            if (typeof key === 'string' && key.startsWith('seed-')) {
              matStore.delete(key);
              blobStore.delete(key);
            }
          }
        };
      } catch { }
    }
  } catch {
    // Non-blocking
  }
};

// Cryptographic SHA-256 with Salt (supports native WebCrypto and pure JS fallback)
const hashPassword = async (password: string, salt: string): Promise<string> => {
  return hashSha256(salt + password + 'ibn_badis_app_salt_2026');
};

const generateSalt = (): string => {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
};

const generateUUID = (): string => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

const SESSION_KEY = 'ibn_badis_active_session_token';
const USERS_MIRROR_KEY = 'ibn_badis_users_mirror';
const PROFILES_MIRROR_KEY = 'ibn_badis_profiles_mirror';

const getMirrorUsers = (): StoredUser[] => {
  try {
    return JSON.parse(localStorage.getItem(USERS_MIRROR_KEY) || '[]');
  } catch {
    return [];
  }
};

const saveMirrorUser = (user: StoredUser) => {
  try {
    const list = getMirrorUsers().filter((u) => u.email !== user.email && u.id !== user.id);
    list.push(user);
    localStorage.setItem(USERS_MIRROR_KEY, JSON.stringify(list));
  } catch { }
};

const getMirrorProfiles = (): StudentProfile[] => {
  try {
    return JSON.parse(localStorage.getItem(PROFILES_MIRROR_KEY) || '[]');
  } catch {
    return [];
  }
};

const saveMirrorProfile = (profile: StudentProfile) => {
  try {
    const list = getMirrorProfiles().filter((p) => p.email !== profile.email && p.id !== profile.id);
    list.push(profile);
    localStorage.setItem(PROFILES_MIRROR_KEY, JSON.stringify(list));
  } catch { }
};

export const localDb = {
  async register(
    data: Omit<StudentProfile, 'id' | 'createdAt' | 'updatedAt'> & { password: string }
  ): Promise<{ user: AuthUser; profile: StudentProfile }> {
    const emailNorm = data.email.trim().toLowerCase();

    // 1. Check mirror storage first
    const mirrorUsers = getMirrorUsers();
    if (mirrorUsers.some((u) => u.email === emailNorm)) {
      throw new Error('EMAIL_EXISTS');
    }

    // 2. Check IndexedDB
    try {
      const db = await openDatabase();
      const existingUser = await new Promise<StoredUser | undefined>((resolve, reject) => {
        const tx = db.transaction('users', 'readonly');
        const store = tx.objectStore('users');
        const index = store.index('email');
        const req = index.get(emailNorm);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });

      if (existingUser) {
        throw new Error('EMAIL_EXISTS');
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'EMAIL_EXISTS') {
        throw err;
      }
    }

    const userId = generateUUID();
    const salt = generateSalt();
    const passwordHash = await hashPassword(data.password, salt);
    const now = new Date().toISOString();

    const storedUser: StoredUser = {
      id: userId,
      email: emailNorm,
      salt,
      passwordHash,
      createdAt: now,
    };

    const profile: StudentProfile = {
      id: userId,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      phone: data.phone.trim(),
      email: emailNorm,
      branch: data.branch.trim(),
      address: data.address?.trim() || '',
      gender: data.gender || 'boy',
      role: 'student', // Strict Privilege Escalation Defense: public registration cannot self-grant admin/teacher
      createdAt: now,
      updatedAt: now,
    };

    // Save in mirror storage immediately
    saveMirrorUser(storedUser);
    saveMirrorProfile(profile);

    // Save in IndexedDB
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(['users', 'profiles'], 'readwrite');
        tx.objectStore('users').put(storedUser);
        tx.objectStore('profiles').put(profile);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn('IndexedDB write deferred, preserved in mirror storage:', err);
    }

    // Create session
    const token = generateUUID();
    const session: StoredSession = {
      token,
      userId,
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days
    };

    try {
      const db = await openDatabase();
      const tx = db.transaction('sessions', 'readwrite');
      tx.objectStore('sessions').put(session);
    } catch { }

    sessionStorage.setItem(SESSION_KEY, token);
    localStorage.setItem(SESSION_KEY, token);
    localStorage.setItem('ibn_badis_active_profile', JSON.stringify(profile));

    return {
      user: { id: userId, email: emailNorm, role: profile.role },
      profile,
    };
  },

  async login(email: string, password: string): Promise<{ user: AuthUser; profile: StudentProfile }> {
    const emailNorm = email.trim().toLowerCase();
    const rawPass = password;
    const trimmedPass = password.trim();

    let storedUser: StoredUser | undefined;
    let profile: StudentProfile | undefined;

    // 1. Try querying IndexedDB first
    try {
      const db = await openDatabase();
      storedUser = await new Promise<StoredUser | undefined>((resolve, reject) => {
        const tx = db.transaction('users', 'readonly');
        const store = tx.objectStore('users');
        const index = store.index('email');
        const req = index.get(emailNorm);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });

      if (storedUser) {
        profile = await new Promise<StudentProfile | undefined>((resolve, reject) => {
          const tx = db.transaction('profiles', 'readonly');
          const req = tx.objectStore('profiles').get(storedUser!.id);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
    } catch (dbErr) {
      console.warn('IndexedDB query note, checking mirror storage:', dbErr);
    }

    // 2. Check mirror storage if not found in IndexedDB
    if (!storedUser) {
      const mirrorUsers = getMirrorUsers();
      storedUser = mirrorUsers.find((u) => u.email === emailNorm);
    }

    if (!storedUser) {
      throw new Error('USER_NOT_FOUND');
    }

    // Verify password: test both exact password and trimmed password
    const testHash = await hashPassword(rawPass, storedUser.salt);
    const testHashTrimmed = await hashPassword(trimmedPass, storedUser.salt);

    if (testHash !== storedUser.passwordHash && testHashTrimmed !== storedUser.passwordHash) {
      throw new Error('INVALID_PASSWORD');
    }

    // Find profile in mirror if not loaded from IndexedDB
    if (!profile) {
      const mirrorProfiles = getMirrorProfiles();
      profile = mirrorProfiles.find((p) => p.id === storedUser!.id || p.email === emailNorm);
    }

    if (!profile) {
      // Build graceful fallback profile if user record exists
      profile = {
        id: storedUser.id,
        firstName: 'تلميذ(ة)',
        lastName: 'ابن باديس',
        phone: '0600000000',
        email: emailNorm,
        branch: 'شعبة علوم تجريبية (BAC)',
        gender: 'boy',
        role: 'student',
        createdAt: storedUser.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    // Backwards compatibility defaults
    if (!profile.gender) profile.gender = 'boy';
    if (!profile.role) profile.role = 'student';
    if (!profile.address) profile.address = '';

    // Synchronize mirror
    saveMirrorUser(storedUser);
    saveMirrorProfile(profile);

    // Generate session
    const token = generateUUID();
    const session: StoredSession = {
      token,
      userId: storedUser.id,
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
    };

    try {
      const db = await openDatabase();
      const tx = db.transaction('sessions', 'readwrite');
      tx.objectStore('sessions').put(session);
    } catch { }

    sessionStorage.setItem(SESSION_KEY, token);
    localStorage.setItem(SESSION_KEY, token);
    localStorage.setItem('ibn_badis_active_profile', JSON.stringify(profile));

    return {
      user: { id: storedUser.id, email: storedUser.email, role: profile.role },
      profile,
    };
  },

  async getCurrentSession(): Promise<{ user: AuthUser; profile: StudentProfile } | null> {
    const token = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!token) return null;

    // Fast path: cached profile in localStorage
    try {
      const cached = localStorage.getItem('ibn_badis_active_profile');
      if (cached) {
        const parsed = JSON.parse(cached) as StudentProfile;
        if (parsed && parsed.id && parsed.email) {
          return {
            user: { id: parsed.id, email: parsed.email, role: parsed.role || 'student' },
            profile: parsed,
          };
        }
      }
    } catch { }

    try {
      const db = await openDatabase();

      const session = await new Promise<StoredSession | undefined>((resolve, reject) => {
        const tx = db.transaction('sessions', 'readonly');
        const req = tx.objectStore('sessions').get(token);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });

      if (!session || session.expiresAt < Date.now()) {
        sessionStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem('ibn_badis_active_profile');
        return null;
      }

      const storedUser = await new Promise<StoredUser | undefined>((resolve, reject) => {
        const tx = db.transaction('users', 'readonly');
        const req = tx.objectStore('users').get(session.userId);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });

      if (!storedUser) return null;

      const profile = await new Promise<StudentProfile | undefined>((resolve, reject) => {
        const tx = db.transaction('profiles', 'readonly');
        const req = tx.objectStore('profiles').get(storedUser.id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });

      if (!profile) return null;

      if (!profile.gender) profile.gender = 'boy';
      if (!profile.role) profile.role = 'student';
      if (!profile.address) profile.address = '';

      localStorage.setItem('ibn_badis_active_profile', JSON.stringify(profile));

      return {
        user: { id: storedUser.id, email: storedUser.email, role: profile.role },
        profile,
      };
    } catch {
      // Fallback to mirror profile
      const mirrorProfiles = getMirrorProfiles();
      if (mirrorProfiles.length > 0) {
        const p = mirrorProfiles[0];
        return {
          user: { id: p.id, email: p.email, role: p.role || 'student' },
          profile: p,
        };
      }
      return null;
    }
  },

  async logout(): Promise<void> {
    const token = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (token) {
      try {
        const db = await openDatabase();
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('sessions', 'readwrite');
          tx.objectStore('sessions').delete(token);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } catch {
        // Ignore deletion error
      }
    }
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  },

  async getProfile(userId: string): Promise<StudentProfile | null> {
    try {
      const db = await openDatabase();
      const profile = await new Promise<StudentProfile | null>((resolve) => {
        try {
          const tx = db.transaction('profiles', 'readonly');
          const req = tx.objectStore('profiles').get(userId);
          req.onsuccess = () => {
            const p = req.result as StudentProfile | undefined;
            resolve(p || null);
          };
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
      if (profile) {
        if (!profile.gender) profile.gender = 'boy';
        if (!profile.role) profile.role = 'student';
        if (!profile.address) profile.address = '';
        return profile;
      }
    } catch { }

    // Fallback to mirror storage
    const mirrorProfiles = getMirrorProfiles();
    const found = mirrorProfiles.find((p) => p.id === userId);
    if (found) {
      if (!found.gender) found.gender = 'boy';
      if (!found.role) found.role = 'student';
      if (!found.address) found.address = '';
      return found;
    }

    // Fallback to active cached profile in localStorage
    try {
      const active = localStorage.getItem('ibn_badis_active_profile');
      if (active) {
        const parsed = JSON.parse(active) as StudentProfile;
        if (parsed.id === userId) {
          if (!parsed.gender) parsed.gender = 'boy';
          if (!parsed.role) parsed.role = 'student';
          if (!parsed.address) parsed.address = '';
          return parsed;
        }
      }
    } catch { }

    return null;
  },

  async updateProfile(userId: string, data: Partial<StudentProfile>): Promise<StudentProfile> {
    const existing = await this.getProfile(userId);
    const now = new Date().toISOString();

    const updated: StudentProfile = existing
      ? {
        ...existing,
        ...data,
        role: existing.role || 'student', // Strict role preservation
        id: userId,
        updatedAt: now,
      }
      : {
        firstName: data.firstName || 'مستخدم',
        lastName: data.lastName || 'ابن باديس',
        phone: data.phone || '0600000000',
        email: data.email || 'user@ibnbadis.edu.dz',
        branch: data.branch || 'شعبة علوم تجريبية (BAC)',
        gender: data.gender || 'boy',
        address: data.address || '',
        createdAt: now,
        updatedAt: now,
        ...data,
        role: 'student', // Strict Privilege Escalation Defense: public registration cannot self-grant admin/teacher
        id: userId,
      };

    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('profiles', 'readwrite');
        tx.objectStore('profiles').put(updated);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn('IndexedDB write deferred, saved to mirror:', err);
    }

    // Always update mirror & active profile
    saveMirrorProfile(updated);
    try {
      const currentActive = localStorage.getItem('ibn_badis_active_profile');
      if (currentActive) {
        const parsed = JSON.parse(currentActive);
        if (parsed.id === userId) {
          localStorage.setItem('ibn_badis_active_profile', JSON.stringify(updated));
        }
      }
    } catch { }

    return updated;
  },

  // Admin Operation: Get all registered students
  async getAllStudents(): Promise<StudentProfile[]> {
    let dbList: StudentProfile[] = [];
    try {
      const db = await openDatabase();
      dbList = await new Promise<StudentProfile[]>((resolve) => {
        try {
          const tx = db.transaction('profiles', 'readonly');
          const store = tx.objectStore('profiles');
          const req = store.getAll();
          req.onsuccess = () => resolve((req.result as StudentProfile[]) || []);
          req.onerror = () => resolve([]);
        } catch {
          resolve([]);
        }
      });
    } catch {
      dbList = [];
    }

    const mirrorProfiles = getMirrorProfiles();
    const combinedMap = new Map<string, StudentProfile>();

    // Merge mirror profiles
    for (const p of mirrorProfiles) {
      if (p && p.id) combinedMap.set(p.id, p);
    }
    // Merge IndexedDB profiles
    for (const p of dbList) {
      if (p && p.id) combinedMap.set(p.id, p);
    }

    const rawList = Array.from(combinedMap.values());

    // Strictly filter out any mock/seed students
    const realStudents = rawList.filter(
      (p) =>
        p.id &&
        !p.id.startsWith('stud-seed-') &&
        !p.email?.includes('amraoui') &&
        !p.email?.includes('belhadj') &&
        !p.email?.includes('khodri') &&
        !p.email?.includes('rahmani') &&
        !p.email?.includes('benziane')
    );

    const normalized = realStudents.map((p) => ({
      ...p,
      gender: p.gender || 'boy',
      role: p.role || 'student',
      address: p.address || '',
    }));

    // Sort by registration date: newest registrations first
    normalized.sort((a, b) => {
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return timeB - timeA;
    });

    return normalized;
  },

  // Admin Operation: Clear all mock students permanently
  async clearAllMockStudents(): Promise<void> {
    const db = await openDatabase();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['profiles', 'users'], 'readwrite');
      const profileStore = tx.objectStore('profiles');
      const userStore = tx.objectStore('users');
      const req = profileStore.getAll();
      req.onsuccess = () => {
        const list = (req.result || []) as StudentProfile[];
        for (const item of list) {
          if (
            item.id &&
            (item.id.startsWith('stud-seed-') ||
              item.email?.includes('amraoui') ||
              item.email?.includes('belhadj') ||
              item.email?.includes('khodri') ||
              item.email?.includes('rahmani') ||
              item.email?.includes('benziane'))
          ) {
            profileStore.delete(item.id);
            userStore.delete(item.id);
          }
        }
        resolve();
      };
      req.onerror = () => reject(req.error);
    });
  },

  // Admin Operation: Clear all registered and mock students permanently
  async clearAllStudents(): Promise<void> {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(['profiles', 'users'], 'readwrite');
        tx.objectStore('profiles').clear();
        tx.objectStore('users').clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch { }

    try {
      localStorage.setItem(PROFILES_MIRROR_KEY, JSON.stringify([]));
      localStorage.setItem(USERS_MIRROR_KEY, JSON.stringify([]));
      localStorage.removeItem('ibn_badis_active_profile');
      localStorage.removeItem('ibn_badis_course_enrollments');
      localStorage.removeItem('ibn_badis_active_student_contact');
    } catch { }

    try {
      fetch('/api/students/all', { method: 'DELETE' }).catch(() => { });
      fetch('/api/enrollments/all', { method: 'DELETE' }).catch(() => { });
    } catch { }
  },

  // Admin Operation: Delete a registered student record
  async deleteStudent(userId: string): Promise<void> {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(['profiles', 'users'], 'readwrite');
        tx.objectStore('profiles').delete(userId);
        tx.objectStore('users').delete(userId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch { }

    // Also purge from mirror localStorage
    try {
      const remainingProfiles = getMirrorProfiles().filter((p) => p.id !== userId);
      localStorage.setItem(PROFILES_MIRROR_KEY, JSON.stringify(remainingProfiles));
      const remainingUsers = getMirrorUsers().filter((u) => u.id !== userId);
      localStorage.setItem(USERS_MIRROR_KEY, JSON.stringify(remainingUsers));
    } catch { }

    // Sync to backend
    try {
      fetch(`/api/students/${encodeURIComponent(userId)}`, { method: 'DELETE' }).catch(() => { });
    } catch { }
  },

  // Admin Operation: Update student role (e.g. promote to admin or teacher)
  async updateStudentRole(userId: string, newRole: UserRole): Promise<StudentProfile> {
    return this.updateProfile(userId, { role: newRole });
  },

  // Dynamic Curriculum: Get subjects and assigned teachers for a branch
  async getCurriculumByBranch(branchName: string): Promise<BranchSubjectMapping[]> {
    const targetBranch = normalizeBranchName(branchName);
    const verified = initialCurriculumSeed.filter(
      (item) =>
        item.branchNameAr === targetBranch ||
        (targetBranch.includes('علوم') && item.branchNameAr.includes('علوم'))
    );
    if (verified.length > 0) return verified;

    const all = await this.getAllCurriculum();
    const filtered = all.filter((item) => item.branchNameAr === targetBranch);
    if (filtered.length > 0) return filtered;

    return initialCurriculumSeed.filter((i) => i.branchNameAr.includes(targetBranch));
  },

  async getAllCurriculum(): Promise<BranchSubjectMapping[]> {
    try {
      const db = await openDatabase();
      return await new Promise<BranchSubjectMapping[]>((resolve) => {
        try {
          const tx = db.transaction('curriculum', 'readonly');
          const store = tx.objectStore('curriculum');
          const req = store.getAll();
          req.onsuccess = () => {
            const list = (req.result as BranchSubjectMapping[]) || [];
            resolve(list.length > 0 ? list : initialCurriculumSeed);
          };
          req.onerror = () => resolve(initialCurriculumSeed);
        } catch {
          resolve(initialCurriculumSeed);
        }
      });
    } catch {
      return initialCurriculumSeed;
    }
  },

  async saveCurriculumItem(item: BranchSubjectMapping): Promise<BranchSubjectMapping> {
    const db = await openDatabase();
    const record: BranchSubjectMapping = {
      ...item,
      id: item.id || generateUUID(),
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('curriculum', 'readwrite');
      tx.objectStore('curriculum').put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    return record;
  },

  async deleteCurriculumItem(id: string): Promise<void> {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('curriculum', 'readwrite');
      tx.objectStore('curriculum').delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  // =========================================================================
  // Teacher Materials & Permanent File Storage (IndexedDB Blobs)
  // =========================================================================
  async saveMaterial(material: TeacherMaterial, fileBlob?: Blob): Promise<TeacherMaterial> {
    const db = await openDatabase();

    await new Promise<void>((resolve, reject) => {
      const storeNames = fileBlob ? ['material_blobs', 'teacher_materials'] : ['teacher_materials'];
      const tx = db.transaction(storeNames, 'readwrite');
      const matStore = tx.objectStore('teacher_materials');

      if (fileBlob) {
        const blobStore = tx.objectStore('material_blobs');
        blobStore.put({
          id: material.id,
          blob: fileBlob,
          mimeType: material.fileMimeType,
          fileName: material.fileName,
          updatedAt: material.updatedAt,
        });
      }

      matStore.put(material);

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    // Mirror metadata only (excluding large blob to preserve localStorage quota)
    try {
      const key = 'ibn_badis_materials_meta_mirror';
      const existing: TeacherMaterial[] = JSON.parse(localStorage.getItem(key) || '[]');
      const filtered = existing.filter((m) => m.id !== material.id);
      filtered.push(material);
      localStorage.setItem(key, JSON.stringify(filtered));
    } catch {
      // Ignore localStorage quota limitations
    }

    return material;
  },

  async getMaterialBlob(id: string): Promise<Blob | null> {
    try {
      const db = await openDatabase();
      return await new Promise<Blob | null>((resolve) => {
        try {
          const tx = db.transaction('material_blobs', 'readonly');
          const req = tx.objectStore('material_blobs').get(id);
          req.onsuccess = () => {
            const res = req.result;
            if (res && res.blob) {
              resolve(res.blob);
            } else {
              resolve(null);
            }
          };
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    } catch {
      return null;
    }
  },

  async getAllMaterials(): Promise<TeacherMaterial[]> {
    const seedCheck = (rawList: TeacherMaterial[]): TeacherMaterial[] => {
      // Purge any mock/dummy items
      const cleanList = rawList.filter((m) => !m.id.startsWith('seed-'));
      try {
        localStorage.setItem('ibn_badis_materials_meta_mirror', JSON.stringify(cleanList));
      } catch {
        // Ignore quota limit
      }
      cleanList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return cleanList;
    };

    try {
      const db = await openDatabase();
      return await new Promise<TeacherMaterial[]>((resolve) => {
        try {
          const tx = db.transaction('teacher_materials', 'readonly');
          const req = tx.objectStore('teacher_materials').getAll();
          req.onsuccess = () => {
            const list = (req.result as TeacherMaterial[]) || [];
            resolve(seedCheck(list));
          };
          req.onerror = () => {
            try {
              const mirror = JSON.parse(localStorage.getItem('ibn_badis_materials_meta_mirror') || '[]');
              resolve(seedCheck(mirror));
            } catch {
              resolve(seedCheck([]));
            }
          };
        } catch {
          try {
            const mirror = JSON.parse(localStorage.getItem('ibn_badis_materials_meta_mirror') || '[]');
            resolve(seedCheck(mirror));
          } catch {
            resolve(seedCheck([]));
          }
        }
      });
    } catch {
      try {
        const mirror = JSON.parse(localStorage.getItem('ibn_badis_materials_meta_mirror') || '[]');
        return seedCheck(mirror);
      } catch {
        return seedCheck([]);
      }
    }
  },

  async getMaterialsByTeacher(teacherId: string): Promise<TeacherMaterial[]> {
    const all = await this.getAllMaterials();
    return all.filter((m) => m.teacherId === teacherId);
  },

  async getMaterialsBySubject(branch: string, subjectName: string): Promise<TeacherMaterial[]> {
    const all = await this.getAllMaterials();
    const normalizedTargetBranch = normalizeBranchName(branch);
    const normalizedTargetSubject = normalizeSubjectName(subjectName);

    return all.filter((m) => {
      const matBranch = normalizeBranchName(m.branch);
      const branchMatch =
        matBranch === normalizedTargetBranch ||
        matBranch.includes(normalizedTargetBranch) ||
        normalizedTargetBranch.includes(matBranch);

      const matSubject = normalizeSubjectName(m.subjectName);
      const subjectMatch =
        matSubject === normalizedTargetSubject ||
        matSubject.includes(normalizedTargetSubject) ||
        normalizedTargetSubject.includes(matSubject);

      return branchMatch && subjectMatch;
    });
  },

  async updateMaterial(id: string, updates: Partial<TeacherMaterial>): Promise<TeacherMaterial> {
    const db = await openDatabase();
    const all = await this.getAllMaterials();
    const target = all.find((m) => m.id === id);
    if (!target) {
      throw new Error('MATERIAL_NOT_FOUND');
    }

    const updated: TeacherMaterial = {
      ...target,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('teacher_materials', 'readwrite');
      tx.objectStore('teacher_materials').put(updated);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    try {
      const key = 'ibn_badis_materials_meta_mirror';
      const existing: TeacherMaterial[] = JSON.parse(localStorage.getItem(key) || '[]');
      const filtered = existing.filter((m) => m.id !== id);
      filtered.push(updated);
      localStorage.setItem(key, JSON.stringify(filtered));
    } catch { }

    return updated;
  },

  async deleteMaterial(id: string): Promise<void> {
    const db = await openDatabase();

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['teacher_materials', 'material_blobs'], 'readwrite');
      tx.objectStore('teacher_materials').delete(id);
      tx.objectStore('material_blobs').delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    try {
      const key = 'ibn_badis_materials_meta_mirror';
      const existing: TeacherMaterial[] = JSON.parse(localStorage.getItem(key) || '[]');
      const filtered = existing.filter((m) => m.id !== id);
      localStorage.setItem(key, JSON.stringify(filtered));
    } catch { }
  },
};

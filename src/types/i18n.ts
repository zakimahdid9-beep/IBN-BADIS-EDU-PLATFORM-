export type Language = 'ar' | 'fr' | 'en';
export type Direction = 'rtl' | 'ltr';

export interface LanguageOption {
  code: Language;
  label: string;
  nativeLabel: string;
  flag: string;
  direction: Direction;
}

export interface TranslationSchema {
  nav: {
    home: string;
    whatWeOffer: string;
    subjects: string;
    teachers: string;
    teachingSystem: string;
    aboutUs: string;
    admin: string;
    login: string;
    register: string;
    contact: string;
    levels: string;
    schedule: string;
    profile: string;
    logout: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    profileTitle: string;
    profileSubtitle: string;
    personalInfo: string;
    accountInfo: string;
    firstName: string;
    firstNamePlaceholder: string;
    lastName: string;
    lastNamePlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    email: string;
    emailPlaceholder: string;
    branch: string;
    selectBranch: string;
    gender: string;
    genderBoy: string;
    genderGirl: string;
    address: string;
    addressPlaceholder: string;
    privateDataBadge: string;
    privateDataNotice: string;
    curriculumTitle: string;
    curriculumSubtitle: string;
    assignedTeacher: string;
    coefficient: string;
    hoursWeekly: string;
    role: string;
    roleStudent: string;
    roleTeacher: string;
    roleAdmin: string;
    adminDashboard: string;
    allStudentsTitle: string;
    allStudentsSubtitle: string;
    curriculumMgmtTitle: string;
    curriculumMgmtSubtitle: string;
    addSubject: string;
    editSubject: string;
    deleteSubject: string;
    saveChanges: string;
    cancel: string;
    noStudentsFound: string;
    switchToAdmin: string;
    switchToStudent: string;
    demoRoleSwitcher: string;
    password: string;
    passwordPlaceholder: string;
    confirmPassword: string;
    confirmPasswordPlaceholder: string;
    loginBtn: string;
    registerBtn: string;
    logoutBtn: string;
    noAccountYet: string;
    alreadyHaveAccount: string;
    viewProfile: string;
    backToPlatform: string;
    studentStatus: string;
    statusActive: string;
    registeredAt: string;
    verifiedStudentBadge: string;
    branches: {
      sciExp: string;
      math: string;
      mathTech: string;
      gestion: string;
      philo: string;
      languages: string;
      bem: string;
    };
    errors: {
      requiredField: string;
      invalidEmail: string;
      invalidPhone: string;
      passwordLength: string;
      passwordMismatch: string;
      emailExists: string;
      invalidCredentials: string;
      generalError: string;
    };
  };
  topBar: {
    academicYear: string;
    phone: string;
    facebook: string;
    instagram: string;
    location: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleLine2: string;
    tagline: string;
    description: string;
    ctaPrimary: string;
    ctaSecondary: string;
    quickCall: string;
    statSuccessRate: string;
    statSuccessLabel: string;
    statCurriculum: string;
    statCurriculumLabel: string;
    statSupport: string;
    statSupportLabel: string;
  };
  offer: {
    tag: string;
    title: string;
    subtitle: string;
  };
  subjects: {
    tag: string;
    title: string;
    subtitle: string;
    filterAll: string;
    filterPrimary: string;
    filterMiddle: string;
    filterSecondary: string;
    streamLabel: string;
    structureSubject: string;
    structureUnit: string;
    structureLesson: string;
    structureExercise: string;
    viewDetails: string;
  };
  teachers: {
    tag: string;
    title: string;
    subtitle: string;
    experience: string;
    sessionsHeader: string;
    cohortNotice: string;
    readMore: string;
  };
  system: {
    tag: string;
    title: string;
    subtitle: string;
  };
  about: {
    tag: string;
    title: string;
    subtitle: string;
    p1: string;
    p2: string;
    p3: string;
    valuesTitle: string;
    addressTitle: string;
    addressValue: string;
  };
  cta: {
    tag: string;
    title: string;
    description: string;
    primaryBtn: string;
    contactBtn: string;
  };
  footer: {
    description: string;
    quickLinksTitle: string;
    academicCyclesTitle: string;
    contactTitle: string;
    allRightsReserved: string;
    algerianIdentity: string;
  };
  common: {
    loading: string;
    themeToggle: string;
    langToggle: string;
    mobileMenu: string;
    close: string;
    backToHome: string;
    phaseNotice: string;
    phaseNoticeDesc: string;
  };
}

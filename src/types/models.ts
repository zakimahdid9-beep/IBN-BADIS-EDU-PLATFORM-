export type EducationalCycle = 'primary' | 'middle' | 'secondary';

export interface SubjectItem {
  id: string;
  cycle: EducationalCycle;
  nameAr: string;
  nameFr: string;
  nameEn: string;
  streamAr: string;
  streamFr: string;
  streamEn: string;
  gradeLevelAr: string;
  gradeLevelFr: string;
  gradeLevelEn: string;
  iconName: string;
  unitsCount: number;
  lessonsCount: number;
  exercisesCount: number;
  isBacTarget?: boolean;
  isBemTarget?: boolean;
}

export interface TeacherScheduleSlot {
  cohortNameAr: string;
  cohortNameFr: string;
  streamAr: string;
  timeSlot: string;
  dateOrDayAr: string;
  dateOrDayFr: string;
}

export interface TeacherItem {
  id: string;
  nameAr: string;
  nameFr: string;
  titleAr: string;
  titleFr: string;
  subjectAr: string;
  subjectFr: string;
  subjectEn: string;
  bioAr: string;
  bioFr: string;
  avatarUrl?: string;
  targetExam?: 'BAC' | 'BEM' | 'ALL';
  schedules?: TeacherScheduleSlot[];
  socialHandle?: string;
}

export interface OfferFeature {
  id: string;
  iconName: string;
  titleAr: string;
  titleFr: string;
  titleEn: string;
  descAr: string;
  descFr: string;
  descEn: string;
}

export interface LearningStep {
  stepNumber: number;
  titleAr: string;
  titleFr: string;
  titleEn: string;
  descAr: string;
  descFr: string;
  descEn: string;
  iconName: string;
}

export interface NavLinkItem {
  id: string;
  href: string;
  labelKey: string;
}

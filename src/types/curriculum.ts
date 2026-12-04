export interface BranchSubjectMapping {
  id: string;
  branchNameAr: string;
  subjectNameAr: string;
  subjectNameFr?: string;
  subjectNameEn?: string;
  teacherNameAr: string;
  teacherNameFr?: string;
  hoursWeekly?: number;
  iconName?: string;
  isOptional?: boolean;
}

export interface BranchInfo {
  id: string;
  nameAr: string;
  nameFr: string;
  badgeCode: string;
}

import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { localDb, initialCurriculumSeed, normalizeBranchName } from './localDb';
import type { BranchSubjectMapping } from '../types/curriculum';

export const curriculumService = {
  async getSubjectsForBranch(branchName: string): Promise<BranchSubjectMapping[]> {
    const targetBranch = normalizeBranchName(branchName);
    const verified = initialCurriculumSeed.filter((item) => item.branchNameAr === targetBranch);
    if (verified.length > 0) {
      return verified;
    }
    return await localDb.getCurriculumByBranch(branchName);
  },

  async getAllBranchSubjects(): Promise<BranchSubjectMapping[]> {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase
        .from('branch_subjects')
        .select('*');

      if (!error && data && data.length > 0) {
        return data.map((d) => ({
          id: d.id,
          branchNameAr: d.branch_name_ar,
          subjectNameAr: d.subject_name_ar,
          subjectNameFr: d.subject_name_fr,
          subjectNameEn: d.subject_name_en,
          teacherNameAr: d.teacher_name_ar,
          teacherNameFr: d.teacher_name_fr,
          hoursWeekly: d.hours_weekly,
        }));
      }
    }

    return localDb.getAllCurriculum();
  },

  async saveBranchSubject(item: BranchSubjectMapping): Promise<BranchSubjectMapping> {
    if (isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase
        .from('branch_subjects')
        .upsert({
          id: item.id,
          branch_name_ar: item.branchNameAr,
          subject_name_ar: item.subjectNameAr,
          subject_name_fr: item.subjectNameFr || '',
          teacher_name_ar: item.teacherNameAr,
          teacher_name_fr: item.teacherNameFr || '',
          hours_weekly: item.hoursWeekly || 2,
        })
        .select()
        .single();

      if (!error && data) {
        return {
          id: data.id,
          branchNameAr: data.branch_name_ar,
          subjectNameAr: data.subject_name_ar,
          subjectNameFr: data.subject_name_fr,
          teacherNameAr: data.teacher_name_ar,
          teacherNameFr: data.teacher_name_fr,
          hoursWeekly: data.hours_weekly,
        };
      }
    }

    return localDb.saveCurriculumItem(item);
  },

  async deleteBranchSubject(id: string): Promise<void> {
    if (isSupabaseConfigured() && supabase) {
      await supabase.from('branch_subjects').delete().eq('id', id);
      return;
    }
    await localDb.deleteCurriculumItem(id);
  },
};

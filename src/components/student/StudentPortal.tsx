import React, { useState, useEffect, useMemo } from 'react';
import { useI18n } from '../../context/I18nContext';
import { Button } from '../common/Button';
import { PdfViewerModal } from '../common/PdfViewerModal';
import { VideoPlayerModal } from '../common/VideoPlayerModal';
import { materialsService } from '../../services/materialsService';
import { offersService } from '../../services/offersService';
import { playlistsService } from '../../services/playlistsService';
import type { TeacherMaterial } from '../../types/material';
import type { TeacherOffer } from '../../types/offer';
import type { TeacherPlaylist } from '../../types/playlist';
import {
  GraduationCap,
  BookOpen,
  School,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Video,
  FileText,
  Play,
  Eye,
  Clock,
  Layers,
  Award,
  CreditCard,
  FileCheck,
  Home,
  Lock,
  Check,
  Compass,
  User,
} from 'lucide-react';
import { navigateTo } from '../../routes/navigate';
import { CourseRegistrationModal } from '../common/CourseRegistrationModal';
import { courseEnrollmentService } from '../../services/courseEnrollmentService';
import { initialCurriculumSeed } from '../../services/localDb';
import { useAuth } from '../../context/AuthContext';

export type EducationalStage = 'primary' | 'middle' | 'secondary';

export interface StudentPortalProps {
  initialSubjectId?: string;
  initialStage?: EducationalStage;
  isStageInternalView?: boolean;
  isLandingOnly?: boolean;
  onNavigateHome?: () => void;
}

// Branch subjects dictionary strictly matching Algerian national curriculum
const BRANCH_SUBJECTS: Record<string, string[]> = {
  'تسيير واقتصاد': [
    'التسيير المحاسبي والمالي',
    'الاقتصاد',
    'القانون',
    'الرياضيات',
    'العربية',
    'الفرنسية',
    'الإنجليزية',
    'الفلسفة',
  ],
  'علوم تجريبية': [
    'العلوم الطبيعية',
    'الفيزياء',
    'الرياضيات',
    'العربية',
    'الفرنسية',
    'الإنجليزية',
    'الفلسفة',
  ],
  'رياضيات': [
    'العلوم الطبيعية',
    'الفيزياء',
    'الرياضيات',
    'العربية',
    'الفرنسية',
    'الإنجليزية',
    'الفلسفة',
  ],
  'تقني رياضي': [
    'الفيزياء',
    'الرياضيات',
    'الفرنسية',
    'الإنجليزية',
    'الفلسفة',
    'العربية',
  ],
  'آداب وفلسفة': [
    'الفلسفة',
    'العربية',
    'الرياضيات',
    'الفرنسية',
    'الإنجليزية',
  ],
  'لغات أجنبية': [
    'الفرنسية',
    'الإنجليزية',
    'العربية',
    'الفلسفة',
  ],
};

export const StudentPortal: React.FC<StudentPortalProps> = ({
  initialSubjectId,
  initialStage,
  isStageInternalView = false,
  isLandingOnly = false,
  onNavigateHome,
}) => {
  const { direction } = useI18n();
  const { user, profile } = useAuth();
  const ArrowIcon = direction === 'rtl' ? ArrowLeft : ArrowRight;

  // Navigation hierarchy state: المستوى -> السنة -> الشعبة -> المادة
  const [selectedStage, setSelectedStage] = useState<EducationalStage | null>(initialStage || null);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);

  // Sync selected stage when initialStage prop updates
  useEffect(() => {
    if (initialStage && initialStage !== selectedStage) {
      setSelectedStage(initialStage);
      setSelectedYear(null);
      setSelectedBranch(null);
      setSelectedSubject(null);
    }
  }, [initialStage]);

  // Subject view tabs: الدروس vs التمارين (لا نظام للفصول)
  const [activeTab, setActiveTab] = useState<'lessons' | 'exercises'>('lessons');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'video' | 'pdf'>('all');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string>('ALL');

  // Real published materials
  const [subjectMaterials, setSubjectMaterials] = useState<TeacherMaterial[]>([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState<boolean>(false);
  const [visibleMaterialsCount, setVisibleMaterialsCount] = useState<number>(12);

  // Reset pagination count on filter change
  useEffect(() => {
    setVisibleMaterialsCount(12);
  }, [activeTab, mediaFilter, selectedPlaylistId, selectedSubject, selectedBranch]);

  // Dynamic Open Offers from teachers
  const [matchingOffers, setMatchingOffers] = useState<TeacherOffer[]>([]);

  // Dynamic Playlists from teachers
  const [matchingPlaylists, setMatchingPlaylists] = useState<TeacherPlaylist[]>([]);

  // Preview Modals
  const [previewVideo, setPreviewVideo] = useState<TeacherMaterial | null>(null);
  const [previewPdf, setPreviewPdf] = useState<TeacherMaterial | null>(null);

  // Paid Course Registration Modal State
  // Secondary education term-based system state
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<string | null>(null);
  const [isTermRegistrationModalOpen, setIsTermRegistrationModalOpen] = useState(false);
  const [registrationMaterial, setRegistrationMaterial] = useState<TeacherMaterial | null>(null);
  const [, setEnrollmentRefreshKey] = useState<number>(0);

  // Universal term and unit system adopted for all stages (الابتدائي، المتوسط، الثانوي)
  const isSecondaryStage = useMemo(() => {
    return true;
  }, []);

  // Auto-detect subject if passed via prop or search
  useEffect(() => {
    if (initialSubjectId) {
      // 1. Direct match from curriculum seed
      const matched = initialCurriculumSeed.find((s) => s.id === initialSubjectId);
      if (matched) {
        setSelectedStage('secondary');
        setSelectedYear('الثالثة ثانوي (بكالوريا)');
        const cleanBranch = matched.branchNameAr.replace('شعبة ', '').replace(' (BAC)', '').trim();
        setSelectedBranch(cleanBranch);
        setSelectedSubject(matched.subjectNameAr);
        return;
      }

      // 2. Keyword fallback match
      if (initialSubjectId.includes('law') || initialSubjectId.includes('قانون')) {
        setSelectedStage('secondary');
        setSelectedYear('الثالثة ثانوي (بكالوريا)');
        setSelectedBranch('تسيير واقتصاد');
        setSelectedSubject('القانون');
      } else if (initialSubjectId.includes('acct') || initialSubjectId.includes('تسيير')) {
        setSelectedStage('secondary');
        setSelectedYear('الثالثة ثانوي (بكالوريا)');
        setSelectedBranch('تسيير واقتصاد');
        setSelectedSubject('التسيير المحاسبي والمالي');
      } else if (initialSubjectId.includes('eco') || initialSubjectId.includes('اقتصاد')) {
        setSelectedStage('secondary');
        setSelectedYear('الثالثة ثانوي (بكالوريا)');
        setSelectedBranch('تسيير واقتصاد');
        setSelectedSubject('الاقتصاد والمناجمنت');
      }
    }
  }, [initialSubjectId]);

  // Load real materials, offers, and playlists whenever subject or branch changes
  useEffect(() => {
    if (!selectedSubject || !selectedBranch) return;

    let isMounted = true;
    let branchFullName = selectedBranch;
    if (
      selectedStage === 'primary' ||
      selectedStage === 'middle' ||
      selectedBranch.includes('ابتدائي') ||
      selectedBranch.includes('متوسط') ||
      selectedYear === 'الأولى ثانوي' ||
      selectedBranch.includes('مشترك')
    ) {
      branchFullName = selectedBranch;
    } else if (selectedYear === 'الثانية ثانوي') {
      branchFullName = selectedBranch.includes('2AS') ? selectedBranch : `شعبة ${selectedBranch} (2AS)`;
    } else {
      branchFullName = selectedBranch.includes('(') ? selectedBranch : `شعبة ${selectedBranch} (BAC)`;
    }

    const loadData = async () => {
      setIsLoadingMaterials(true);
      try {
        const list = await materialsService.getMaterialsForSubject(branchFullName, selectedSubject);
        if (isMounted) {
          // Strictly purge any legacy mock data
          const realList = list.filter((m) => !m.id.startsWith('seed-'));
          setSubjectMaterials(realList);
          setSelectedPlaylistId('ALL');
        }
      } catch (err) {
        console.error('Failed to load materials for student:', err);
      } finally {
        if (isMounted) setIsLoadingMaterials(false);
      }

      // Load matching open offers from teachers
      try {
        const offers = offersService.getMatchingOffers({
          stage: selectedStage || undefined,
          yearLevel: selectedYear || undefined,
          branch: selectedBranch,
          subjectName: selectedSubject,
        });
        if (isMounted) setMatchingOffers(offers);
      } catch (err) {
        console.error('Failed to load offers:', err);
      }

      // Load matching playlists
      try {
        const pls = playlistsService.getMatchingPlaylists({
          branch: selectedBranch,
          subjectName: selectedSubject,
        });
        if (isMounted) setMatchingPlaylists(pls);
      } catch (err) {
        console.error('Failed to load playlists:', err);
      }
    };

    loadData();

    const unsubMaterials = materialsService.subscribeToChanges(() => loadData());
    const unsubOffers = offersService.subscribeToChanges(() => loadData());
    const unsubPlaylists = playlistsService.subscribeToChanges(() => loadData());
    const unsubEnrollment = courseEnrollmentService.subscribe(() => {
      setEnrollmentRefreshKey((k) => k + 1);
    });

    return () => {
      isMounted = false;
      unsubMaterials();
      unsubOffers();
      unsubPlaylists();
      unsubEnrollment();
    };
  }, [selectedSubject, selectedBranch, selectedStage, selectedYear]);

  // Filtered materials by tab (lessons vs exercises) and media type (all / video / pdf) and playlist
  const displayedMaterials = useMemo(() => {
    const targetCategory = activeTab === 'lessons' ? 'lesson' : 'exercise';

    return subjectMaterials.filter((m) => {
      const matchesCategory = m.category === targetCategory;

      let matchesMedia = true;
      if (mediaFilter === 'video') matchesMedia = m.type === 'video';
      if (mediaFilter === 'pdf') matchesMedia = m.type === 'pdf';

      let matchesPlaylist = true;
      if (selectedPlaylistId !== 'ALL') {
        const matchedPl = matchingPlaylists.find((p) => p.id === selectedPlaylistId);
        if (matchedPl) {
          matchesPlaylist = matchedPl.orderedItemIds.includes(m.id);
        } else {
          matchesPlaylist = (m.playlist || m.unitOrLesson) === selectedPlaylistId;
        }
      }

      return matchesCategory && matchesMedia && matchesPlaylist;
    });
  }, [subjectMaterials, activeTab, mediaFilter, selectedPlaylistId, matchingPlaylists]);

  // Progressive loading slice for high performance
  const paginatedMaterials = useMemo(() => {
    return displayedMaterials.slice(0, visibleMaterialsCount);
  }, [displayedMaterials, visibleMaterialsCount]);

  // Reset helpers
  const resetToStages = () => {
    if (isStageInternalView || onNavigateHome) {
      if (onNavigateHome) {
        onNavigateHome();
      } else {
        navigateTo('/#subjects');
      }
      return;
    }
    setSelectedStage(null);
    setSelectedYear(null);
    setSelectedBranch(null);
    setSelectedSubject(null);
    setSelectedTerm(null);
    setSelectedUnit(null);
  };

  const resetToYears = () => {
    setSelectedYear(null);
    setSelectedBranch(null);
    setSelectedSubject(null);
    setSelectedTerm(null);
    setSelectedUnit(null);
  };

  const resetToBranches = () => {
    setSelectedBranch(null);
    setSelectedSubject(null);
    setSelectedTerm(null);
    setSelectedUnit(null);
  };

  const resetToSubjects = () => {
    setSelectedSubject(null);
    setSelectedTerm(null);
    setSelectedUnit(null);
  };

  // Get subjects for selected stage, year, and branch
  const availableSubjects = useMemo(() => {
    let list: string[] = [];

    // 1. الطور الابتدائي: كل السنوات (بدون مادة الفلسفة إطلاقاً)
    if (selectedStage === 'primary' || selectedBranch === 'التعليم الابتدائي') {
      list = [
        'الرياضيات',
        'اللغة العربية',
        'اللغة الفرنسية',
        'التربية العلمية والتكنولوجية',
        'التربية الإسلامية',
        'التاريخ والجغرافيا',
      ];
    }
    // 2. الطور المتوسط: كل السنوات (بدون مادة الفلسفة إطلاقاً)
    else if (selectedStage === 'middle' || selectedBranch === 'التعليم المتوسط' || (selectedYear && selectedYear.includes('متوسط'))) {
      list = [
        'الرياضيات',
        'العلوم الفيزيائية والتكنولوجيا',
        'علوم الطبيعة والحياة',
        'اللغة العربية',
        'اللغة الفرنسية',
        'اللغة الإنجليزية',
        'التربية الإسلامية',
        'التاريخ والجغرافيا',
      ];
    }
    // 3. السنة الأولى ثانوي: كل الشعب (بدون مادة الفلسفة إطلاقاً)
    else if (selectedYear === 'الأولى ثانوي') {
      if (selectedBranch === 'جذع مشترك علوم وتكنولوجيا') {
        list = [
          'الرياضيات',
          'الفيزياء',
          'العلوم الطبيعية',
          'اللغة العربية',
          'الفرنسية',
          'الإنجليزية',
          'العلوم الإسلامية',
          'التاريخ والجغرافيا',
          'التكنولوجيا',
        ];
      } else if (selectedBranch === 'جذع مشترك آداب') {
        list = [
          'اللغة العربية',
          'التاريخ والجغرافيا',
          'الفرنسية',
          'الإنجليزية',
          'الرياضيات',
          'العلوم الإسلامية',
          'العلوم الطبيعية',
        ];
      } else {
        list = [
          'الرياضيات',
          'الفيزياء',
          'العلوم الطبيعية',
          'اللغة العربية',
          'الفرنسية',
          'الإنجليزية',
        ];
      }
    }
    // 4. السنة الثانية ثانوي: نحي الفلسفة تماماً من كل الشعب ما عدا شعبة آداب وفلسفة
    else if (selectedYear === 'الثانية ثانوي') {
      if (selectedBranch === 'آداب وفلسفة') {
        list = [
          'الفلسفة',
          'العربية',
          'الرياضيات',
          'الفرنسية',
          'الإنجليزية',
          'التاريخ والجغرافيا',
          'العلوم الإسلامية',
        ];
      } else if (selectedBranch === 'علوم تجريبية') {
        list = [
          'العلوم الطبيعية',
          'الفيزياء',
          'الرياضيات',
          'العربية',
          'الفرنسية',
          'الإنجليزية',
          'التاريخ والجغرافيا',
          'العلوم الإسلامية',
        ];
      } else if (selectedBranch === 'رياضيات') {
        list = [
          'الرياضيات',
          'الفيزياء',
          'العلوم الطبيعية',
          'العربية',
          'الفرنسية',
          'الإنجليزية',
          'التاريخ والجغرافيا',
          'العلوم الإسلامية',
        ];
      } else if (selectedBranch === 'تقني رياضي') {
        list = [
          'الفيزياء',
          'الرياضيات',
          'الهندسة والتكنولوجيا',
          'العربية',
          'الفرنسية',
          'الإنجليزية',
          'التاريخ والجغرافيا',
          'العلوم الإسلامية',
        ];
      } else if (selectedBranch === 'تسيير واقتصاد') {
        list = [
          'التسيير المحاسبي والمالي',
          'الاقتصاد',
          'القانون',
          'الرياضيات',
          'العربية',
          'الفرنسية',
          'الإنجليزية',
          'التاريخ والجغرافيا',
          'العلوم الإسلامية',
        ];
      } else if (selectedBranch === 'لغات أجنبية') {
        list = [
          'الفرنسية',
          'الإنجليزية',
          'العربية',
          'التاريخ والجغرافيا',
          'الرياضيات',
          'العلوم الإسلامية',
        ];
      } else {
        list = [
          'الرياضيات',
          'الفيزياء',
          'العلوم الطبيعية',
          'العربية',
          'الفرنسية',
        ];
      }
    }
    // 5. السنة الثالثة ثانوي (بكالوريا) وباقي الحالات:
    else if (selectedBranch && BRANCH_SUBJECTS[selectedBranch]) {
      list = BRANCH_SUBJECTS[selectedBranch];
    } else {
      list = [
        'الرياضيات',
        'الفيزياء',
        'العلوم الطبيعية',
        'العربية',
      ];
    }

    // فلترة حاسمة تضمن عدم وجود الفلسفة في الابتدائي والمتوسط و1AS و2AS (ما عدا آداب وفلسفة)
    return list.filter((s) => {
      const isPhilo = s.includes('فلسف');
      if (!isPhilo) return true;

      if (selectedStage === 'primary' || selectedStage === 'middle' || selectedYear === 'الأولى ثانوي') {
        return false;
      }
      if (selectedYear === 'الثانية ثانوي' && selectedBranch !== 'آداب وفلسفة') {
        return false;
      }

      return true;
    });
  }, [selectedBranch, selectedStage, selectedYear]);

  // If rendered on the main landing page, show ONLY the 3 stage cards and navigate on click
  if (isLandingOnly) {
    return (
      <div className="student-portal-container" id="student-portal">
        <section aria-labelledby="stage-title">
          <div className="portal-stepper-header">
            <h2 className="portal-step-title" id="stage-title">
              اختر الطور التعليمي
            </h2>
            <p className="portal-step-subtitle">
              تصفح الأطوار الدراسية للوصول إلى السنوات، الشعب، والمواد المقررة
            </p>
          </div>

          <div className="portal-selection-grid">
            {/* ابتدائي */}
            <button
              type="button"
              className="portal-card-btn hover-lift"
              onClick={() => navigateTo('/stage/primary')}
            >
              <div
                className="portal-card-icon-wrap"
                style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa' }}
              >
                <School size={38} />
              </div>
              <h3 className="portal-card-title">التعليم الابتدائي</h3>
              <p className="portal-card-desc">
                تأسيس المعارف والقواعد البيداغوجية لمرحلة الابتدائي.
              </p>
              <span className="portal-card-action-hint">
                <span>دخول الطور</span>
                <ArrowIcon size={14} />
              </span>
            </button>

            {/* متوسط */}
            <button
              type="button"
              className="portal-card-btn hover-lift"
              onClick={() => navigateTo('/stage/middle')}
            >
              <div
                className="portal-card-icon-wrap"
                style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}
              >
                <Compass size={38} />
              </div>
              <h3 className="portal-card-title">التعليم المتوسط</h3>
              <p className="portal-card-desc">
                سنوات التعليم المتوسط والتحضير لشهادة BEM.
              </p>
              <span className="portal-card-action-hint">
                <span>دخول الطور</span>
                <ArrowIcon size={14} />
              </span>
            </button>

            {/* ثانوي */}
            <button
              type="button"
              className="portal-card-btn hover-lift is-featured"
              onClick={() => navigateTo('/stage/secondary')}
            >
              <div
                className="portal-card-icon-wrap"
                style={{ background: 'rgba(245, 158, 11, 0.2)', color: 'var(--color-gold-400)' }}
              >
                <GraduationCap size={42} />
              </div>
              <h3 className="portal-card-title text-gradient-gold">التعليم الثانوي</h3>
              <p className="portal-card-desc">
                فضاء سنوات الثانوي وبرامج البكالوريا لجميع الشعب.
              </p>
              <span className="portal-card-action-hint" style={{ color: 'var(--color-gold-400)' }}>
                <span>دخول الطور</span>
                <ArrowIcon size={14} />
              </span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="student-portal-container" id="student-portal">
      {/* Quick Stage Header Bar in Internal View */}
      {isStageInternalView && (
        <div
          className="portal-stage-topbar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1.25rem',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="portal-step-badge" style={{ margin: 0 }}>
              <Sparkles size={14} />
              <span>
                {selectedStage === 'primary'
                  ? 'الطور الابتدائي'
                  : selectedStage === 'middle'
                    ? 'الطور المتوسط'
                    : 'الطور الثانوي'}
              </span>
            </span>
          </div>

          <Button
            type="button"
            variant="glass"
            size="sm"
            onClick={resetToStages}
            leftIcon={<ArrowIcon size={15} />}
            style={{ fontWeight: 700 }}
          >
            العودة للواجهة الرئيسية
          </Button>
        </div>
      )}

      {/* =========================================================================
          INTERACTIVE BREADCRUMB
          ========================================================================= */}
      <nav className="portal-breadcrumb-nav" aria-label="مسار التصفح">
        <button
          type="button"
          className={`portal-breadcrumb-btn ${!selectedStage ? 'is-active' : ''}`}
          onClick={resetToStages}
          title="العودة للأطوار التعليمية"
        >
          <Home size={15} />
          <span>الأطوار التعليمية</span>
        </button>

        {selectedStage && (
          <>
            <span className="portal-breadcrumb-separator">/</span>
            <button
              type="button"
              className={`portal-breadcrumb-btn ${selectedStage && !selectedYear ? 'is-active' : ''}`}
              onClick={resetToYears}
            >
              <span>
                {selectedStage === 'primary'
                  ? 'التعليم الابتدائي'
                  : selectedStage === 'middle'
                    ? 'التعليم المتوسط'
                    : 'التعليم الثانوي'}
              </span>
            </button>
          </>
        )}

        {selectedYear && (
          <>
            <span className="portal-breadcrumb-separator">/</span>
            <button
              type="button"
              className={`portal-breadcrumb-btn ${selectedYear && !selectedBranch ? 'is-active' : ''}`}
              onClick={resetToBranches}
            >
              <span>{selectedYear}</span>
            </button>
          </>
        )}

        {selectedBranch && (
          <>
            <span className="portal-breadcrumb-separator">/</span>
            <button
              type="button"
              className={`portal-breadcrumb-btn ${selectedBranch && !selectedSubject ? 'is-active' : ''}`}
              onClick={resetToSubjects}
            >
              <span>{selectedBranch}</span>
            </button>
          </>
        )}

        {selectedSubject && (
          <>
            <span className="portal-breadcrumb-separator">/</span>
            <span className="portal-breadcrumb-btn is-active">
              <span>{selectedSubject}</span>
            </span>
          </>
        )}
      </nav>

      {/* =========================================================================
          LEVEL 1: CHOOSE STAGE (ابتدائي / متوسط / ثانوي)
          ========================================================================= */}
      {!selectedStage && (
        <section aria-labelledby="stage-title">
          <div className="portal-stepper-header">
            <h1 className="portal-step-title" id="stage-title">
              اختر الطور التعليمي
            </h1>
            <p className="portal-step-subtitle">
              تصفح الأطوار الدراسية للوصول إلى الدروس والتمارين المنشورة
            </p>
          </div>

          <div className="portal-selection-grid">
            {/* ابتدائي */}
            <button
              type="button"
              className="portal-card-btn hover-lift"
              onClick={() => setSelectedStage('primary')}
            >
              <div
                className="portal-card-icon-wrap"
                style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa' }}
              >
                <School size={38} />
              </div>
              <h2 className="portal-card-title">التعليم الابتدائي</h2>
              <p className="portal-card-desc">
                تأسيس المعارف والقواعد البيداغوجية لمرحلة الابتدائي.
              </p>
            </button>

            {/* متوسط */}
            <button
              type="button"
              className="portal-card-btn hover-lift"
              onClick={() => setSelectedStage('middle')}
            >
              <div
                className="portal-card-icon-wrap"
                style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}
              >
                <Compass size={38} />
              </div>
              <h2 className="portal-card-title">التعليم المتوسط</h2>
              <p className="portal-card-desc">
                سنوات التعليم المتوسط والتحضير لشهادة BEM.
              </p>
            </button>

            {/* ثانوي */}
            <button
              type="button"
              className="portal-card-btn hover-lift is-featured"
              onClick={() => setSelectedStage('secondary')}
            >
              <div
                className="portal-card-icon-wrap"
                style={{ background: 'rgba(245, 158, 11, 0.2)', color: 'var(--color-gold-400)' }}
              >
                <GraduationCap size={42} />
              </div>
              <h2 className="portal-card-title text-gradient-gold">التعليم الثانوي</h2>
              <p className="portal-card-desc">
                فضاء سنوات الثانوي وبرامج البكالوريا لجميع الشعب.
              </p>
            </button>
          </div>
        </section>
      )}

      {/* =========================================================================
          LEVEL 2: CHOOSE YEAR / GRADE (السنة الدراسية)
          ========================================================================= */}
      {selectedStage && !selectedYear && (
        <section aria-labelledby="year-title">
          <div className="portal-stepper-header">
            <h1 className="portal-step-title" id="year-title">
              اختر السنة الدراسية
            </h1>
            <p className="portal-step-subtitle">
              حدد مستواك الدراسي للوصول إلى الشعب والمواد المعتمدة
            </p>
          </div>

          <div className="portal-selection-grid">
            {selectedStage === 'secondary' ? (
              <>
                <button
                  type="button"
                  className="portal-card-btn hover-lift"
                  onClick={() => setSelectedYear('الأولى ثانوي')}
                >
                  <div
                    className="portal-card-icon-wrap"
                    style={{ background: 'rgba(124, 58, 237, 0.15)', color: 'var(--color-primary-300)' }}
                  >
                    <BookOpen size={36} />
                  </div>
                  <h2 className="portal-card-title">الأولى ثانوي (1AS)</h2>
                  <p className="portal-card-desc">جذع مشترك علوم وتكنولوجيا، وجذع مشترك آداب.</p>
                </button>

                <button
                  type="button"
                  className="portal-card-btn hover-lift"
                  onClick={() => setSelectedYear('الثانية ثانوي')}
                >
                  <div
                    className="portal-card-icon-wrap"
                    style={{ background: 'rgba(124, 58, 237, 0.15)', color: 'var(--color-primary-300)' }}
                  >
                    <Layers size={36} />
                  </div>
                  <h2 className="portal-card-title">الثانية ثانوي (2AS)</h2>
                  <p className="portal-card-desc">سنة التخصص العلمي، الأدبي، والتقني.</p>
                </button>

                <button
                  type="button"
                  className="portal-card-btn hover-lift is-featured"
                  onClick={() => setSelectedYear('الثالثة ثانوي (بكالوريا)')}
                >
                  <div
                    className="portal-card-icon-wrap"
                    style={{ background: 'rgba(245, 158, 11, 0.2)', color: 'var(--color-gold-400)' }}
                  >
                    <Award size={40} />
                  </div>
                  <h2 className="portal-card-title text-gradient-gold">الثالثة ثانوي (بكالوريا)</h2>
                  <p className="portal-card-desc">برامج ودروس البكالوريا الكاملة لكافة الشعب الرسمية.</p>
                </button>
              </>
            ) : selectedStage === 'middle' ? (
              <>
                {['الأولى متوسط', 'الثانية متوسط', 'الثالثة متوسط', 'الرابعة متوسط (BEM)'].map((ym) => (
                  <button
                    key={ym}
                    type="button"
                    className="portal-card-btn hover-lift"
                    onClick={() => {
                      setSelectedYear(ym);
                      setSelectedBranch('التعليم المتوسط');
                    }}
                  >
                    <div
                      className="portal-card-icon-wrap"
                      style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}
                    >
                      <School size={36} />
                    </div>
                    <h2 className="portal-card-title">{ym}</h2>
                    <p className="portal-card-desc">برامج ومناهج الطور المتوسط المعتمدة.</p>
                  </button>
                ))}
              </>
            ) : (
              <>
                {['الأولى ابتدائي', 'الثانية ابتدائي', 'الثالثة ابتدائي', 'الرابعة ابتدائي', 'الخامسة ابتدائي'].map((yp) => (
                  <button
                    key={yp}
                    type="button"
                    className="portal-card-btn hover-lift"
                    onClick={() => {
                      setSelectedYear(yp);
                      setSelectedBranch('التعليم الابتدائي');
                    }}
                  >
                    <div
                      className="portal-card-icon-wrap"
                      style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa' }}
                    >
                      <School size={36} />
                    </div>
                    <h2 className="portal-card-title">{yp}</h2>
                    <p className="portal-card-desc">تأسيس المهارات التعليمية والحسابية.</p>
                  </button>
                ))}
              </>
            )}
          </div>
        </section>
      )}

      {/* =========================================================================
          LEVEL 3: CHOOSE BRANCH (الشعبة)
          ========================================================================= */}
      {selectedYear && !selectedBranch && selectedStage === 'secondary' && (
        <section aria-labelledby="branch-title">
          <div className="portal-stepper-header">
            <h1 className="portal-step-title" id="branch-title">
              {selectedYear} — اختر الشعبة الدراسية
            </h1>
            <p className="portal-step-subtitle">
              حدد شعبتك الدراسية لعرض المواد المعتمدة والمحتوى المنشور
            </p>
          </div>

          <div className="portal-selection-grid">
            {selectedYear === 'الأولى ثانوي' ? (
              <>
                <button
                  type="button"
                  className="portal-card-btn hover-lift is-featured"
                  onClick={() => setSelectedBranch('جذع مشترك علوم وتكنولوجيا')}
                >
                  <div className="portal-card-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}>
                    <Compass size={36} />
                  </div>
                  <h2 className="portal-card-title">جذع مشترك علوم وتكنولوجيا</h2>
                  <p className="portal-card-desc">الرياضيات، الفيزياء، والعلوم الطبيعية والتكنولوجية.</p>
                </button>
                <button
                  type="button"
                  className="portal-card-btn hover-lift"
                  onClick={() => setSelectedBranch('جذع مشترك آداب')}
                >
                  <div className="portal-card-icon-wrap" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc' }}>
                    <BookOpen size={36} />
                  </div>
                  <h2 className="portal-card-title">جذع مشترك آداب</h2>
                  <p className="portal-card-desc">اللغة العربية، اللغات الأجنبية، التاريخ والجغرافيا.</p>
                </button>
              </>
            ) : (
              <>
                {/* 1. علوم تجريبية */}
                <button
                  type="button"
                  className="portal-card-btn hover-lift"
                  onClick={() => setSelectedBranch('علوم تجريبية')}
                >
                  <div className="portal-card-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}>
                    <Compass size={36} />
                  </div>
                  <h2 className="portal-card-title">علوم تجريبية</h2>
                  <p className="portal-card-desc">العلوم الطبيعية، الفيزياء، والرياضيات.</p>
                </button>

                {/* 2. رياضيات */}
                <button
                  type="button"
                  className="portal-card-btn hover-lift"
                  onClick={() => setSelectedBranch('رياضيات')}
                >
                  <div className="portal-card-icon-wrap" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa' }}>
                    <Award size={36} />
                  </div>
                  <h2 className="portal-card-title">رياضيات</h2>
                  <p className="portal-card-desc">تعمق منهجي في الرياضيات والفيزياء.</p>
                </button>

                {/* 3. تقني رياضي */}
                <button
                  type="button"
                  className="portal-card-btn hover-lift"
                  onClick={() => setSelectedBranch('تقني رياضي')}
                >
                  <div className="portal-card-icon-wrap" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#f87171' }}>
                    <Layers size={36} />
                  </div>
                  <h2 className="portal-card-title">تقني رياضي</h2>
                  <p className="portal-card-desc">الهندسات التكنولوجية مع الفيزياء والرياضيات.</p>
                </button>

                {/* 4. تسيير واقتصاد */}
                <button
                  type="button"
                  className="portal-card-btn hover-lift"
                  onClick={() => setSelectedBranch('تسيير واقتصاد')}
                >
                  <div className="portal-card-icon-wrap" style={{ background: 'rgba(245, 158, 11, 0.15)', color: 'var(--color-gold-400)' }} >
                    <CreditCard size={38} />
                  </div>
                  <h2 className="portal-card-title">تسيير واقتصاد</h2>
                  <p className="portal-card-desc">التسيير المحاسبي والمالي، الاقتصاد، والقانون.</p>
                </button>

                {/* 5. آداب وفلسفة */}
                <button
                  type="button"
                  className="portal-card-btn hover-lift"
                  onClick={() => setSelectedBranch('آداب وفلسفة')}
                >
                  <div className="portal-card-icon-wrap" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc' }}>
                    <BookOpen size={36} />
                  </div>
                  <h2 className="portal-card-title">آداب وفلسفة</h2>
                  <p className="portal-card-desc">الفلسفة، اللغة العربية، والتاريخ والجغرافيا.</p>
                </button>

                {/* 6. لغات أجنبية */}
                <button
                  type="button"
                  className="portal-card-btn hover-lift"
                  onClick={() => setSelectedBranch('لغات أجنبية')}
                >
                  <div className="portal-card-icon-wrap" style={{ background: 'rgba(14, 165, 233, 0.15)', color: '#38bdf8' }}>
                    <Sparkles size={36} />
                  </div>
                  <h2 className="portal-card-title">لغات أجنبية</h2>
                  <p className="portal-card-desc">الفرنسية، الإنجليزية، واللغات الأجنبية الثالثة.</p>
                </button>
              </>
            )}
          </div>
        </section>
      )}

      {/* =========================================================================
          LEVEL 4: CHOOSE SUBJECT (المادة)
          ========================================================================= */}
      {selectedBranch && !selectedSubject && (
        <section aria-labelledby="subjects-title">
          <div className="portal-stepper-header">
            <h1 className="portal-step-title" id="subjects-title">
              شعبة {selectedBranch} — المواد المقررة
            </h1>
            <p className="portal-step-subtitle">
              اضغط على المادة للاطلاع على الدروس والتمارين المنشورة
            </p>
          </div>

          <div className="portal-selection-grid">
            {availableSubjects.map((subName) => (
              <button
                key={subName}
                type="button"
                className="portal-card-btn hover-lift"
                onClick={() => setSelectedSubject(subName)}
              >
                <div
                  className="portal-card-icon-wrap"
                  style={{ background: 'rgba(245, 158, 11, 0.15)', color: 'var(--color-gold-400)' }}
                >
                  <BookOpen size={36} />
                </div>
                <h2 className="portal-card-title">{subName}</h2>
                <p className="portal-card-desc">الدروس، الفيديوهات، ملفات PDF، والتمارين مع الحلول.</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* =========================================================================
          LEVEL 5: SUBJECT CONTENT VIEW (الدروس والتمارين المنشورة — لا نظام للفصول)
          ========================================================================= */}
      {selectedSubject && (
        isSecondaryStage ? (
          <section aria-labelledby="active-secondary-subject-title" className="accounting-portal-view">
            {/* Subject Header */}
            <div className="portal-subject-header">
              <div className="portal-subject-info">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                  <span className="portal-card-pill pill-active">
                    {selectedYear || ''} {selectedBranch ? `• ${selectedBranch}` : ''}
                  </span>
                  {selectedTerm && (
                    <span
                      style={{
                        fontSize: '0.78rem',
                        background: 'rgba(245, 158, 11, 0.18)',
                        color: 'var(--color-gold-400)',
                        padding: '0.2rem 0.65rem',
                        borderRadius: 'var(--radius-full)',
                        fontWeight: 700,
                        border: '1px solid var(--border-gold)',
                      }}
                    >
                      {selectedTerm}
                    </span>
                  )}
                  {selectedUnit && (
                    <span
                      style={{
                        fontSize: '0.78rem',
                        background: 'rgba(59, 130, 246, 0.15)',
                        color: '#60a5fa',
                        padding: '0.2rem 0.65rem',
                        borderRadius: 'var(--radius-full)',
                        fontWeight: 700,
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                      }}
                    >
                      {selectedUnit}
                    </span>
                  )}
                </div>

                <h1 id="active-secondary-subject-title" style={{ margin: '0.25rem 0 0.5rem', fontSize: '1.9rem', fontWeight: 900 }}>
                  مادة {selectedSubject}
                </h1>

                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  {!selectedTerm
                    ? `الفصول الثلاثة لمادة ${selectedSubject} — اختر الفصل للاطلاع على الوحدات والدروس`
                    : !selectedUnit
                      ? `${selectedTerm} — اضغط على أي وحدة لعرض فيديوهات دروسها المنشورة`
                      : `${selectedUnit} — فيديوهات الدروس المنشورة مرتبة عمودياً`}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {selectedUnit ? (
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => setSelectedUnit(null)}
                    leftIcon={<ArrowIcon size={15} />}
                  >
                    العودة إلى وحدات الفصل
                  </Button>
                ) : selectedTerm ? (
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => setSelectedTerm(null)}
                    leftIcon={<ArrowIcon size={15} />}
                  >
                    العودة إلى الفصول الثلاثة
                  </Button>
                ) : (
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={resetToSubjects}
                    leftIcon={<ArrowIcon size={15} />}
                  >
                    تغيير المادة
                  </Button>
                )}
              </div>
            </div>

            {/* Loading Indicator */}
            {isLoadingMaterials ? (
              <div className="portal-empty-card" style={{ padding: '3rem' }}>
                <Clock size={36} style={{ color: 'var(--color-gold-400)', margin: '0 auto 1rem' }} />
                <h3 style={{ margin: 0 }}>جاري تحميل محتوى مادة {selectedSubject}...</h3>
              </div>
            ) : (
              <>
                {/* =====================================================================
                    1. THREE TERMS ARRANGED VERTICALLY (الفصول الثلاثة مرتبة عموديًا)
                    ===================================================================== */}
                {!selectedTerm && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
                    {['الفصل الأول', 'الفصل الثاني', 'الفصل الثالث'].map((termName, idx) => {
                      const termMaterials = subjectMaterials.filter(
                        (m) => m.term === termName || (!m.term && termName === 'الفصل الأول')
                      );

                      return (
                        <button
                          key={termName}
                          type="button"
                          onClick={() => {
                            setSelectedTerm(termName);
                            setSelectedUnit(null);
                          }}
                          className="portal-card-btn hover-lift"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '1.5rem 1.75rem',
                            textAlign: 'right',
                            width: '100%',
                            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.04), rgba(245, 158, 11, 0.05))',
                            border: '1.5px solid var(--border-gold)',
                            borderRadius: 'var(--radius-xl)',
                            cursor: 'pointer',
                            gap: '1.25rem',
                            transition: 'all var(--transition-normal)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                            <div
                              className="portal-card-icon-wrap"
                              style={{
                                width: 56,
                                height: 56,
                                background: 'rgba(245, 158, 11, 0.18)',
                                color: 'var(--color-gold-400)',
                                borderRadius: 'var(--radius-lg)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.3rem',
                                fontWeight: 900,
                                flexShrink: 0,
                                border: '1px solid var(--border-gold)',
                              }}
                            >
                              {idx + 1}
                            </div>

                            <div>
                              <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.4rem', fontWeight: 900, color: '#fff' }}>
                                {termName}
                              </h2>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                                {termMaterials.length > 0 ? (
                                  <span
                                    style={{
                                      fontSize: '0.875rem',
                                      color: '#34d399',
                                      fontWeight: 700,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.45rem',
                                    }}
                                  >
                                    <span
                                      style={{
                                        width: 8,
                                        height: 8,
                                        borderRadius: '50%',
                                        background: '#10b981',
                                        display: 'inline-block',
                                        boxShadow: '0 0 8px rgba(16, 185, 129, 0.6)',
                                      }}
                                    />
                                    المحتوى متاح الآن
                                  </span>
                                ) : (
                                  <span
                                    style={{
                                      fontSize: '0.875rem',
                                      color: 'var(--text-muted)',
                                      fontWeight: 600,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '0.45rem',
                                    }}
                                  >
                                    <span
                                      style={{
                                        width: 7,
                                        height: 7,
                                        borderRadius: '50%',
                                        background: 'rgba(255, 255, 255, 0.35)',
                                        display: 'inline-block',
                                      }}
                                    />
                                    المحتوى سيتوفر لاحقاً
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              color: 'var(--color-gold-400)',
                              fontWeight: 800,
                              fontSize: '0.9rem',
                            }}
                          >
                            <span>عرض الوحدات</span>
                            <ArrowIcon size={18} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* =====================================================================
                    2. UNITS OF THE TERM (عند اختيار الفصل، تظهر وحداته وخيار التسجيل)
                    ===================================================================== */}
                {selectedTerm && !selectedUnit && (() => {
                  const termMaterials = subjectMaterials.filter(
                    (m) => m.term === selectedTerm || (!m.term && selectedTerm === 'الفصل الأول')
                  );
                  const uniqueUnits = Array.from(
                    new Set(termMaterials.map((m) => (m.unit || m.unitOrLesson || '').trim()))
                  ).filter(Boolean);

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
                      {/* خيار التسجيل والاشتراك بعد اختيار الفصل الدراسي */}
                      <div
                        className="portal-registration-banner hover-lift"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '1.25rem 1.75rem',
                          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(16, 185, 129, 0.08))',
                          border: '1.5px solid var(--border-gold)',
                          borderRadius: 'var(--radius-xl)',
                          gap: '1rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <div
                            style={{
                              width: 50,
                              height: 50,
                              borderRadius: 'var(--radius-lg)',
                              background: 'rgba(245, 158, 11, 0.2)',
                              color: 'var(--color-gold-400)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              border: '1px solid var(--border-gold)',
                              flexShrink: 0,
                            }}
                          >
                            <Sparkles size={26} />
                          </div>
                          <div>
                            <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.2rem', fontWeight: 800, color: '#fff' }}>
                              التسجيل والاشتراك في {selectedTerm}
                            </h3>
                            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                              سجّل بياناتك للاشتراك ومتابعة دروس ووحدات مادة {selectedSubject}
                            </p>
                          </div>
                        </div>

                        <Button
                          variant="gold"
                          size="md"
                          onClick={() => {
                            setRegistrationMaterial(null);
                            setIsTermRegistrationModalOpen(true);
                          }}
                          leftIcon={<Check size={18} />}
                        >
                          التسجيل والاشتراك
                        </Button>
                      </div>

                      {uniqueUnits.length === 0 ? (
                        <div className="portal-empty-card" style={{ padding: '3rem' }}>
                          <FileCheck size={44} style={{ color: 'var(--color-gold-400)', margin: '0 auto 1rem' }} />
                          <h3 style={{ margin: '0 0 0.5rem', fontWeight: 900, fontSize: '1.35rem' }}>
                            لا توجد وحدات منشورة في {selectedTerm} حالياً
                          </h3>
                          <p style={{ color: 'var(--text-secondary)', margin: '0 auto 1.5rem', maxWidth: 460, lineHeight: 1.6 }}>
                            لم يقم الأستاذ بنشر أي محتوى في {selectedTerm} بعد. ستظهر الوحدات والدروس تلقائياً فور قيام الأستاذ بنشرها.
                          </p>
                          <Button
                            variant="glass"
                            size="md"
                            onClick={() => setSelectedTerm(null)}
                            leftIcon={<ArrowIcon size={16} />}
                          >
                            العودة لاختيار فصل آخر
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                              الوحدات المنشورة في {selectedTerm} ({uniqueUnits.length})
                            </h2>
                            <span style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                              اضغط على الوحدة لعرض وتشغيل فيديوهات دروسها
                            </span>
                          </div>

                          {uniqueUnits.map((unitName, uIdx) => {
                            const unitMaterials = termMaterials.filter(
                              (m) => (m.unit || m.unitOrLesson || '').trim() === unitName
                            );
                            const videoCount = unitMaterials.filter((m) => m.type === 'video').length;
                            const pdfCount = unitMaterials.filter((m) => m.type === 'pdf').length;

                            return (
                              <button
                                key={unitName}
                                type="button"
                                onClick={() => setSelectedUnit(unitName)}
                                className="portal-card-btn hover-lift"
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '1.25rem 1.5rem',
                                  textAlign: 'right',
                                  width: '100%',
                                  background: 'rgba(255, 255, 255, 0.03)',
                                  border: '1px solid var(--border-subtle)',
                                  borderRadius: 'var(--radius-lg)',
                                  cursor: 'pointer',
                                  gap: '1rem',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                  <div
                                    style={{
                                      width: 44,
                                      height: 44,
                                      borderRadius: 'var(--radius-md)',
                                      background: 'rgba(245, 158, 11, 0.14)',
                                      color: 'var(--color-gold-400)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontWeight: 800,
                                      flexShrink: 0,
                                      border: '1px solid var(--border-gold)',
                                    }}
                                  >
                                    {uIdx + 1}
                                  </div>
                                  <div>
                                    <h3 style={{ margin: '0 0 0.3rem', fontSize: '1.15rem', fontWeight: 800, color: '#fff' }}>
                                      {unitName}
                                    </h3>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                      <span style={{ color: 'var(--color-gold-400)', fontWeight: 700 }}>
                                        {videoCount} {videoCount === 1 ? 'فيديو' : 'فيديوهات'}
                                      </span>
                                      {pdfCount > 0 && (
                                        <>
                                          <span>•</span>
                                          <span>{pdfCount} ملف PDF</span>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-gold-400)', fontWeight: 700, fontSize: '0.85rem' }}>
                                  <span>عرض الدروس</span>
                                  <ArrowIcon size={16} />
                                </div>
                              </button>
                            );
                          })}
                        </>
                      )}
                    </div>
                  );
                })()}

                {/* =========================================================================
                    3. LESSON VIDEOS ARRANGED VERTICALLY (فيديوهات دروسها مرتبة عموديًا مع إمكانية تشغيلها)
                    ========================================================================= */}
                {selectedTerm && selectedUnit && (() => {
                  const unitMaterials = subjectMaterials.filter(
                    (m) =>
                      (m.term === selectedTerm || (!m.term && selectedTerm === 'الفصل الأول')) &&
                      (m.unit || m.unitOrLesson || '').trim() === selectedUnit.trim()
                  );

                  if (unitMaterials.length === 0) {
                    return (
                      <div className="portal-empty-card" style={{ marginTop: '1.5rem', padding: '3rem' }}>
                        <FileCheck size={44} style={{ color: 'var(--color-gold-400)', margin: '0 auto 1rem' }} />
                        <h3 style={{ margin: '0 0 0.5rem', fontWeight: 900, fontSize: '1.35rem' }}>
                          لا توجد دروس منشورة في هذه الوحدة حالياً
                        </h3>
                        <Button
                          variant="glass"
                          size="md"
                          onClick={() => setSelectedUnit(null)}
                          leftIcon={<ArrowIcon size={16} />}
                        >
                          العودة إلى وحدات الفصل
                        </Button>
                      </div>
                    );
                  }

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                        <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>
                          فيديوهات ودروس {selectedUnit} ({unitMaterials.length})
                        </h2>
                      </div>

                      {unitMaterials.map((mat) => {
                        const isVideo = mat.type === 'video';
                        const isPaid = Boolean(mat.isPaid);
                        const activeContact =
                          profile?.email ||
                          profile?.phone ||
                          user?.email ||
                          courseEnrollmentService.getActiveStudentContact();
                        const hasUnlockedAccess =
                          !isPaid || courseEnrollmentService.hasAccessToCourse(mat.id, activeContact);
                        const isPendingVerification =
                          isPaid &&
                          !hasUnlockedAccess &&
                          Boolean(activeContact) &&
                          courseEnrollmentService
                            .getEnrollmentsForStudent(activeContact)
                            .some((e) => e.courseId === mat.id && !e.isPaid);

                        const openUnitMaterial = () => {
                          if (isPaid && !hasUnlockedAccess) {
                            setRegistrationMaterial(mat);
                            setIsTermRegistrationModalOpen(true);
                          } else if (isVideo) {
                            setPreviewVideo(mat);
                          } else {
                            setPreviewPdf(mat);
                          }
                        };

                        return (
                          <article
                            key={mat.id}
                            className="portal-material-card hover-lift"
                            style={{
                              display: 'flex',
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '1.25rem',
                              gap: '1.25rem',
                              background: 'rgba(255, 255, 255, 0.03)',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: 'var(--radius-xl)',
                              flexWrap: 'wrap',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: '1 1 320px' }}>
                              {/* Thumbnail / Cover */}
                              <div
                                style={{
                                  width: 140,
                                  height: 85,
                                  borderRadius: 'var(--radius-md)',
                                  overflow: 'hidden',
                                  background: isVideo
                                    ? 'linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(124, 58, 237, 0.2))'
                                    : 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(6, 95, 70, 0.2))',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  position: 'relative',
                                  cursor: 'pointer',
                                  flexShrink: 0,
                                  border: '1px solid var(--border-gold)',
                                }}
                                onClick={openUnitMaterial}
                              >
                                {mat.coverUrl ? (
                                  <img src={mat.coverUrl} alt={mat.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : isVideo ? (
                                  <Video size={28} style={{ color: 'var(--color-gold-400)' }} />
                                ) : (
                                  <FileText size={28} style={{ color: '#34d399' }} />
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
                                  {isPaid && !hasUnlockedAccess ? (
                                    <Lock size={22} style={{ color: 'var(--color-gold-400)' }} />
                                  ) : isVideo ? (
                                    <Play size={24} style={{ color: '#fff', fill: '#fff' }} />
                                  ) : (
                                    <Eye size={24} style={{ color: '#fff' }} />
                                  )}
                                </div>
                              </div>

                              {/* Details */}
                              <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                                  {!isVideo ? (
                                    <span
                                      style={{
                                        fontSize: '0.72rem',
                                        padding: '0.15rem 0.5rem',
                                        borderRadius: 'var(--radius-sm)',
                                        fontWeight: 700,
                                        background: 'rgba(16, 185, 129, 0.18)',
                                        color: '#34d399',
                                        border: '1px solid rgba(16, 185, 129, 0.3)',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.25rem',
                                      }}
                                    >
                                      <FileText size={11} />
                                      <span>ملف PDF</span>
                                    </span>
                                  ) : (
                                    <span
                                      style={{
                                        fontSize: '0.72rem',
                                        padding: '0.15rem 0.5rem',
                                        borderRadius: 'var(--radius-sm)',
                                        fontWeight: 700,
                                        background: 'rgba(245, 158, 11, 0.18)',
                                        color: 'var(--color-gold-400)',
                                        border: '1px solid var(--border-gold)',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '0.25rem',
                                      }}
                                    >
                                      <Video size={11} />
                                      <span>فيديو تعليمي</span>
                                    </span>
                                  )}

                                  {mat.isPaid && (
                                    <span
                                      style={{
                                        fontSize: '0.72rem',
                                        padding: '0.15rem 0.5rem',
                                        borderRadius: 'var(--radius-sm)',
                                        fontWeight: 800,
                                        background: hasUnlockedAccess ? 'rgba(16, 185, 129, 0.18)' : 'rgba(245, 158, 11, 0.15)',
                                        color: hasUnlockedAccess ? '#34d399' : 'var(--color-gold-400)',
                                        border: hasUnlockedAccess ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid var(--border-gold)',
                                      }}
                                    >
                                      {hasUnlockedAccess
                                        ? 'دورة مفتوحة'
                                        : isPendingVerification
                                          ? 'قيد مراجعة الدفع'
                                          : `مدفوع ${mat.price ? `(${mat.price.toLocaleString()} دج)` : ''}`}
                                    </span>
                                  )}
                                </div>

                                <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.1rem', fontWeight: 800, color: '#fff' }}>
                                  {mat.lesson || mat.title}
                                </h3>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                    <User size={12} />
                                    <span>{mat.teacherName || 'الأستاذ'}</span>
                                  </span>
                                  {mat.fileSize > 0 && (
                                    <span>{(mat.fileSize / (1024 * 1024)).toFixed(1)} MB</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Action Button */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                              {isPaid && !hasUnlockedAccess ? (
                                <Button
                                  variant="gold"
                                  size="md"
                                  leftIcon={<Lock size={16} />}
                                  onClick={openUnitMaterial}
                                >
                                  {isPendingVerification ? 'قيد التفعيل' : 'سجل للمشاهدة'}
                                </Button>
                              ) : isVideo ? (
                                <Button
                                  variant="gold"
                                  size="md"
                                  leftIcon={<Play size={16} />}
                                  onClick={openUnitMaterial}
                                >
                                  تشغيل الدرس
                                </Button>
                              ) : (
                                <Button
                                  variant="glass"
                                  size="md"
                                  leftIcon={<Eye size={16} />}
                                  onClick={openUnitMaterial}
                                >
                                  فتح ملف PDF
                                </Button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  );
                })()}
              </>
            )}
          </section>
        ) : (
          <section aria-labelledby="active-subject-title">
            {/* Subject Header */}
            <div className="portal-subject-header">
              <div className="portal-subject-info">
                <span className="portal-card-pill pill-active" style={{ marginBottom: '0.5rem' }}>
                  {selectedYear || ''} • {selectedBranch}
                </span>
                <h1 id="active-subject-title" style={{ margin: '0.25rem 0 0.5rem', fontSize: '2rem', fontWeight: 900 }}>
                  مادة {selectedSubject}
                </h1>
                <div className="portal-subject-meta">
                  <span>
                    <strong>المحتوى المنشور:</strong> {subjectMaterials.length} مادة تعليمية
                  </span>
                  {matchingOffers.length > 0 && (
                    <>
                      <span>•</span>
                      <span style={{ color: 'var(--color-gold-400)', fontWeight: 700 }}>
                        {matchingOffers.length} عرض مفتوح متوفر
                      </span>
                    </>
                  )}
                </div>
              </div>

              <Button variant="glass" size="sm" onClick={resetToSubjects} leftIcon={<ArrowIcon size={16} />}>
                تغيير المادة
              </Button>
            </div>

            {/* =====================================================================
              OPEN OFFERS (العروض المفتوحة للأستاذ)
              ===================================================================== */}
            {matchingOffers.length > 0 && (
              <div style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <Sparkles size={20} color="var(--color-gold-400)" />
                  <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 900, color: 'var(--color-gold-400)' }}>
                    العروض التعليمية المتاحة لهذه المادة
                  </h2>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
                  {matchingOffers.map((offer) => (
                    <div
                      key={offer.id}
                      className="portal-offer-box"
                      style={{ margin: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                    >
                      <div>
                        {offer.coverUrl && (
                          <div style={{ width: '100%', height: 180, borderRadius: 'var(--radius-lg)', overflow: 'hidden', marginBottom: '1rem' }}>
                            <img
                              src={offer.coverUrl}
                              alt={offer.title}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                          <span className="portal-offer-badge">
                            <Sparkles size={13} />
                            <span>عرض مفتوح</span>
                          </span>
                          {offer.price !== undefined && offer.price > 0 && (
                            <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--color-gold-400)' }}>
                              {offer.price.toLocaleString()} دج
                            </span>
                          )}
                        </div>

                        <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', fontWeight: 900, color: '#fff' }}>
                          {offer.title}
                        </h3>

                        <p style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                          {offer.description}
                        </p>
                      </div>

                      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <User size={13} />
                          <span>{offer.teacherName || 'أستاذ المادة'}</span>
                        </span>

                        {offer.attachmentUrl && (
                          <Button
                            variant="gold"
                            size="sm"
                            leftIcon={offer.attachmentType === 'video' ? <Play size={14} fill="currentColor" /> : <Eye size={14} />}
                            onClick={() => {
                              const offerAsMaterial: TeacherMaterial = {
                                id: '',
                                title: offer.title,
                                type: offer.attachmentType === 'video' ? 'video' : 'pdf',
                                category: 'lesson',
                                branch: selectedBranch || '',
                                subjectName: selectedSubject || '',
                                unitOrLesson: offer.title,
                                description: offer.description,
                                fileUrl: offer.attachmentUrl!,
                                storageKey: '',
                                fileName: offer.attachmentName || offer.title,
                                fileSize: 0,
                                fileMimeType: offer.attachmentType === 'video' ? 'video/mp4' : 'application/pdf',
                                teacherId: offer.teacherId || '',
                                teacherName: offer.teacherName || 'أستاذ المادة',
                                createdAt: offer.createdAt,
                                updatedAt: offer.updatedAt,
                              };
                              if (offer.attachmentType === 'video') {
                                setPreviewVideo(offerAsMaterial);
                              } else {
                                setPreviewPdf(offerAsMaterial);
                              }
                            }}
                          >
                            {offer.attachmentType === 'video' ? 'مشاهدة الفيديو' : 'معاينة الملف'}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* =====================================================================
              TABS: LESSONS (دروس) vs EXERCISES (تمارين) — لا نظام للفصول
              ===================================================================== */}
            <div className="portal-tabs-bar" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'lessons'}
                className={`portal-tab-btn ${activeTab === 'lessons' ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveTab('lessons');
                  setMediaFilter('all');
                }}
              >
                <Video size={18} />
                <span>الدروس (فيديوهات + PDF)</span>
                <span className="tab-count-badge">
                  {subjectMaterials.filter((m) => m.category === 'lesson').length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'exercises'}
                className={`portal-tab-btn ${activeTab === 'exercises' ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveTab('exercises');
                  setMediaFilter('all');
                }}
              >
                <Award size={18} />
                <span>التمارين (فيديوهات التمارين + PDF التمارين)</span>
                <span className="tab-count-badge">
                  {subjectMaterials.filter((m) => m.category === 'exercise').length}
                </span>
              </button>
            </div>

            {/* MEDIA SUB-FILTER (الكل / فيديوهات فقط / PDF فقط) */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 700, marginInlineEnd: '0.25rem' }}>
                نوع المحتوى:
              </span>
              <button
                type="button"
                className={`portal-playlist-chip ${mediaFilter === 'all' ? 'is-active' : ''}`}
                onClick={() => setMediaFilter('all')}
              >
                الكل
              </button>
              <button
                type="button"
                className={`portal-playlist-chip ${mediaFilter === 'video' ? 'is-active' : ''}`}
                onClick={() => setMediaFilter('video')}
              >
                <Video size={13} style={{ display: 'inline', marginInlineEnd: 4 }} />
                <span>فيديوهات {activeTab === 'lessons' ? 'الدروس' : 'التمارين'}</span>
              </button>
              <button
                type="button"
                className={`portal-playlist-chip ${mediaFilter === 'pdf' ? 'is-active' : ''}`}
                onClick={() => setMediaFilter('pdf')}
              >
                <FileText size={13} style={{ display: 'inline', marginInlineEnd: 4 }} />
                <span>ملفات PDF {activeTab === 'lessons' ? 'الدروس' : 'التمارين'}</span>
              </button>
            </div>

            {/* PLAYLIST FILTER (قوائم التشغيل) */}
            {matchingPlaylists.length > 0 && (
              <div className="portal-playlist-bar" aria-label="تصفية حسب قائمة التشغيل (Playlist)">
                <button
                  type="button"
                  className={`portal-playlist-chip ${selectedPlaylistId === 'ALL' ? 'is-active' : ''}`}
                  onClick={() => setSelectedPlaylistId('ALL')}
                >
                  جميع القوائم
                </button>
                {matchingPlaylists.map((pl) => (
                  <button
                    key={pl.id}
                    type="button"
                    className={`portal-playlist-chip ${selectedPlaylistId === pl.id ? 'is-active' : ''}`}
                    onClick={() => setSelectedPlaylistId(pl.id)}
                  >
                    <Layers size={13} style={{ display: 'inline', marginInlineEnd: 4 }} />
                    <span>{pl.name}</span>
                  </button>
                ))}
              </div>
            )}

            {/* MATERIALS GRID (VIDEOS & PDFS) */}
            {isLoadingMaterials ? (
              <div className="portal-empty-card" style={{ padding: '3rem' }}>
                <Clock size={36} style={{ color: 'var(--color-gold-400)', margin: '0 auto 1rem' }} />
                <h3 style={{ margin: 0 }}>جاري تحميل محتوى مادة {selectedSubject}...</h3>
              </div>
            ) : displayedMaterials.length === 0 ? (
              <div className="portal-empty-card">
                <FileCheck size={44} style={{ color: 'var(--color-gold-400)', margin: '0 auto 1rem' }} />
                <h3 style={{ margin: '0 0 0.5rem', fontWeight: 900, fontSize: '1.35rem' }}>
                  لا يوجد محتوى منشور حالياً
                </h3>
                <p style={{ color: 'var(--text-secondary)', margin: '0 auto 1.5rem', maxWidth: 440, lineHeight: 1.6 }}>
                  لم يقم أستاذ المادة بنشر محتوى في هذا القسم بعد. يمكنك متابعة الأقسام الأخرى أو مراجعة المواد المتبقية.
                </p>
                {activeTab === 'lessons' ? (
                  <Button variant="gold" size="md" onClick={() => setActiveTab('exercises')}>
                    الانتقال إلى التمارين
                  </Button>
                ) : (
                  <Button variant="gold" size="md" onClick={() => setActiveTab('lessons')}>
                    الانتقال إلى الدروس
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="portal-materials-grid">
                  {paginatedMaterials.map((mat) => {
                    const isVideo = mat.type === 'video';
                    const isPaid = Boolean(mat.isPaid);
                    const activeContact =
                      profile?.email ||
                      profile?.phone ||
                      user?.email ||
                      courseEnrollmentService.getActiveStudentContact();
                    const hasUnlockedAccess =
                      !isPaid || courseEnrollmentService.hasAccessToCourse(mat.id, activeContact);
                    const isPendingVerification =
                      isPaid &&
                      !hasUnlockedAccess &&
                      activeContact &&
                      courseEnrollmentService
                        .getEnrollmentsForStudent(activeContact)
                        .some((e) => e.courseId === mat.id && !e.isPaid);

                    return (
                      <article key={mat.id} className="portal-material-card">
                        {/* Cover Thumbnail */}
                        <div
                          className="portal-material-cover"
                          onClick={() => {
                            if (isPaid && !hasUnlockedAccess) {
                              setRegistrationMaterial(mat);
                              setIsTermRegistrationModalOpen(true);
                            } else if (isVideo) {
                              setPreviewVideo(mat);
                            } else {
                              setPreviewPdf(mat);
                            }
                          }}
                          title={
                            isPaid && !hasUnlockedAccess
                              ? `اضغط للتسجيل في دورة: ${mat.title}`
                              : isVideo
                                ? `اضغط لمشاهدة فيديو: ${mat.title}`
                                : `اضغط لمعاينة ملف: ${mat.title}`
                          }
                        >
                          {mat.coverUrl ? (
                            <img src={mat.coverUrl} alt={mat.title} loading="lazy" />
                          ) : (
                            <div
                              style={{
                                width: '100%',
                                height: '100%',
                                background: isVideo
                                  ? 'linear-gradient(135deg, #1e1b4b, #31104b)'
                                  : 'linear-gradient(135deg, #451a03, #78350f)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#fff',
                              }}
                            >
                              {isVideo ? <Video size={48} /> : <FileText size={48} />}
                            </div>
                          )}

                          {/* Video Play / PDF Overlay / Lock Overlay positioned at the Bottom */}
                          {isPaid && !hasUnlockedAccess ? (
                            <div className="portal-material-lock-bottom">
                              <div className="portal-lock-bottom-pill">
                                <div className="portal-lock-icon-circle">
                                  <Lock size={15} />
                                </div>
                                <span className="portal-lock-text">
                                  {isPendingVerification
                                    ? 'قيد مراجعة الدفع والتفعيل'
                                    : `محتوى مدفوع • ${(mat.price || 2000).toLocaleString('ar-DZ')} دج`}
                                </span>
                              </div>
                              <span className="portal-lock-action-btn">
                                {isPendingVerification ? 'متابعة' : 'سجل الآن'}
                              </span>
                            </div>
                          ) : isVideo ? (
                            <div className="portal-material-hover-play">
                              <div className="portal-play-icon-badge">
                                <Play size={24} fill="#000" />
                              </div>
                            </div>
                          ) : (
                            <div className="portal-material-hover-play">
                              <div className="portal-play-icon-badge" style={{ background: '#fff', color: '#b45309' }}>
                                <Eye size={24} />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Card Content Body */}
                        <div className="portal-material-body">
                          <div className="portal-material-tags">
                            <span
                              style={{
                                padding: '0.2rem 0.6rem',
                                borderRadius: 'var(--radius-full)',
                                fontSize: '0.725rem',
                                fontWeight: 800,
                                background: isVideo ? 'rgba(124, 58, 237, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                                color: isVideo ? 'var(--color-primary-300)' : 'var(--color-gold-400)',
                                border: isVideo ? '1px solid rgba(124, 58, 237, 0.3)' : '1px solid var(--border-gold)',
                              }}
                            >
                              {isVideo ? 'فيديو' : 'وثيقة PDF'}
                            </span>

                            {/* Paid / Free / Unlocked Status Badge */}
                            {isPaid ? (
                              hasUnlockedAccess ? (
                                <span
                                  style={{
                                    padding: '0.2rem 0.65rem',
                                    borderRadius: 'var(--radius-full)',
                                    fontSize: '0.725rem',
                                    fontWeight: 800,
                                    background: 'rgba(16, 185, 129, 0.18)',
                                    color: '#34d399',
                                    border: '1px solid rgba(16, 185, 129, 0.35)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.25rem',
                                  }}
                                >
                                  <Check size={12} strokeWidth={3} />
                                  <span>دورة مفتوحة ومؤكدة</span>
                                </span>
                              ) : (
                                <span
                                  style={{
                                    padding: '0.2rem 0.65rem',
                                    borderRadius: 'var(--radius-full)',
                                    fontSize: '0.725rem',
                                    fontWeight: 800,
                                    background: isPendingVerification ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.15)',
                                    color: 'var(--color-gold-400)',
                                    border: '1px solid var(--border-gold)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.25rem',
                                  }}
                                >
                                  <Lock size={11} />
                                  <span>
                                    {isPendingVerification
                                      ? 'قيد مراجعة الدفع'
                                      : `دورة مدفوعة (${(mat.price || 2000).toLocaleString('ar-DZ')} دج)`}
                                  </span>
                                </span>
                              )
                            ) : (
                              <span
                                style={{
                                  padding: '0.2rem 0.55rem',
                                  borderRadius: 'var(--radius-full)',
                                  fontSize: '0.725rem',
                                  fontWeight: 700,
                                  background: 'rgba(16, 185, 129, 0.1)',
                                  color: '#34d399',
                                  border: '1px solid rgba(16, 185, 129, 0.2)',
                                }}
                              >
                                محتوى مجاني
                              </span>
                            )}

                            {(mat.playlist || mat.unitOrLesson) && (
                              <span className="portal-material-playlist-tag" title={mat.playlist || mat.unitOrLesson}>
                                {mat.playlist || mat.unitOrLesson}
                              </span>
                            )}
                          </div>

                          <h3 className="portal-material-title" title={mat.title}>
                            {mat.title}
                          </h3>

                          {mat.description && (
                            <p className="portal-material-desc">{mat.description}</p>
                          )}

                          <div className="portal-material-footer">
                            <span className="portal-material-teacher">
                              <User size={14} />
                              <span>{mat.teacherName || 'أستاذ المادة'}</span>
                            </span>

                            {isPaid && !hasUnlockedAccess ? (
                              <Button
                                type="button"
                                variant="gold"
                                size="sm"
                                leftIcon={<Lock size={14} />}
                                onClick={() => {
                                  setRegistrationMaterial(mat);
                                  setIsTermRegistrationModalOpen(true);
                                }}
                              >
                                {isPendingVerification ? 'متابعة الطلب' : 'سجل الآن'}
                              </Button>
                            ) : isVideo ? (
                              <Button
                                type="button"
                                variant="gold"
                                size="sm"
                                leftIcon={<Play size={14} fill="currentColor" />}
                                onClick={() => setPreviewVideo(mat)}
                              >
                                مشاهدة
                              </Button>
                            ) : (
                              <div style={{ display: 'flex', gap: '0.35rem' }}>
                                <Button
                                  type="button"
                                  variant="gold"
                                  size="sm"
                                  leftIcon={<Eye size={14} />}
                                  onClick={() => setPreviewPdf(mat)}
                                  title="عرض المستند المحمي بالعلامة المائية"
                                >
                                  عرض المستند المحمي
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Progressive Loading: Load More Lessons */}
                {displayedMaterials.length > visibleMaterialsCount && (
                  <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
                    <Button
                      type="button"
                      variant="gold"
                      size="md"
                      onClick={() => setVisibleMaterialsCount((prev) => prev + 12)}
                      leftIcon={<Layers size={16} />}
                    >
                      عرض المزيد من المحتوى ({displayedMaterials.length - visibleMaterialsCount} متبقية)
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>
        )
      )}

      {/* =========================================================================
          MEDIA PREVIEW MODALS
          ========================================================================= */}
      {previewVideo && (
        <VideoPlayerModal
          isOpen={true}
          onClose={() => setPreviewVideo(null)}
          material={previewVideo}
        />
      )}

      {previewPdf && (
        <PdfViewerModal
          isOpen={true}
          onClose={() => setPreviewPdf(null)}
          material={previewPdf}
        />
      )}

      {/* Course Registration Modal */}
      <CourseRegistrationModal
        isOpen={isTermRegistrationModalOpen}
        onClose={() => {
          setIsTermRegistrationModalOpen(false);
          setRegistrationMaterial(null);
        }}
        material={registrationMaterial}
        subjectName={selectedSubject || undefined}
        termName={selectedTerm || undefined}
        branchName={selectedBranch || undefined}
        onSuccess={() => setEnrollmentRefreshKey((k) => k + 1)}
      />
    </div>
  );
};
export default StudentPortal;

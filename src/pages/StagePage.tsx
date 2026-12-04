import React, { useEffect } from 'react';
import { StudentPortal, type EducationalStage } from '../components/student/StudentPortal';
import { navigateTo } from '../routes/navigate';

interface StagePageProps {
  stageId?: string;
}

export const StagePage: React.FC<StagePageProps> = ({ stageId }) => {
  // Normalize stage parameter: 'primary' | 'middle' | 'secondary'
  const normalizedStage: EducationalStage = React.useMemo(() => {
    if (!stageId) return 'secondary';
    const lower = stageId.toLowerCase();
    if (lower === 'primary' || lower === 'ابتدائي' || lower.includes('prim')) return 'primary';
    if (lower === 'middle' || lower === 'متوسط' || lower.includes('mid')) return 'middle';
    return 'secondary';
  }, [stageId]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [normalizedStage]);

  return (
    <div className="stage-page-wrapper" style={{ minHeight: '80vh', padding: '1.5rem 1rem 3.5rem' }}>
      <StudentPortal
        initialStage={normalizedStage}
        isStageInternalView={true}
        onNavigateHome={() => navigateTo('/#subjects')}
      />
    </div>
  );
};

export default StagePage;

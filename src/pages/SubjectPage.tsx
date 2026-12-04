import React from 'react';
import { StudentPortal } from '../components/student/StudentPortal';

import { navigateTo } from '../routes/navigate';

interface SubjectPageProps {
  subjectId?: string;
  initialTab?: 'lessons' | 'exercises';
}

export const SubjectPage: React.FC<SubjectPageProps> = ({ subjectId }) => {
  return (
    <div className="container" style={{ minHeight: '80vh', padding: '1.5rem 1rem 3rem' }}>
      <StudentPortal
        initialSubjectId={subjectId}
        isStageInternalView={true}
        onNavigateHome={() => navigateTo('/#subjects')}
      />
    </div>
  );
};

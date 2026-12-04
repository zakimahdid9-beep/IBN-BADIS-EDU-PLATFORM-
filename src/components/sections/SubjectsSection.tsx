import React from 'react';
import { StudentPortal } from '../student/StudentPortal';

export const SubjectsSection: React.FC = () => {
  return (
    <section className="section subjects-section" id="subjects" style={{ padding: '2.5rem 0' }}>
      <StudentPortal isLandingOnly={true} />
    </section>
  );
};

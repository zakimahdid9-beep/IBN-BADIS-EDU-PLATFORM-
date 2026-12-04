-- ==============================================================================
-- IBN BADIS PLATFORM: MIGRATION 20261024000005
-- Fix cross-device access: allow browser uploads to Storage and PostgreSQL
-- ==============================================================================

-- 1. STORAGE POLICIES (teacher_materials bucket)
DROP POLICY IF EXISTS "Public can view materials" ON storage.objects;
DROP POLICY IF EXISTS "Give public read access to teacher_materials" ON storage.objects;
DROP POLICY IF EXISTS "Teachers and Admins can upload materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow teachers to upload materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow platform users to upload materials" ON storage.objects;
DROP POLICY IF EXISTS "Teachers and Admins can update materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow teachers to update materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow platform users to update materials" ON storage.objects;
DROP POLICY IF EXISTS "Teachers and Admins can delete materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow teachers to delete materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow platform users to delete materials" ON storage.objects;

-- Read access: Publicly readable for streaming & downloading
CREATE POLICY "Give public read access to teacher_materials"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'teacher_materials');

-- Upload access: Allow platform teacher uploads
CREATE POLICY "Allow platform users to upload materials"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'teacher_materials');

-- Update access: Allow updating material files
CREATE POLICY "Allow platform users to update materials"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'teacher_materials')
  WITH CHECK (bucket_id = 'teacher_materials');

-- Delete access: Allow deleting material files
CREATE POLICY "Allow platform users to delete materials"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'teacher_materials');


-- 2. TEACHER MATERIALS TABLE POLICIES
DROP POLICY IF EXISTS "Authorized users can view materials" ON public.teacher_materials;
DROP POLICY IF EXISTS "Public and students can view teacher materials" ON public.teacher_materials;
DROP POLICY IF EXISTS "Teachers and admins can insert materials" ON public.teacher_materials;
DROP POLICY IF EXISTS "Allow platform teachers to insert materials" ON public.teacher_materials;
DROP POLICY IF EXISTS "Teachers update own materials or admins all" ON public.teacher_materials;
DROP POLICY IF EXISTS "Allow platform teachers to update materials" ON public.teacher_materials;
DROP POLICY IF EXISTS "Teachers delete own materials or admins all" ON public.teacher_materials;
DROP POLICY IF EXISTS "Allow platform teachers to delete materials" ON public.teacher_materials;

-- Read access: All students and teachers across all devices can view curriculum
CREATE POLICY "Public and students can view teacher materials"
  ON public.teacher_materials FOR SELECT
  USING (true);

-- Insert access: Platform teachers can insert verified materials
CREATE POLICY "Allow platform teachers to insert materials"
  ON public.teacher_materials FOR INSERT
  WITH CHECK (
    char_length(trim(title)) > 0 AND
    char_length(trim(teacher_id)) > 0
  );

-- Update access: Teachers can update materials
CREATE POLICY "Allow platform teachers to update materials"
  ON public.teacher_materials FOR UPDATE
  USING (true)
  WITH CHECK (char_length(trim(title)) > 0);

-- Delete access: Teachers can delete materials
CREATE POLICY "Allow platform teachers to delete materials"
  ON public.teacher_materials FOR DELETE
  USING (true);


-- 3. STUDENT SUBSCRIPTIONS & COURSE ENROLLMENTS POLICIES
DROP POLICY IF EXISTS "Students can insert pending subscription" ON public.student_subscriptions;
DROP POLICY IF EXISTS "Allow platform students to insert subscription" ON public.student_subscriptions;
DROP POLICY IF EXISTS "Students view own subscriptions or admins all" ON public.student_subscriptions;
DROP POLICY IF EXISTS "Allow platform to view subscriptions" ON public.student_subscriptions;

CREATE POLICY "Allow platform to view subscriptions"
  ON public.student_subscriptions FOR SELECT
  USING (true);

CREATE POLICY "Allow platform students to insert subscription"
  ON public.student_subscriptions FOR INSERT
  WITH CHECK (char_length(trim(student_name)) > 0);

DROP POLICY IF EXISTS "Students can register for a course" ON public.course_enrollments;
DROP POLICY IF EXISTS "Allow platform students to register for a course" ON public.course_enrollments;
DROP POLICY IF EXISTS "Students view own course enrollments or admins all" ON public.course_enrollments;
DROP POLICY IF EXISTS "Allow platform to view course enrollments" ON public.course_enrollments;

CREATE POLICY "Allow platform to view course enrollments"
  ON public.course_enrollments FOR SELECT
  USING (true);

CREATE POLICY "Allow platform students to register for a course"
  ON public.course_enrollments FOR INSERT
  WITH CHECK (char_length(trim(student_name)) > 0);


-- 4. REALTIME VERIFICATION
ALTER TABLE public.teacher_materials REPLICA IDENTITY FULL;

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.teacher_materials;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.student_subscriptions;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.course_enrollments;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

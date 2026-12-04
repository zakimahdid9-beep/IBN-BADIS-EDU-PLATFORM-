-- Add UPDATE policy on storage.objects for upsert support and refine functions
CREATE OR REPLACE FUNCTION public.is_teacher()
RETURNS BOOLEAN AS $$
BEGIN
  IF (auth.role() = 'service_role') THEN
    RETURN true;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('teacher', 'admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP POLICY IF EXISTS "Teachers and Admins can upload materials" ON storage.objects;
CREATE POLICY "Teachers and Admins can upload materials"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'teacher_materials' AND (
      public.is_admin() OR public.is_teacher()
    )
  );

DROP POLICY IF EXISTS "Teachers and Admins can update materials" ON storage.objects;
CREATE POLICY "Teachers and Admins can update materials"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'teacher_materials' AND (
      public.is_admin() OR public.is_teacher()
    )
  )
  WITH CHECK (
    bucket_id = 'teacher_materials' AND (
      public.is_admin() OR public.is_teacher()
    )
  );

DROP POLICY IF EXISTS "Teachers and Admins can delete materials" ON storage.objects;
CREATE POLICY "Teachers and Admins can delete materials"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'teacher_materials' AND (
      public.is_admin() OR public.is_teacher()
    )
  );

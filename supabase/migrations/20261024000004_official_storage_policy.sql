-- Official Supabase Storage policies for teacher_materials
DROP POLICY IF EXISTS "Public can view materials" ON storage.objects;
DROP POLICY IF EXISTS "Give public read access to teacher_materials" ON storage.objects;
CREATE POLICY "Give public read access to teacher_materials"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'teacher_materials');

DROP POLICY IF EXISTS "Teachers and Admins can upload materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow teachers to upload materials" ON storage.objects;
CREATE POLICY "Allow teachers to upload materials"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'teacher_materials' 
    AND (
      (auth.role() = 'service_role') OR
      EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE profiles.id = (select auth.uid()) 
        AND profiles.role IN ('teacher', 'admin')
      )
    )
  );

DROP POLICY IF EXISTS "Teachers and Admins can update materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow teachers to update materials" ON storage.objects;
CREATE POLICY "Allow teachers to update materials"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'teacher_materials'
    AND (
      (auth.role() = 'service_role') OR
      EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE profiles.id = (select auth.uid()) 
        AND profiles.role IN ('teacher', 'admin')
      )
    )
  )
  WITH CHECK (
    bucket_id = 'teacher_materials'
    AND (
      (auth.role() = 'service_role') OR
      EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE profiles.id = (select auth.uid()) 
        AND profiles.role IN ('teacher', 'admin')
      )
    )
  );

DROP POLICY IF EXISTS "Teachers and Admins can delete materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow teachers to delete materials" ON storage.objects;
CREATE POLICY "Allow teachers to delete materials"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'teacher_materials'
    AND (
      (auth.role() = 'service_role') OR
      EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE profiles.id = (select auth.uid()) 
        AND profiles.role IN ('teacher', 'admin')
      )
    )
  );

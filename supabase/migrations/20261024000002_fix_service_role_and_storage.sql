-- Fix is_admin to recognize service_role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  IF (auth.role() = 'service_role') THEN
    RETURN true;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update storage policy to handle flexible folder depth
DROP POLICY IF EXISTS "Teachers and Admins can upload materials" ON storage.objects;
CREATE POLICY "Teachers and Admins can upload materials"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'teacher_materials' AND (
      public.is_admin() OR (
        public.is_teacher() AND (
          (storage.foldername(name))[1] = auth.uid()::text OR
          (storage.foldername(name))[2] = auth.uid()::text
        )
      )
    )
  );

DROP POLICY IF EXISTS "Teachers and Admins can delete materials" ON storage.objects;
CREATE POLICY "Teachers and Admins can delete materials"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'teacher_materials' AND (
      public.is_admin() OR (
        public.is_teacher() AND (
          (storage.foldername(name))[1] = auth.uid()::text OR
          (storage.foldername(name))[2] = auth.uid()::text
        )
      )
    )
  );

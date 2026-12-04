-- ==============================================================================
-- IBN BADIS EDUCATIONAL PLATFORM (منصة جيل ابن باديس التعليمية)
-- COMPLETE PRODUCTION SUPABASE DATABASE SCHEMA & SECURITY POLICIES (PHASE 1 & 2)
-- Architecture: Supabase Auth -> PostgreSQL + Row Level Security (RLS) + Storage + Realtime
-- ==============================================================================

-- 1. PROFILES & ROLES TABLE (التلاميذ، الأساتذة، الإدارة)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  branch TEXT NOT NULL,
  address TEXT DEFAULT '',
  gender TEXT NOT NULL DEFAULT 'boy' CHECK (gender IN ('boy', 'girl')),
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_teacher()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'teacher'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP POLICY IF EXISTS "Users can view own profile or admins all" ON public.profiles;
CREATE POLICY "Users can view own profile or admins all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND (role = 'student' OR public.is_admin()));

DROP POLICY IF EXISTS "Users can update own profile or admins all" ON public.profiles;
CREATE POLICY "Users can update own profile or admins all"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE OR REPLACE FUNCTION public.check_profile_role_update()
RETURNS TRIGGER AS $$
BEGIN
  IF (OLD.role IS DISTINCT FROM NEW.role) AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'غير مصرح: لا يمكن تعديل صلاحيات المستخدم إلا بواسطة الإدارة العليا.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.check_profile_role_update();

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_profiles_updated ON public.profiles;
CREATE TRIGGER on_profiles_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (
    id, first_name, last_name, phone, email, branch, address, gender, role, created_at, updated_at
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'branch', ''),
    COALESCE(NEW.raw_user_meta_data->>'address', ''),
    COALESCE(NEW.raw_user_meta_data->>'gender', 'boy'),
    'student',
    timezone('utc'::text, now()),
    timezone('utc'::text, now())
  )
  ON CONFLICT (id) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    phone = EXCLUDED.phone,
    branch = EXCLUDED.branch,
    address = EXCLUDED.address,
    gender = EXCLUDED.gender,
    updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 2. ACADEMIC TERMS (الفصول الدراسية)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.academic_terms (
  id TEXT PRIMARY KEY,
  term_name_ar TEXT NOT NULL,
  is_current BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.academic_terms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view academic terms" ON public.academic_terms;
CREATE POLICY "Anyone can view academic terms" ON public.academic_terms FOR SELECT USING (true);
DROP POLICY IF EXISTS "Only admins manage academic terms" ON public.academic_terms;
CREATE POLICY "Only admins manage academic terms" ON public.academic_terms FOR ALL USING (public.is_admin());

INSERT INTO public.academic_terms (id, term_name_ar, is_current)
VALUES 
  ('term-1', 'الفصل الأول', true),
  ('term-2', 'الفصل الثاني', false),
  ('term-3', 'الفصل الثالث', false)
ON CONFLICT (id) DO NOTHING;

-- ==============================================================================
-- 3. BRANCH SUBJECTS (الشعب والمواد والأساتذة)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.branch_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_name_ar TEXT NOT NULL,
  subject_name_ar TEXT NOT NULL,
  subject_name_fr TEXT DEFAULT '',
  subject_name_en TEXT DEFAULT '',
  teacher_name_ar TEXT NOT NULL,
  teacher_name_fr TEXT DEFAULT '',
  coefficient INT DEFAULT 1,
  hours_weekly INT DEFAULT 2,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.branch_subjects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view branch subjects" ON public.branch_subjects;
CREATE POLICY "Anyone can view branch subjects" ON public.branch_subjects FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins can manage branch subjects" ON public.branch_subjects;
CREATE POLICY "Admins can manage branch subjects" ON public.branch_subjects FOR ALL USING (public.is_admin());

-- ==============================================================================
-- 4. STUDENT SUBSCRIPTIONS (الاشتراكات الشهرية ودفع بريدي موب / CCP)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.student_subscriptions (
  id TEXT PRIMARY KEY,
  student_name TEXT NOT NULL,
  student_phone TEXT NOT NULL,
  student_email TEXT DEFAULT '',
  branch TEXT NOT NULL,
  month TEXT NOT NULL,
  amount NUMERIC NOT NULL DEFAULT 3500,
  currency TEXT NOT NULL DEFAULT 'دج',
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('paid', 'pending', 'overdue', 'cancelled')),
  payment_method TEXT NOT NULL DEFAULT 'baridimob' CHECK (payment_method IN ('baridimob', 'ccp', 'cash', 'bank_transfer', 'dahabia')),
  receipt_number TEXT DEFAULT '',
  receipt_url TEXT DEFAULT '',
  payment_date TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.student_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_subscriptions_phone ON public.student_subscriptions (student_phone);

DROP POLICY IF EXISTS "Students view own subscriptions or admins all" ON public.student_subscriptions;
CREATE POLICY "Students view own subscriptions or admins all"
  ON public.student_subscriptions FOR SELECT
  USING (
    public.is_admin() OR
    student_phone = (SELECT phone FROM public.profiles WHERE id = auth.uid()) OR
    student_email = (SELECT email FROM public.profiles WHERE id = auth.uid())
  );

DROP POLICY IF EXISTS "Students can insert pending subscription" ON public.student_subscriptions;
CREATE POLICY "Students can insert pending subscription"
  ON public.student_subscriptions FOR INSERT
  WITH CHECK (
    public.is_admin() OR (
      payment_status = 'pending' AND (
        student_phone = (SELECT phone FROM public.profiles WHERE id = auth.uid()) OR
        student_email = (SELECT email FROM public.profiles WHERE id = auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "Only admins can update or delete subscriptions" ON public.student_subscriptions;
CREATE POLICY "Only admins can update or delete subscriptions"
  ON public.student_subscriptions FOR ALL
  USING (public.is_admin());

DROP TRIGGER IF EXISTS on_student_subscriptions_updated ON public.student_subscriptions;
CREATE TRIGGER on_student_subscriptions_updated
  BEFORE UPDATE ON public.student_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ==============================================================================
-- 5. COURSE ENROLLMENTS (تسجيلات الدورات الفردية)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.course_enrollments (
  id TEXT PRIMARY KEY,
  first_name TEXT DEFAULT '',
  last_name TEXT DEFAULT '',
  student_name TEXT NOT NULL,
  gender TEXT DEFAULT 'male' CHECK (gender IN ('male', 'female', 'boy', 'girl')),
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  branch TEXT NOT NULL,
  course_id TEXT NOT NULL,
  course_title TEXT NOT NULL,
  course_type TEXT NOT NULL CHECK (course_type IN ('video', 'pdf')),
  teacher_name TEXT DEFAULT '',
  subject_name TEXT DEFAULT '',
  amount NUMERIC NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'دج',
  payment_method TEXT NOT NULL DEFAULT 'baridimob' CHECK (payment_method IN ('baridimob', 'ccp', 'cash', 'dahabia')),
  receipt_number TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  is_paid BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('paid', 'pending', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);
ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own course enrollments or admins all" ON public.course_enrollments;
CREATE POLICY "Students view own course enrollments or admins all"
  ON public.course_enrollments FOR SELECT
  USING (
    public.is_admin() OR
    email = (SELECT email FROM public.profiles WHERE id = auth.uid()) OR
    phone = (SELECT phone FROM public.profiles WHERE id = auth.uid())
  );

DROP POLICY IF EXISTS "Students can register for a course" ON public.course_enrollments;
CREATE POLICY "Students can register for a course"
  ON public.course_enrollments FOR INSERT
  WITH CHECK (
    public.is_admin() OR (
      is_paid = false AND status = 'pending' AND (
        email = (SELECT email FROM public.profiles WHERE id = auth.uid()) OR
        phone = (SELECT phone FROM public.profiles WHERE id = auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "Only admins update or delete course enrollments" ON public.course_enrollments;
CREATE POLICY "Only admins update or delete course enrollments"
  ON public.course_enrollments FOR ALL
  USING (public.is_admin());

DROP TRIGGER IF EXISTS on_course_enrollments_updated ON public.course_enrollments;
CREATE TRIGGER on_course_enrollments_updated
  BEFORE UPDATE ON public.course_enrollments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ==============================================================================
-- 6. TEACHER MATERIALS & LESSONS (الدروس وفيديوهات MP4 وملفات PDF)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.teacher_materials (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('pdf', 'video')),
  category TEXT NOT NULL CHECK (category IN ('lesson', 'exercise')),
  branch TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  unit_or_lesson TEXT NOT NULL,
  playlist TEXT DEFAULT '',
  cover_url TEXT DEFAULT '',
  description TEXT DEFAULT '',
  is_paid BOOLEAN DEFAULT false,
  price NUMERIC DEFAULT 0,
  file_url TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  file_mime_type TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  teacher_name TEXT NOT NULL,
  term TEXT DEFAULT 'الفصل الأول',
  unit TEXT DEFAULT '',
  lesson TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_materials_branch_subject ON public.teacher_materials (branch, subject_name);
CREATE INDEX IF NOT EXISTS idx_materials_teacher ON public.teacher_materials (teacher_id);
CREATE INDEX IF NOT EXISTS idx_materials_category_type ON public.teacher_materials (category, type);
CREATE INDEX IF NOT EXISTS idx_materials_created ON public.teacher_materials (created_at DESC);

ALTER TABLE public.teacher_materials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authorized users can view materials" ON public.teacher_materials;
CREATE POLICY "Authorized users can view materials"
  ON public.teacher_materials FOR SELECT
  USING (
    public.is_admin() OR public.is_teacher() OR (is_paid = false) OR
    (auth.uid() IS NOT NULL AND (
      EXISTS (
        SELECT 1 FROM public.course_enrollments ce
        WHERE ce.course_id = teacher_materials.id 
          AND ce.is_paid = true 
          AND ce.email = (SELECT email FROM public.profiles WHERE id = auth.uid())
      ) OR
      EXISTS (
        SELECT 1 FROM public.student_subscriptions ss
        WHERE ss.payment_status = 'paid'
          AND ss.student_phone = (SELECT phone FROM public.profiles WHERE id = auth.uid())
      )
    ))
  );

DROP POLICY IF EXISTS "Teachers and admins can insert materials" ON public.teacher_materials;
CREATE POLICY "Teachers and admins can insert materials"
  ON public.teacher_materials FOR INSERT
  WITH CHECK (public.is_admin() OR (public.is_teacher() AND teacher_id = auth.uid()::text));

DROP POLICY IF EXISTS "Teachers update own materials or admins all" ON public.teacher_materials;
CREATE POLICY "Teachers update own materials or admins all"
  ON public.teacher_materials FOR UPDATE
  USING (teacher_id = auth.uid()::text OR public.is_admin())
  WITH CHECK (teacher_id = auth.uid()::text OR public.is_admin());

DROP POLICY IF EXISTS "Teachers delete own materials or admins all" ON public.teacher_materials;
CREATE POLICY "Teachers delete own materials or admins all"
  ON public.teacher_materials FOR DELETE
  USING (teacher_id = auth.uid()::text OR public.is_admin());

DROP TRIGGER IF EXISTS on_teacher_materials_updated ON public.teacher_materials;
CREATE TRIGGER on_teacher_materials_updated
  BEFORE UPDATE ON public.teacher_materials
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ==============================================================================
-- 7. REALTIME REPLICATION (تحديث مباشر للدروس والاشتراكات)
-- ==============================================================================
ALTER TABLE public.teacher_materials REPLICA IDENTITY FULL;
ALTER TABLE public.student_subscriptions REPLICA IDENTITY FULL;
ALTER TABLE public.course_enrollments REPLICA IDENTITY FULL;
ALTER TABLE public.branch_subjects REPLICA IDENTITY FULL;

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

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.branch_subjects;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

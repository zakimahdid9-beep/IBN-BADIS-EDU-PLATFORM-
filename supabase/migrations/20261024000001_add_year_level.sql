-- Add year_level to teacher_materials
ALTER TABLE public.teacher_materials ADD COLUMN IF NOT EXISTS year_level TEXT DEFAULT '';

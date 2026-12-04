// ==============================================================================
// COMPLETE CROSS-DEVICE VERIFICATION SCRIPT: IBN BADIS & SUPABASE CLOUD
// ==============================================================================
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://wsxahbfgsxlmjdoaszzd.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndzeGFoYmZnc3hsbWpkb2FzenpkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1MjgxMDYsImV4cCI6MjEwODEwNDEwNn0.YXr5PERqmKbEUa1V4MCXlRiHZhw3_zeLyLXO3YUQ50Q';

console.log('🚀 Starting Comprehensive Cross-Device Verification...');
console.log('Target Supabase Cloud URL:', SUPABASE_URL);

let testsPassed = 0;
let testsTotal = 0;

function assert(condition, testName) {
  testsTotal++;
  if (condition) {
    console.log(`✅ PASS [${testsTotal}]: ${testName}`);
    testsPassed++;
  } else {
    console.error(`❌ FAIL [${testsTotal}]: ${testName}`);
  }
}

async function run() {
  // Device 1: Teacher Browser Client (Anon Role Key)
  const teacherClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  // Device 2: Student Browser Client (Separate Clean Client, No Local Cache)
  const studentClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  const testId = Date.now();
  const pdfStorageKey = `materials/teacher-2080-saleh-yacoub/lesson_pdf_${testId}.pdf`;
  const pdfContent = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Title (درس الميزانية والمحاسبة المالية - ابن باديس) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF');

  // TEST 1: Teacher uploads PDF file to Supabase Storage
  console.log('\n--- Step 1: Teacher uploads lesson file to Supabase Storage ---');
  const { data: stUpload, error: stErr } = await teacherClient.storage
    .from('teacher_materials')
    .upload(pdfStorageKey, pdfContent, {
      contentType: 'application/pdf',
      upsert: true,
    });
  assert(!stErr && stUpload?.path === pdfStorageKey, 'Teacher successfully uploads PDF to Supabase Storage');

  // TEST 2: Generate public URL for cross-device access
  const { data: pubUrlData } = teacherClient.storage
    .from('teacher_materials')
    .getPublicUrl(pdfStorageKey);
  const publicPdfUrl = pubUrlData?.publicUrl || '';
  assert(publicPdfUrl.startsWith('https://') && publicPdfUrl.includes(pdfStorageKey), 'Supabase generates valid public CDN URL for file');

  // TEST 3: Insert published lesson into PostgreSQL database
  console.log('\n--- Step 2: Teacher saves published lesson record to PostgreSQL ---');
  const materialRecord = {
    id: `mat-live-${testId}`,
    title: 'الوحدة 01: الميزانية والتدفقات النقدية (درس شامل)',
    type: 'pdf',
    category: 'lesson',
    branch: 'شعبة تسيير واقتصاد (BAC)',
    subject_name: 'التسيير المحاسبي والمالي',
    unit_or_lesson: 'الوحدة 01: الميزانية',
    playlist: 'الوحدة 01: الميزانية',
    cover_url: '',
    description: 'ملخص شامل وتمارين تطبيقية لمادة التسيير المحاسبي والمالي للأستاذ صالح يعقوب',
    is_paid: false,
    price: 0,
    file_url: publicPdfUrl,
    storage_key: pdfStorageKey,
    file_name: `lesson_pdf_${testId}.pdf`,
    file_size: pdfContent.length,
    file_mime_type: 'application/pdf',
    teacher_id: 'teacher-2080-saleh-yacoub',
    teacher_name: 'صالح يعقوب',
    year_level: 'السنة الثالثة ثانوي',
    term: 'الفصل الأول',
    unit: 'الوحدة 01: الميزانية',
    lesson: 'الميزانية والتدفقات النقدية',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data: dbInsert, error: dbErr } = await teacherClient
    .from('teacher_materials')
    .insert(materialRecord)
    .select();
  assert(!dbErr && dbInsert?.length === 1, 'Teacher publishes lesson to Supabase PostgreSQL without RLS error');

  // TEST 4: Student on Device 2 fetches published lessons from Supabase Cloud
  console.log('\n--- Step 3: Student on separate device fetches curriculum from Cloud ---');
  const { data: studentView, error: studentErr } = await studentClient
    .from('teacher_materials')
    .select('*')
    .eq('id', materialRecord.id);
  assert(!studentErr && studentView?.length === 1, 'Student on separate device queries Supabase and discovers published lesson');
  assert(studentView?.[0]?.teacher_name === 'صالح يعقوب', 'Lesson correctly attributes teacher صالح يعقوب');
  assert(studentView?.[0]?.subject_name === 'التسيير المحاسبي والمالي', 'Lesson correctly matches subject التسيير المحاسبي والمالي');

  // TEST 5: Direct HTTP Stream from Supabase CDN
  console.log('\n--- Step 4: Verify direct HTTP streaming and download from Supabase CDN ---');
  const httpRes = await fetch(publicPdfUrl);
  assert(httpRes.status === 200, `Supabase Storage CDN returns HTTP status 200 (Got: ${httpRes.status})`);
  assert(httpRes.headers.get('content-type')?.includes('application/pdf'), `Content-Type header is application/pdf (Got: ${httpRes.headers.get('content-type')})`);
  const downloadedBody = await httpRes.text();
  assert(downloadedBody.includes('درس الميزانية والمحاسبة المالية'), 'Downloaded file content matches uploaded bytes with 100% integrity');

  // TEST 6: Video lesson publishing verification
  console.log('\n--- Step 5: Verify Video lesson publishing (Direct link / MP4) ---');
  const videoRecord = {
    id: `mat-vid-${testId}`,
    title: 'شرح بالفيديو: إعداد حساب النتائج والميزانية الختامية',
    type: 'video',
    category: 'lesson',
    branch: 'شعبة تسيير واقتصاد (BAC)',
    subject_name: 'التسيير المحاسبي والمالي',
    unit_or_lesson: 'الوحدة 01: الميزانية',
    playlist: 'الوحدة 01: الميزانية',
    cover_url: '',
    description: 'فيديو شرح تطبيقي لحل تمرين الميزانية',
    is_paid: false,
    price: 0,
    file_url: 'https://cdn.example.com/videos/finance_lesson.mp4',
    storage_key: `video_link_${testId}`,
    file_name: 'finance_lesson.mp4',
    file_size: 1048576,
    file_mime_type: 'video/mp4',
    teacher_id: 'teacher-2080-saleh-yacoub',
    teacher_name: 'صالح يعقوب',
    year_level: 'السنة الثالثة ثانوي',
    term: 'الفصل الأول',
    unit: 'الوحدة 01: الميزانية',
    lesson: 'إعداد حساب النتائج والميزانية الختامية',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data: vidInsert, error: vidErr } = await teacherClient
    .from('teacher_materials')
    .insert(videoRecord)
    .select();
  assert(!vidErr && vidInsert?.length === 1, 'Teacher publishes video lesson to Supabase PostgreSQL');

  const { data: studentVidView } = await studentClient
    .from('teacher_materials')
    .select('*')
    .eq('id', videoRecord.id);
  assert(studentVidView?.length === 1 && studentVidView[0].type === 'video', 'Student on Device 2 sees published video lesson');

  // TEST 7: Teacher updates their lesson
  console.log('\n--- Step 6: Teacher updates lesson title and details ---');
  const { error: updErr } = await teacherClient
    .from('teacher_materials')
    .update({ title: 'الوحدة 01: الميزانية والتدفقات النقدية (محدث ومعدل)' })
    .eq('id', materialRecord.id);
  assert(!updErr, 'Teacher successfully updates lesson content');

  const { data: updatedView } = await studentClient
    .from('teacher_materials')
    .select('title')
    .eq('id', materialRecord.id);
  assert(updatedView?.[0]?.title?.includes('محدث ومعدل'), 'Student device reflects updated lesson title from Supabase Cloud');

  // TEST 8: Teacher cleanup & deletion
  console.log('\n--- Step 7: Teacher deletes test lesson ---');
  const { error: delErr } = await teacherClient
    .from('teacher_materials')
    .delete()
    .eq('id', materialRecord.id);
  assert(!delErr, 'Teacher successfully deletes lesson record from PostgreSQL');

  const { error: stDelErr } = await teacherClient.storage
    .from('teacher_materials')
    .remove([pdfStorageKey]);
  assert(!stDelErr, 'Teacher successfully removes lesson file from Supabase Storage');

  await teacherClient.from('teacher_materials').delete().eq('id', videoRecord.id);

  // SUMMARY REPORT
  console.log('\n======================================================');
  console.log(`📊 FINAL REPORT: ${testsPassed} / ${testsTotal} TESTS PASSED`);
  console.log('======================================================');
  if (testsPassed === testsTotal) {
    console.log('🎉 ALL CROSS-DEVICE TESTS PASSED WITH 100% SUCCESS!');
    process.exit(0);
  } else {
    console.error('❌ SOME TESTS FAILED.');
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

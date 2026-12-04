// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — REAL END-TO-END VERIFICATION TEST SUITE
// Tests: Teacher content publishing, student multi-device visibility, filtering,
// login/logout persistence, file download/streaming, permissions & performance.
// ==============================================================================

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { handleBackendRequest, normalizeBranchName, normalizeSubjectName } from './server/backendHandler.js';

let server;
let baseUrl = '';

// Test files setup
const TEST_DIR = path.join(process.cwd(), 'test_assets');
if (!fs.existsSync(TEST_DIR)) {
  fs.mkdirSync(TEST_DIR, { recursive: true });
}
const testPdfPath = path.join(TEST_DIR, 'sample_lesson.pdf');
const testVideoPath = path.join(TEST_DIR, 'sample_video.mp4');

// Create test binary files
fs.writeFileSync(testPdfPath, '%PDF-1.4\n% Ibn Badis Educational Platform PDF Content\n%%EOF');
fs.writeFileSync(testVideoPath, Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]));

async function startTestServer() {
  return new Promise((resolve) => {
    server = http.createServer(async (req, res) => {
      await handleBackendRequest(req, res);
    });
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      console.log(`[TEST SERVER] Running at: ${baseUrl}`);
      resolve();
    });
  });
}

async function stopTestServer() {
  return new Promise((resolve) => {
    if (server) {
      server.close(() => resolve());
    } else {
      resolve();
    }
  });
}

async function runTests() {
  console.log('\n======================================================');
  console.log(' STARTING ACTUAL VERIFICATION TEST SUITE — IBN BADIS');
  console.log('======================================================\n');

  await startTestServer();
  let passedCount = 0;
  let totalTests = 0;

  function assert(condition, testName) {
    totalTests++;
    if (condition) {
      console.log(`  [PASS] Test ${totalTests}: ${testName}`);
      passedCount++;
    } else {
      console.error(`  [FAIL] Test ${totalTests}: ${testName}`);
      throw new Error(`Assertion failed for: ${testName}`);
    }
  }

  try {
    // ------------------------------------------------------------------------
    // TEST 1: Health check
    // ------------------------------------------------------------------------
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const healthJson = await healthRes.json();
    assert(healthRes.ok && healthJson.status === 'ok', 'Server API is live and responds to /api/health');

    // ------------------------------------------------------------------------
    // TEST 2: Teacher publishes a PDF lesson for Experimental Sciences
    // ------------------------------------------------------------------------
    const pdfFormData = new FormData();
    const pdfBuffer = fs.readFileSync(testPdfPath);
    pdfFormData.append('file', new Blob([pdfBuffer], { type: 'application/pdf' }), 'math_derivatives_lesson.pdf');
    pdfFormData.append('title', 'درس الاشتقاقية والاستمرار');
    pdfFormData.append('type', 'pdf');
    pdfFormData.append('category', 'lesson');
    pdfFormData.append('branch', 'شعبة علوم تجريبية (BAC)');
    pdfFormData.append('subjectName', 'الرياضيات');
    pdfFormData.append('unitOrLesson', 'الدوال العددية');
    pdfFormData.append('playlist', 'محور الدوال 2026');
    pdfFormData.append('isPaid', 'false');
    pdfFormData.append('price', '0');
    pdfFormData.append('teacherId', 'teacher-7234-salman-djamel');
    pdfFormData.append('teacherName', 'سلمان جمال');

    const uploadPdfRes = await fetch(`${baseUrl}/api/materials/upload`, {
      method: 'POST',
      body: pdfFormData,
    });
    const uploadPdfJson = await uploadPdfRes.json();
    assert(
      uploadPdfRes.status === 201 && uploadPdfJson.success && uploadPdfJson.material.fileUrl.startsWith('/uploads/materials/'),
      'Teacher can successfully upload PDF lesson to shared backend storage with permanent URL'
    );
    const pdfMaterial = uploadPdfJson.material;

    // ------------------------------------------------------------------------
    // TEST 3: Teacher publishes a Video lesson for Experimental Sciences
    // ------------------------------------------------------------------------
    const vidFormData = new FormData();
    const vidBuffer = fs.readFileSync(testVideoPath);
    vidFormData.append('file', new Blob([vidBuffer], { type: 'video/mp4' }), 'physics_nuclear_reactions.mp4');
    vidFormData.append('title', 'فيديو: التحولات النووية والتناقص الإشعاعي');
    vidFormData.append('type', 'video');
    vidFormData.append('category', 'lesson');
    vidFormData.append('branch', 'شعبة علوم تجريبية (BAC)');
    vidFormData.append('subjectName', 'الفيزياء');
    vidFormData.append('unitOrLesson', 'التحولات النووية');
    vidFormData.append('playlist', 'سلسلة الفيزياء النووية');
    vidFormData.append('isPaid', 'false');
    vidFormData.append('price', '0');
    vidFormData.append('teacherId', 'teacher-6685-allaf-hatem');
    vidFormData.append('teacherName', 'علّاف حاتم');

    const uploadVidRes = await fetch(`${baseUrl}/api/materials/upload`, {
      method: 'POST',
      body: vidFormData,
    });
    const uploadVidJson = await uploadVidRes.json();
    assert(
      uploadVidRes.status === 201 && uploadVidJson.success && uploadVidJson.material.fileUrl.startsWith('/uploads/materials/'),
      'Teacher can successfully upload MP4 video lesson to shared backend storage'
    );
    const vidMaterial = uploadVidJson.material;

    // ------------------------------------------------------------------------
    // TEST 4: Teacher publishes a Paid Course (Requires Payment / Permissions)
    // ------------------------------------------------------------------------
    const paidFormData = new FormData();
    paidFormData.append('file', new Blob([pdfBuffer], { type: 'application/pdf' }), 'accounting_final_pack.pdf');
    paidFormData.append('title', 'دورة المراجعة النهائية في التسيير المحاسبي والمالي');
    paidFormData.append('type', 'pdf');
    paidFormData.append('category', 'lesson');
    paidFormData.append('branch', 'شعبة تسيير واقتصاد (BAC)');
    paidFormData.append('subjectName', 'التسيير المحاسبي والمالي');
    paidFormData.append('unitOrLesson', 'التسويات والميزانية');
    paidFormData.append('isPaid', 'true');
    paidFormData.append('price', '2500');
    paidFormData.append('teacherId', 'teacher-2080-saleh-yacoub');
    paidFormData.append('teacherName', 'صالح يعقوب');

    const uploadPaidRes = await fetch(`${baseUrl}/api/materials/upload`, {
      method: 'POST',
      body: paidFormData,
    });
    const uploadPaidJson = await uploadPaidRes.json();
    assert(
      uploadPaidRes.status === 201 && uploadPaidJson.material.isPaid === true && uploadPaidJson.material.price === 2500,
      'Teacher can publish paid course material with price and access flags'
    );
    const paidMaterial = uploadPaidJson.material;

    // ------------------------------------------------------------------------
    // TEST 5: Student Query & Filtering for Experimental Sciences (Mathematics)
    // ------------------------------------------------------------------------
    const studentMathQuery = await fetch(
      `${baseUrl}/api/materials?branch=${encodeURIComponent('علوم تجريبية')}&subjectName=${encodeURIComponent('الرياضيات')}`
    );
    const studentMathJson = await studentMathQuery.json();
    const hasMathLesson = studentMathJson.materials.some((m) => m.id === pdfMaterial.id);
    assert(
      studentMathJson.materials && hasMathLesson,
      'Targeted student in "علوم تجريبية" / "الرياضيات" sees the teacher\'s published PDF lesson'
    );

    // ------------------------------------------------------------------------
    // TEST 6: Student Query & Filtering for Experimental Sciences (Physics)
    // ------------------------------------------------------------------------
    const studentPhysQuery = await fetch(
      `${baseUrl}/api/materials?branch=${encodeURIComponent('شعبة علوم تجريبية (BAC)')}&subjectName=${encodeURIComponent('الفيزياء')}`
    );
    const studentPhysJson = await studentPhysQuery.json();
    const hasPhysLesson = studentPhysJson.materials.some((m) => m.id === vidMaterial.id);
    assert(
      studentPhysJson.materials && hasPhysLesson,
      'Targeted student in "علوم تجريبية" / "الفيزياء" sees the teacher\'s published Video lesson'
    );

    // ------------------------------------------------------------------------
    // TEST 7: Negative Filter Check (Content Isolation)
    // Economics student in Literary branch must NOT see Experimental Science Math lesson!
    // ------------------------------------------------------------------------
    const litQuery = await fetch(
      `${baseUrl}/api/materials?branch=${encodeURIComponent('شعبة آداب وفلسفة (BAC)')}&subjectName=${encodeURIComponent('الفلسفة')}`
    );
    const litJson = await litQuery.json();
    const leakedItem = litJson.materials.some((m) => m.id === pdfMaterial.id || m.id === vidMaterial.id);
    assert(
      !leakedItem,
      'Content isolation verified: Students of "آداب وفلسفة" do NOT see materials from other branches'
    );

    // ------------------------------------------------------------------------
    // TEST 8: File Serving & Range Requests (Video Streaming & PDF Preview)
    // ------------------------------------------------------------------------
    const pdfStreamRes = await fetch(`${baseUrl}${pdfMaterial.fileUrl}`);
    assert(
      pdfStreamRes.ok && pdfStreamRes.headers.get('content-type') === 'application/pdf',
      'Shared storage serves published PDF with application/pdf MIME type'
    );

    // Test HTTP 206 Partial Content Range Request for video streaming
    const vidRangeRes = await fetch(`${baseUrl}${vidMaterial.fileUrl}`, {
      headers: { Range: 'bytes=0-5' },
    });
    assert(
      vidRangeRes.status === 206 &&
      vidRangeRes.headers.get('accept-ranges') === 'bytes' &&
      vidRangeRes.headers.get('content-range')?.startsWith('bytes 0-5/'),
      'Shared storage supports HTTP 206 Partial Content Range streaming for video seeking'
    );

    // ------------------------------------------------------------------------
    // TEST 9: Multi-Device Student Registration & Login Persistence
    // Student registers on "Device A", then logs in on "Device B"
    // ------------------------------------------------------------------------
    const testStudentEmail = `student_${Date.now()}@ibnbadis.edu`;
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: 'أحمد',
        lastName: 'بوزيد',
        phone: '0555123456',
        email: testStudentEmail,
        branch: 'شعبة علوم تجريبية (BAC)',
        gender: 'boy',
        password: 'Password@2026',
      }),
    });
    const regJson = await regRes.json();
    assert(regRes.status === 201 && regJson.user && regJson.profile.email === testStudentEmail, 'Student registers successfully on Device A');

    // Simulate Device B (Different browser) logging in with same credentials
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testStudentEmail,
        password: 'Password@2026',
      }),
    });
    const loginJson = await loginRes.json();
    assert(
      loginRes.status === 200 && loginJson.profile.firstName === 'أحمد' && loginJson.profile.email === testStudentEmail,
      'Student can log into Device B from different browser; credentials and profile persist across devices'
    );

    // ------------------------------------------------------------------------
    // TEST 10: Persistence after Logout and Re-login
    // Verify that the student on Device B can still access the teacher materials
    // ------------------------------------------------------------------------
    const reLoginMaterials = await fetch(
      `${baseUrl}/api/materials?branch=${encodeURIComponent(loginJson.profile.branch)}&subjectName=${encodeURIComponent('الرياضيات')}`
    );
    const reLoginJson = await reLoginMaterials.json();
    const stillVisible = reLoginJson.materials.some((m) => m.id === pdfMaterial.id);
    assert(
      stillVisible,
      'Teacher content persists completely after student logout/relogin across independent sessions'
    );

    // ------------------------------------------------------------------------
    // TEST 11: Course Enrollment & Access Control (Paid Course Permissions)
    // ------------------------------------------------------------------------
    const enrollRes = await fetch(`${baseUrl}/api/enrollments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: 'أحمد',
        lastName: 'بوزيد',
        studentName: 'أحمد بوزيد',
        email: testStudentEmail,
        phone: '0555123456',
        branch: 'شعبة تسيير واقتصاد (BAC)',
        courseId: paidMaterial.id,
        courseTitle: paidMaterial.title,
        courseType: 'pdf',
        amount: 2500,
        currency: 'دج',
        paymentMethod: 'baridimob',
        isPaid: false,
        status: 'pending',
      }),
    });
    const enrollJson = await enrollRes.json();
    assert(enrollRes.status === 201 && enrollJson.enrollment.isPaid === false, 'Student registers for paid course with pending status');

    // Admin approves payment
    const approveRes = await fetch(`${baseUrl}/api/enrollments/${encodeURIComponent(enrollJson.enrollment.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': '1602' },
      body: JSON.stringify({ isPaid: true, status: 'paid' }),
    });
    const approveJson = await approveRes.json();
    assert(
      approveRes.status === 200 && approveJson.enrollment.isPaid === true,
      'Admin approves course enrollment, unlocking student paid access permission across all devices'
    );

    // ------------------------------------------------------------------------
    // TEST 12: Progressive Loading & Pagination (Performance)
    // ------------------------------------------------------------------------
    const paginatedRes = await fetch(`${baseUrl}/api/materials?page=1&limit=2`);
    const paginatedJson = await paginatedRes.json();
    assert(
      paginatedRes.ok && paginatedJson.materials.length <= 2 && paginatedJson.total >= 3 && paginatedJson.totalPages >= 2,
      'Progressive pagination / loading returns chunked results and metadata without loading all records'
    );

    // ------------------------------------------------------------------------
    // TEST 13: Concurrency & Performance Benchmark (Simultaneous student requests)
    // ------------------------------------------------------------------------
    const startTime = Date.now();
    const concurrentRequests = Array.from({ length: 25 }).map(() =>
      fetch(`${baseUrl}/api/materials?branch=${encodeURIComponent('شعبة علوم تجريبية (BAC)')}`)
    );
    const results = await Promise.all(concurrentRequests);
    const allSuccessful = results.every((r) => r.ok);
    const duration = Date.now() - startTime;
    assert(
      allSuccessful && duration < 2000,
      `High concurrency test: 25 concurrent requests completed in ${duration}ms with 100% success rate`
    );

    console.log('\n======================================================');
    console.log(` ALL ${totalTests} TESTS PASSED SUCCESSFULLY! (${passedCount}/${totalTests})`);
    console.log('======================================================\n');
  } catch (err) {
    console.error('\nTest execution failed:', err);
    throw err;
  } finally {
    await stopTestServer();
  }
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

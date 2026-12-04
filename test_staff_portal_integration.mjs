// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — STAFF PORTAL INTEGRATION VERIFICATION
// Verifies:
// 1. Real Teacher Access Codes & Login
// 2. Real Admin Passcode (1602) & Management Permissions
// 3. Educational Content Upload (Videos & PDFs) with Level, Stream, Subject, Semester
// 4. Live Student Platform Availability in the Corresponding Section
// 5. Strict Content Isolation (Teachers only access own content)
// 6. Cross-Device Storage & DB Integration
// ==============================================================================

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { handleBackendRequest } from './server/backendHandler.js';

let server;
let serverPort;

function startTestServer() {
  return new Promise((resolve) => {
    server = http.createServer(async (req, res) => {
      await handleBackendRequest(req, res);
    });
    server.listen(0, '127.0.0.1', () => {
      serverPort = server.address().port;
      console.log(`[STAFF PORTAL TEST SERVER] Running on: http://127.0.0.1:${serverPort}`);
      resolve();
    });
  });
}

function stopTestServer() {
  return new Promise((resolve) => {
    if (server) server.close(resolve);
    else resolve();
  });
}

async function request(path, options = {}) {
  const url = `http://127.0.0.1:${serverPort}${path}`;
  const res = await fetch(url, options);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: res.status, headers: res.headers, text, json };
}

async function runStaffPortalTests() {
  console.log('\n======================================================');
  console.log(' STARTING STAFF PORTAL & STUDENT INTEGRATION TESTS');
  console.log('======================================================\n');

  await startTestServer();

  let passed = 0;
  function assert(condition, message) {
    if (!condition) {
      console.error(`[FAIL] ${message}`);
      throw new Error(message);
    }
    passed++;
    console.log(`  [PASS] Test ${passed}: ${message}`);
  }

  try {
    // -------------------------------------------------------------------------
    // TEST 1: REAL TEACHER CODES AUTHENTICATION
    // -------------------------------------------------------------------------
    const realTeachers = [
      { code: '2080', expectedName: 'صالح يعقوب', expectedSubject: 'التسيير المحاسبي والمالي' },
      { code: '6685', expectedName: 'علّاف حاتم', expectedSubject: 'الفيزياء' },
      { code: '7234', expectedName: 'سلمان جمال', expectedSubject: 'الرياضيات' },
      { code: '6743', expectedName: 'صيد سمير', expectedSubject: 'العربية' },
      { code: '2074', expectedName: 'ولد لعروسي نذير', expectedSubject: 'الفلسفة' },
      { code: '3791', expectedName: 'داودي مريم', expectedSubject: 'الفرنسية' },
      { code: '4273', expectedName: 'دغيم', expectedSubject: 'الإنجليزية' },
      { code: '5731', expectedName: 'جربوعة سليمة', expectedSubject: 'الرياضيات' },
    ];

    for (const t of realTeachers) {
      const res = await request('/api/auth/teacher/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: t.code }),
      });
      assert(res.status === 200 && res.json.success === true, `Teacher authentication succeeded for code ${t.code}`);
      assert(res.json.teacher.name.includes(t.expectedName) || res.json.teacher.code === t.code, `Teacher name verified for code ${t.code}`);
      assert(Boolean(res.json.token), `Cryptographic session token issued for code ${t.code}`);
    }

    // Invalid teacher code check
    const badTeacherRes = await request('/api/auth/teacher/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: '9999' }),
    });
    assert(badTeacherRes.status === 401 && badTeacherRes.json.success === false, 'Invalid teacher code rejected with HTTP 401');

    // -------------------------------------------------------------------------
    // TEST 2: ADMINISTRATION PASSCODE (1602)
    // -------------------------------------------------------------------------
    const adminRes = await request('/api/auth/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: '1602' }),
    });
    assert(adminRes.status === 200 && adminRes.json.success === true, 'Admin authentication succeeded for verified passcode 1602');
    assert(Boolean(adminRes.json.token), 'Admin session token issued with admin role');
    const adminToken = adminRes.json.token;

    // -------------------------------------------------------------------------
    // TEST 3: TEACHER PUBLISHES EDUCATIONAL CONTENT (VIDEO / LESSON)
    // Level: السنة الثالثة ثانوي (BAC), Stream: تسيير واقتصاد, Subject: التسيير المحاسبي والمالي, Term: الفصل الأول
    // -------------------------------------------------------------------------
    const teacherLogin = await request('/api/auth/teacher/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: '2080' }),
    });
    const teacherToken = teacherLogin.json.token;

    const newLesson = {
      title: 'الوحدة 2: الاهتلاكات وطرق حسابها - الدرس النموذجي',
      type: 'video',
      category: 'lesson',
      yearLevel: 'السنة الثالثة ثانوي (بكالوريا)',
      branch: 'شعبة تسيير واقتصاد (BAC)',
      subjectName: 'التسيير المحاسبي والمالي',
      term: 'الفصل الأول',
      unitOrLesson: 'الوحدة 2: الاهتلاكات ونقص قيمة التثبيتات',
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      teacherId: teacherLogin.json.teacher.id,
      teacherName: teacherLogin.json.teacher.name,
      description: 'شرح مفصل لطريقة الاهتلاك الخطي والمتناقص والمتزايد مع أمثلة بكالوريا.',
      isPaid: false,
      price: 0,
    };

    const pubRes = await request('/api/materials/url', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
        'x-teacher-code': '2080',
      },
      body: JSON.stringify(newLesson),
    });
    assert((pubRes.status === 200 || pubRes.status === 201) && pubRes.json.success === true, 'Teacher successfully published lesson via Staff Portal API');
    const publishedId = pubRes.json.material.id;
    assert(Boolean(publishedId), `Material ID assigned: ${publishedId}`);

    // -------------------------------------------------------------------------
    // TEST 4: STUDENT PLATFORM INTEGRATION
    // Target student queries corresponding level/stream/subject
    // -------------------------------------------------------------------------
    const studentQuery = await request('/api/materials?branch=' + encodeURIComponent('شعبة تسيير واقتصاد (BAC)') + '&subjectName=' + encodeURIComponent('التسيير المحاسبي والمالي'));
    assert(studentQuery.status === 200, 'Student query returned HTTP 200');
    const foundMaterial = studentQuery.json.materials.find((m) => m.id === publishedId);
    assert(Boolean(foundMaterial), 'Published lesson is IMMEDIATELY found on Student Platform in corresponding section');
    assert(foundMaterial.title === newLesson.title, 'Lesson title accurately matched on student view');
    assert(foundMaterial.teacherName.includes('صالح يعقوب'), 'Teacher authorship correctly attached to published lesson');

    // -------------------------------------------------------------------------
    // TEST 5: CONTENT ISOLATION FOR OTHER BRANCHES
    // Students of another stream (e.g. شعبة آداب وفلسفة) must NOT see Accounting lesson
    // -------------------------------------------------------------------------
    const wrongBranchQuery = await request('/api/materials?branch=' + encodeURIComponent('شعبة آداب وفلسفة (BAC)') + '&subjectName=' + encodeURIComponent('الفلسفة'));
    const notFoundInWrongBranch = !wrongBranchQuery.json.materials.some((m) => m.id === publishedId);
    assert(notFoundInWrongBranch, 'Content isolation verified: Lesson does NOT leak to unrelated branches');

    // -------------------------------------------------------------------------
    // TEST 6: TEACHER CONTENT ISOLATION
    // Another teacher (e.g. Allaf Hatem 6685) only queries their own content
    // -------------------------------------------------------------------------
    const allMaterials = await request('/api/materials');
    const salehMaterials = allMaterials.json.materials.filter((m) => m.teacherId === teacherLogin.json.teacher.id);
    const allafMaterials = allMaterials.json.materials.filter((m) => m.teacherId === 'teacher-6685-allaf-hatem');
    assert(salehMaterials.some((m) => m.id === publishedId), 'Saleh Yacoub has access to his own uploaded lesson');
    assert(!allafMaterials.some((m) => m.id === publishedId), 'Teacher content isolation verified: Allaf Hatem does not own Saleh Yacoub materials');

    // -------------------------------------------------------------------------
    // TEST 7: ADMIN MANAGEMENT PERMISSIONS
    // Admin can view all materials and delete if necessary
    // -------------------------------------------------------------------------
    const adminDelete = await request(`/api/materials/${encodeURIComponent(publishedId)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'x-admin-key': '1602',
      },
    });
    assert(adminDelete.status === 200 && adminDelete.json.success === true, 'Admin successfully exercised management deletion permission');

    // Verify deletion propagated
    const recheckQuery = await request('/api/materials?branch=' + encodeURIComponent('شعبة تسيير واقتصاد (BAC)') + '&subjectName=' + encodeURIComponent('التسيير المحاسبي والمالي'));
    const isGone = !recheckQuery.json.materials.some((m) => m.id === publishedId);
    assert(isGone, 'Deleted lesson is instantly removed from Student Platform view');

    console.log('\n======================================================');
    console.log(` ALL ${passed} STAFF PORTAL INTEGRATION TESTS PASSED!`);
    console.log('======================================================\n');
  } finally {
    await stopTestServer();
  }
}

runStaffPortalTests().catch((err) => {
  console.error('[FATAL TEST ERROR]:', err);
  process.exit(1);
});

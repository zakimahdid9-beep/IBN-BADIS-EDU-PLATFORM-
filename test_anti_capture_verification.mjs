// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — ANTI-CAPTURE & CONTENT PROTECTION TEST SUITE
// Tests: Expiring Signed Streams, Incident Logging, Watermarking, RBAC Media Tokens
// ==============================================================================

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {
  handleBackendRequest,
  createMediaStreamToken,
  verifyMediaStreamToken,
} from './server/backendHandler.js';
import { antiCaptureService } from './src/services/antiCaptureService.ts';

let server;
let baseUrl = '';

async function startServer() {
  return new Promise((resolve) => {
    server = http.createServer(async (req, res) => {
      await handleBackendRequest(req, res);
    });
    server.listen(0, '127.0.0.1', () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
}

async function stopServer() {
  return new Promise((resolve) => {
    if (server) server.close(() => resolve());
    else resolve();
  });
}

async function runAntiCaptureTests() {
  console.log('\n==================================================================');
  console.log(' STARTING ANTI-SCREENSHOT & ANTI-SCREEN-RECORDING VERIFICATION');
  console.log('==================================================================\n');

  await startServer();
  let passed = 0;
  let total = 0;

  function assert(cond, name) {
    total++;
    if (cond) {
      console.log(`  [PASS] Test ${total}: ${name}`);
      passed++;
    } else {
      console.error(`  [FAIL] Test ${total}: ${name}`);
      throw new Error(`Assertion failed for: ${name}`);
    }
  }

  try {
    // ------------------------------------------------------------------------
    // SETUP: Publish a test material in backend database
    // ------------------------------------------------------------------------
    const testId = `mat-prot-${Date.now()}`;
    const uploadFormData = new FormData();
    uploadFormData.append('file', new Blob([Buffer.from('%PDF-1.4\n% Protected PDF\n%%EOF')], { type: 'application/pdf' }), 'protected_lesson.pdf');
    uploadFormData.append('title', 'درس الرياضيات المحمي من التصوير');
    uploadFormData.append('teacherId', 'teacher-7234-salman-djamel');
    uploadFormData.append('teacherName', 'سلمان جمال');
    uploadFormData.append('branch', 'شعبة علوم تجريبية (BAC)');
    uploadFormData.append('subjectName', 'الرياضيات');
    uploadFormData.append('type', 'pdf');
    uploadFormData.append('isPaid', 'false');

    const upRes = await fetch(`${baseUrl}/api/materials/upload`, {
      method: 'POST',
      body: uploadFormData,
    });
    const upJson = await upRes.json();
    assert(upRes.status === 201 && upJson.material.id, 'Setup: Test material created successfully');
    const materialId = upJson.material.id;

    // ------------------------------------------------------------------------
    // 1. EXPIRING SIGNED MEDIA TOKEN GENERATION
    // ------------------------------------------------------------------------
    const tokenRes = await fetch(`${baseUrl}/api/media/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ materialId }),
    });
    const tokenJson = await tokenRes.json();
    assert(
      tokenRes.status === 200 &&
      tokenJson.success === true &&
      typeof tokenJson.token === 'string' &&
      tokenJson.streamUrl.startsWith('/api/media/stream/'),
      'Secure Streaming: Server issues short-lived expiring HMAC token for media playback'
    );

    // ------------------------------------------------------------------------
    // 2. AUTHENTICATED STREAM ACCESS WITH SIGNED TOKEN
    // ------------------------------------------------------------------------
    const streamRes = await fetch(`${baseUrl}${tokenJson.streamUrl}`);
    assert(
      streamRes.status === 200 &&
      streamRes.headers.get('content-type')?.includes('application/pdf') &&
      streamRes.headers.get('content-security-policy')?.includes("default-src 'none'; sandbox") &&
      streamRes.headers.get('content-disposition')?.includes('inline'),
      'Secure Streaming: Stream endpoint validates token, serves PDF with inline sandbox CSP and no-download headers'
    );

    // ------------------------------------------------------------------------
    // 3. TAMPERED OR FORGED STREAM TOKEN REJECTED
    // ------------------------------------------------------------------------
    const tamperedRes = await fetch(`${baseUrl}/api/media/stream/${tokenJson.token}_forged_signature`);
    assert(
      tamperedRes.status === 403,
      'Cryptographic DRM: Tampered streaming token is rejected with 403 Forbidden'
    );

    // ------------------------------------------------------------------------
    // 4. EXPIRED STREAM TOKEN REJECTION
    // ------------------------------------------------------------------------
    const expiredToken = createMediaStreamToken(materialId, 'student-123', '127.0.0.1', -10); // Expired 10 seconds ago
    const expiredRes = await fetch(`${baseUrl}/api/media/stream/${expiredToken}`);
    assert(
      expiredRes.status === 403,
      'Expiring Links: Expired streaming token is automatically blocked by server'
    );

    // ------------------------------------------------------------------------
    // 5. PAID CONTENT ACCESS ENFORCEMENT
    // ------------------------------------------------------------------------
    const paidFormData = new FormData();
    paidFormData.append('file', new Blob([Buffer.from('%PDF-1.4\n% Paid Material\n%%EOF')], { type: 'application/pdf' }), 'paid_lesson.pdf');
    paidFormData.append('title', 'دورة البكالوريا المدفوعة');
    paidFormData.append('teacherId', 'teacher-7234-salman-djamel');
    paidFormData.append('type', 'pdf');
    paidFormData.append('isPaid', 'true');
    paidFormData.append('price', '3000');

    const paidUpRes = await fetch(`${baseUrl}/api/materials/upload`, {
      method: 'POST',
      body: paidFormData,
    });
    const paidUpJson = await paidUpRes.json();
    const paidMaterialId = paidUpJson.material.id;

    // Student without paid enrollment tries to get stream token
    const unauthPaidTokenRes = await fetch(`${baseUrl}/api/media/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ materialId: paidMaterialId, studentContact: 'unpaid_student@test.dz' }),
    });
    assert(
      unauthPaidTokenRes.status === 403,
      'Access Control DRM: Student without approved paid enrollment cannot obtain media streaming token'
    );

    // ------------------------------------------------------------------------
    // 6. SUSPICIOUS ACTIVITY & SCREENSHOT INCIDENT LOGGING
    // ------------------------------------------------------------------------
    const incidentLogRes = await fetch(`${baseUrl}/api/security/log-incident`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'SCREENSHOT_ATTEMPT_DETECTED',
        details: 'PrintScreen pressed during lesson viewing',
        studentId: 'stud-test-4412',
        studentName: 'أحمد بن علي',
        materialId,
        materialTitle: 'درس الرياضيات المحمي من التصوير',
      }),
    });
    const incidentLogJson = await incidentLogRes.json();
    assert(
      incidentLogRes.status === 200 && incidentLogJson.logged === true,
      'Incident Auditing: Screenshot attempt is successfully recorded in security incident buffer'
    );

    // ------------------------------------------------------------------------
    // 7. ADMIN INCIDENTS INSPECTION API
    // ------------------------------------------------------------------------
    // Anonymous call blocked
    const anonIncidentsRes = await fetch(`${baseUrl}/api/security/incidents`);
    assert(
      anonIncidentsRes.status === 403,
      'RBAC Incidents: Anonymous caller cannot inspect security incidents'
    );

    // Admin call permitted
    const adminIncidentsRes = await fetch(`${baseUrl}/api/security/incidents`, {
      headers: { 'x-admin-key': '1602' },
    });
    const adminIncidentsJson = await adminIncidentsRes.json();
    assert(
      adminIncidentsRes.status === 200 &&
      Array.isArray(adminIncidentsJson.incidents) &&
      adminIncidentsJson.incidents.some((i) => i.type === 'SCREENSHOT_ATTEMPT_DETECTED' && i.studentName === 'أحمد بن علي'),
      'Admin Auditing: Administrator can query real-time screenshot and recording incident records'
    );

    // ------------------------------------------------------------------------
    // 8. FORENSIC PERSONALIZED WATERMARK GENERATION
    // ------------------------------------------------------------------------
    const watermarkText = antiCaptureService.generateWatermarkText('أيمن بوكرش', 'stud-2026-bac-99', '0555112233');
    assert(
      watermarkText.includes('أيمن بوكرش') &&
      watermarkText.includes('stud-2026-bac-99') &&
      watermarkText.includes('جيل ابن باديس'),
      'Personalized Watermark: Generates forensic fingerprint with student name, ID and platform branding'
    );

    console.log('\n==================================================================');
    console.log(` ALL ${total} ANTI-CAPTURE & CONTENT PROTECTION TESTS PASSED! (${passed}/${total})`);
    console.log('==================================================================\n');
  } finally {
    await stopServer();
  }
}

runAntiCaptureTests().catch((err) => {
  console.error(err);
  process.exit(1);
});

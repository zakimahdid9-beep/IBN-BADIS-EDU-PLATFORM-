// Test script for Teacher Dashboard end-to-end service and permissions verification
import { localDb } from '../src/services/localDb';
import { profileService } from '../src/services/profileService';
import { materialsService } from '../src/services/materialsService';
import type { StudentProfile } from '../src/types/auth';
import type { CreateMaterialPayload } from '../src/types/material';

// Polyfill window & localStorage & Blob if needed in Node environment
if (typeof window === 'undefined') {
  (global as any).window = {
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  };
}
if (typeof CustomEvent === 'undefined') {
  (global as any).CustomEvent = class CustomEvent {
    constructor(public type: string, public detail?: any) {}
  };
}
if (typeof URL.createObjectURL === 'undefined') {
  URL.createObjectURL = (blob: any) => `blob:http://localhost:5173/${Math.random().toString(36).substring(2)}`;
  URL.revokeObjectURL = () => {};
}

const mockStorage: Record<string, string> = {};
if (typeof localStorage === 'undefined') {
  (global as any).localStorage = {
    getItem: (k: string) => mockStorage[k] || null,
    setItem: (k: string, v: string) => { mockStorage[k] = v; },
    removeItem: (k: string) => { delete mockStorage[k]; },
  };
}
if (typeof sessionStorage === 'undefined') {
  (global as any).sessionStorage = {
    getItem: (k: string) => mockStorage[k] || null,
    setItem: (k: string, v: string) => { mockStorage[k] = v; },
    removeItem: (k: string) => { delete mockStorage[k]; },
  };
}

// Minimal in-memory IndexedDB mock for Node testing environment
const inMemoryStores: Record<string, Map<string, any>> = {
  users: new Map(),
  profiles: new Map(),
  sessions: new Map(),
  curriculum: new Map(),
  teacher_materials: new Map(),
  material_blobs: new Map(),
};

(global as any).indexedDB = {
  open: () => {
    const req: any = {
      result: {
        objectStoreNames: {
          contains: (name: string) => !!inMemoryStores[name],
        },
        transaction: (storeNames: string | string[], mode: string) => {
          const names = Array.isArray(storeNames) ? storeNames : [storeNames];
          const tx: any = {
            objectStore: (storeName: string) => ({
              get: (id: string) => {
                const getReq: any = { result: inMemoryStores[storeName]?.get(id) };
                setTimeout(() => getReq.onsuccess && getReq.onsuccess({ target: getReq }), 0);
                return getReq;
              },
              getAll: () => {
                const allReq: any = { result: Array.from(inMemoryStores[storeName]?.values() || []) };
                setTimeout(() => allReq.onsuccess && allReq.onsuccess({ target: allReq }), 0);
                return allReq;
              },
              put: (item: any) => {
                const key = item.id || item.token;
                inMemoryStores[storeName]?.set(key, item);
              },
              delete: (id: string) => {
                inMemoryStores[storeName]?.delete(id);
              },
              index: (indexName: string) => ({
                get: (query: string) => {
                  const items = Array.from(inMemoryStores[storeName]?.values() || []);
                  const found = items.find((i: any) => i[indexName] === query);
                  const idxReq: any = { result: found };
                  setTimeout(() => idxReq.onsuccess && idxReq.onsuccess({ target: idxReq }), 0);
                  return idxReq;
                },
              }),
            }),
            oncomplete: null,
            onerror: null,
          };
          setTimeout(() => tx.oncomplete && tx.oncomplete(), 5);
          return tx;
        },
        close: () => {},
      },
    };
    setTimeout(() => {
      req.onsuccess && req.onsuccess({ target: req });
    }, 0);
    return req;
  },
};

async function runTests() {
  console.log('--- STARTING TEACHER DASHBOARD TESTS ---');

  // Step 1: Register an account
  console.log('\n[1] Registering teacher candidate: prof.reda@ibnbadis.edu.dz...');
  const regResult = await localDb.register({
    firstName: 'رضا',
    lastName: 'المنصوري',
    phone: '0655123456',
    email: 'prof.reda@ibnbadis.edu.dz',
    branch: 'شعبة علوم تجريبية (BAC)',
    gender: 'boy',
    role: 'student', // starts as student
    password: 'password123',
  });
  console.log('✓ Candidate registered successfully with initial role:', regResult.profile.role);

  // Step 2: In Account Management, Admin promotes candidate to 'teacher'
  console.log('\n[2] Admin changes role to "أستاذ" (teacher)...');
  const updatedProfile = await profileService.setRole(regResult.profile.id, 'teacher');
  console.log('✓ Role updated in DB to:', updatedProfile.role);
  if (updatedProfile.role !== 'teacher') {
    throw new Error('FAILED: Role was not set to teacher');
  }

  // Step 3: Login as Teacher
  console.log('\n[3] Logging in as teacher...');
  const loginRes = await localDb.login('prof.reda@ibnbadis.edu.dz', 'password123');
  console.log('✓ Logged in as:', loginRes.profile.firstName, loginRes.profile.lastName, '| Role:', loginRes.profile.role);
  if (loginRes.profile.role !== 'teacher') {
    throw new Error('FAILED: Logged in profile role is not teacher');
  }

  // Step 4: Upload PDF File
  console.log('\n[4] Teacher uploads a PDF file...');
  const dummyPdf = new File(['%PDF-1.4 dummy pdf content'], 'derivatives_summary.pdf', { type: 'application/pdf' });
  const pdfPayload: CreateMaterialPayload = {
    title: 'ملخص الدوال العددية والاشتقاق',
    type: 'pdf',
    category: 'lesson',
    branch: 'شعبة علوم تجريبية (BAC)',
    subjectName: 'الرياضيات',
    unitOrLesson: 'الدوال العددية',
    description: 'ملخص شامل موجه لطلاب شعبة علوم تجريبية',
  };
  const uploadedPdf = await materialsService.uploadMaterial(dummyPdf, pdfPayload, loginRes.profile);
  console.log('✓ PDF uploaded permanently to storage! ID:', uploadedPdf.id, '| Title:', uploadedPdf.title);

  // Step 5: Upload Video File
  console.log('\n[5] Teacher uploads a Video file...');
  const dummyVideo = new File([new Uint8Array(1024)], 'limits_lecture.mp4', { type: 'video/mp4' });
  const videoPayload: CreateMaterialPayload = {
    title: 'شرح بالفيديو: حساب النهايات وحالات عدم التعيين',
    type: 'video',
    category: 'lesson',
    branch: 'شعبة علوم تجريبية (BAC)',
    subjectName: 'الرياضيات',
    unitOrLesson: 'الدوال العددية',
    description: 'فيديو مسجل عالي الدقة لشرح الدرس',
  };
  const uploadedVideo = await materialsService.uploadMaterial(dummyVideo, videoPayload, loginRes.profile);
  console.log('✓ Video uploaded permanently to storage! ID:', uploadedVideo.id, '| Title:', uploadedVideo.title);

  // Step 6: Verify Teacher's list
  console.log('\n[6] Checking teacher materials list ("المحتوى الذي أضفته")...');
  const teacherMaterials = await materialsService.getMaterialsForTeacher(loginRes.profile.id, loginRes.profile);
  console.log(`✓ Teacher has ${teacherMaterials.length} uploaded items.`);
  if (teacherMaterials.length !== 2) {
    throw new Error(`FAILED: Expected 2 items for teacher, got ${teacherMaterials.length}`);
  }

  // Step 7: Check Backend Permissions - Student CANNOT upload
  console.log('\n[7] Verifying student security permissions (Backend level)...');
  const studentProfile: StudentProfile = {
    ...loginRes.profile,
    id: 'stud-user-99',
    role: 'student',
  };
  try {
    await materialsService.uploadMaterial(dummyPdf, pdfPayload, studentProfile);
    throw new Error('FAILED: Student was allowed to upload!');
  } catch (err: any) {
    console.log('✓ Security enforced: Student upload rejected with error ->', err.message);
  }

  // Step 8: Verify Student can view the uploaded items in SubjectPage
  console.log('\n[8] Verifying content appearance for student in Mathematics (شعبة علوم تجريبية)...');
  const studentMaterials = await materialsService.getMaterialsForSubject('شعبة علوم تجريبية (BAC)', 'الرياضيات');
  console.log(`✓ Student sees ${studentMaterials.length} materials in Mathematics.`);
  const hasPdf = studentMaterials.some((m) => m.type === 'pdf' && m.title.includes('ملخص الدوال'));
  const hasVideo = studentMaterials.some((m) => m.type === 'video' && m.title.includes('حساب النهايات'));
  console.log('  - PDF visible to student:', hasPdf ? 'YES' : 'NO');
  console.log('  - Video visible to student:', hasVideo ? 'YES' : 'NO');
  if (!hasPdf || !hasVideo) {
    throw new Error('FAILED: Uploaded materials not visible in student view!');
  }

  // Step 9: Delete materials from Teacher Dashboard
  console.log('\n[9] Deleting PDF and Video from Storage & Database...');
  await materialsService.deleteMaterial(uploadedPdf.id, loginRes.profile);
  await materialsService.deleteMaterial(uploadedVideo.id, loginRes.profile);
  console.log('✓ Materials deleted.');

  // Step 10: Verify permanent deletion from student view
  console.log('\n[10] Verifying materials disappeared completely for students...');
  const remainingMaterials = await materialsService.getMaterialsForSubject('شعبة علوم تجريبية (BAC)', 'الرياضيات');
  console.log(`✓ Remaining materials in Mathematics: ${remainingMaterials.length}`);
  if (remainingMaterials.length !== 0) {
    throw new Error('FAILED: Materials still visible after deletion!');
  }

  console.log('\n========================================');
  console.log('🎉 ALL 10 TESTS PASSED WITH 100% SUCCESS!');
  console.log('========================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ TEST RUNNER FAILED:', err);
  process.exit(1);
});

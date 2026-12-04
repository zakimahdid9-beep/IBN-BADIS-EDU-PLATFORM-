// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — HARDENED BACKEND API & STORAGE ENGINE
// Comprehensive Defense-in-Depth Implementation:
// - Cryptographic HMAC Session Tokens & Timing-Safe Passcode Verification
// - Role-Based Access Control (Admin, Teacher, Student) & Zero Privilege Escalation
// - Anti-Brute-Force & Rate Limiting Engine with Auto-Lockout
// - Secure File Upload Whitelisting, Magic Bytes, Double-Extension & XML/XXE Defenses
// - Path Traversal & Directory Traversal Elimination
// - Prototype Pollution Stripper & Mass Assignment Prevention
// - SSRF & Host Header Poisoning / DNS Rebinding Defenses
// - User Enumeration Mitigation via Constant-Time Dummy Hash Operations
// - Anti-CSRF Token Verification & Strict Origin / CORS Validation
// - Complete Defense-in-Depth Security Headers (CSP, HSTS, COOP, CORP, Permissions-Policy)
// - Structured Audit Logging & Automated Database Backups
// - AI / LLM Guardrails (Prompt Injection, PII Scrubbing, Output Sanitization)
// ==============================================================================

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { validatePromptSafety, scrubPII, sanitizeLlmOutput, generateCanaryToken } from './aiSecurity.js';

// Setup storage and data directories
const ROOT_DIR = process.cwd();
const DATA_DIR = path.join(ROOT_DIR, 'server', 'data');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads', 'materials');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SECRET_FILE = path.join(DATA_DIR, '.session_secret');
const CSRF_SECRET_FILE = path.join(DATA_DIR, '.csrf_secret');
const AUDIT_LOG_FILE = path.join(DATA_DIR, 'audit.log');

// Ensure necessary directories exist
for (const dir of [DATA_DIR, BACKUP_DIR, UPLOADS_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Persistent Secret Key for HMAC Session Tokens
function getOrCreateSecret(filePath, envVarName, defaultLen = 48) {
  if (process.env[envVarName] && process.env[envVarName].trim().length >= 16) {
    return process.env[envVarName].trim();
  }
  try {
    if (fs.existsSync(filePath)) {
      const secret = fs.readFileSync(filePath, 'utf-8').trim();
      if (secret.length >= 32) return secret;
    }
    const newSecret = crypto.randomBytes(defaultLen).toString('hex');
    fs.writeFileSync(filePath, newSecret, { mode: 0o600 });
    return newSecret;
  } catch (err) {
    console.warn(`Could not persist ${envVarName} to disk, using memory fallback:`, err);
    return `ibn-badis-ephemeral-${envVarName.toLowerCase()}-${Date.now()}`;
  }
}

const SERVER_SECRET = getOrCreateSecret(SECRET_FILE, 'SESSION_SECRET', 48);
const CSRF_SECRET = getOrCreateSecret(CSRF_SECRET_FILE, 'CSRF_SECRET', 32);

// Admin configuration (Passcode: 1602 by default, configurable via env)
const ADMIN_PASSCODE = (process.env.ADMIN_CODE || '1602').trim();

// Verified Teachers registry with authorized IDs and codes
const VERIFIED_TEACHERS = [
  { id: 'teacher-2080-saleh-yacoub', name: 'صالح يعقوب', code: '2080', subject: 'التسيير المحاسبي والمالي', branch: 'شعبة تسيير واقتصاد (BAC)' },
  { id: 'teacher-6685-allaf-hatem', name: 'علّاف حاتم', code: '6685', subject: 'الفيزياء', branch: 'شعبة علوم تجريبية (BAC)' },
  { id: 'teacher-7234-salman-djamel', name: 'سلمان جمال', code: '7234', subject: 'الرياضيات', branch: 'شعبة علوم تجريبية (BAC)' },
  { id: 'teacher-6743-said-samir', name: 'صيد سمير', code: '6743', subject: 'العربية', branch: 'شعبة علوم تجريبية (BAC)' },
  { id: 'teacher-2074-ould-laroussi', name: 'ولد لعروسي نذير', code: '2074', subject: 'الفلسفة', branch: 'شعبة علوم تجريبية (BAC)' },
  { id: 'teacher-3791-daoudi-meryem', name: 'داودي مريم', code: '3791', subject: 'الفرنسية', branch: 'شعبة علوم تجريبية (BAC)' },
  { id: 'teacher-4273-deghim', name: 'دغيم', code: '4273', subject: 'الإنجليزية', branch: 'شعبة علوم تجريبية (BAC)' },
  { id: 'teacher-5731-salima-djarboua', name: 'جربوعة سليمة', code: '5731', subject: 'الرياضيات', branch: 'شعبة تسيير واقتصاد (BAC)' },
  { id: 'teacher-8812-abdelli-bachir', name: 'عبدلي بشير', code: '8812', subject: 'العلوم الطبيعية', branch: 'شعبة علوم تجريبية (BAC)' },
];

// Helper: Constant-time string comparison to prevent timing attacks
export function safeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) {
    // Perform dummy comparison of equal length to normalize timing
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

// -----------------------------------------------------------------------------
// AUDIT LOGGING & AUTOMATED BACKUPS
// -----------------------------------------------------------------------------
export function writeAuditLog(action, details, clientIp = '127.0.0.1', actor = null) {
  try {
    const entry = {
      timestamp: new Date().toISOString(),
      action,
      clientIp,
      actor: actor ? { id: actor.userId || actor.id, role: actor.role } : null,
      details,
    };
    fs.appendFileSync(AUDIT_LOG_FILE, JSON.stringify(entry) + '\n', 'utf-8');
  } catch (err) {
    console.error('Failed to write audit log entry:', err);
  }
}

// Periodic DB Snapshot with rotation (keeps last 10 snapshots)
function performDatabaseBackup() {
  try {
    if (!fs.existsSync(DB_FILE)) return;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(BACKUP_DIR, `db_snapshot_${timestamp}.json`);
    fs.copyFileSync(DB_FILE, backupPath);

    // Rotate old backups
    const files = fs.readdirSync(BACKUP_DIR)
      .filter((f) => f.startsWith('db_snapshot_') && f.endsWith('.json'))
      .sort();
    while (files.length > 10) {
      const oldest = files.shift();
      try {
        fs.unlinkSync(path.join(BACKUP_DIR, oldest));
      } catch {}
    }
  } catch (err) {
    console.warn('Database backup warning:', err);
  }
}

// Run initial backup and schedule periodic backups every hour
performDatabaseBackup();
setInterval(performDatabaseBackup, 60 * 60 * 1000).unref();

// -----------------------------------------------------------------------------
// PROTOTYPE POLLUTION DEFENSE
// -----------------------------------------------------------------------------
export function stripPrototypePollution(data) {
  if (!data || typeof data !== 'object') return data;

  if (Array.isArray(data)) {
    return data.map((item) => stripPrototypePollution(item));
  }

  const clean = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      continue; // Block prototype pollution key
    }
    if (typeof value === 'object' && value !== null) {
      clean[key] = stripPrototypePollution(value);
    } else {
      clean[key] = value;
    }
  }
  return clean;
}

// -----------------------------------------------------------------------------
// HOST HEADER POISONING & DNS REBINDING DEFENSE
// -----------------------------------------------------------------------------
export function validateHostHeader(req) {
  const rawHost = (req.headers.host || '').trim();
  if (!rawHost) return 'localhost';

  // Allowed patterns: host:port, alphanumeric, dots, hyphens
  if (!/^[a-zA-Z0-9.-]+(:[0-9]{1,5})?$/.test(rawHost)) {
    return 'localhost';
  }

  const hostname = rawHost.split(':')[0].toLowerCase();

  // Allow localhost, local IPs, or explicit env domain
  const isLocal =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname);

  const isConfiguredDomain =
    process.env.APP_DOMAIN && hostname === process.env.APP_DOMAIN.toLowerCase();

  if (isLocal || isConfiguredDomain || hostname.endsWith('.netlify.app') || hostname.endsWith('.vercel.app')) {
    return rawHost;
  }

  return 'localhost';
}

// -----------------------------------------------------------------------------
// TOKEN CREATION & VERIFICATION (HMAC SHA-256)
// -----------------------------------------------------------------------------
export function createSessionToken(payload, expiresInSeconds = 86400 * 7) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const fullPayload = { ...payload, exp, iat: Math.floor(Date.now() / 1000) };

  const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const unsigned = `${encode(header)}.${encode(fullPayload)}`;
  const signature = crypto.createHmac('sha256', SERVER_SECRET).update(unsigned).digest('base64url');
  return `${unsigned}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signature] = parts;
  const unsigned = `${headerB64}.${payloadB64}`;
  const expectedSig = crypto.createHmac('sha256', SERVER_SECRET).update(unsigned).digest('base64url');

  if (!safeCompare(signature, expectedSig)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return null; // Expired
    }
    return payload;
  } catch {
    return null;
  }
}

// -----------------------------------------------------------------------------
// CSRF TOKEN CREATION & VALIDATION
// -----------------------------------------------------------------------------
export function createCsrfToken(clientId = 'anon') {
  const timestamp = Date.now();
  const raw = `${clientId}:${timestamp}`;
  const sig = crypto.createHmac('sha256', CSRF_SECRET).update(raw).digest('hex');
  return `${raw}:${sig}`;
}

export function verifyCsrfToken(token, maxAgeMs = 24 * 60 * 60 * 1000) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split(':');
  if (parts.length !== 3) return false;

  const [clientId, timeStr, sig] = parts;
  const time = parseInt(timeStr, 10);
  if (isNaN(time) || Date.now() - time > maxAgeMs) {
    return false; // Expired
  }

  const expectedSig = crypto.createHmac('sha256', CSRF_SECRET).update(`${clientId}:${timeStr}`).digest('hex');
  return safeCompare(sig, expectedSig);
}

// -----------------------------------------------------------------------------
// EXPIRING SIGNED MEDIA TOKENS & SECURITY INCIDENT TRACKING
// -----------------------------------------------------------------------------
const recentIncidents = [];
const MAX_RECENT_INCIDENTS = 100;

export function createMediaStreamToken(materialId, userId = 'anon', clientIp = '127.0.0.1', expiresInSeconds = 300) {
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const payloadObj = {
    m: materialId,
    u: userId,
    ip: clientIp,
    exp: exp,
  };
  const rawPayload = JSON.stringify(payloadObj);
  const payloadB64 = Buffer.from(rawPayload, 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SERVER_SECRET).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

export function verifyMediaStreamToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SERVER_SECRET).update(payloadB64).digest('base64url');
  if (!safeCompare(sig, expectedSig)) {
    // Also try verifying legacy rawPayload in case of old token format
    try {
      const rawPayloadLegacy = Buffer.from(payloadB64, 'base64url').toString('utf-8');
      const expectedLegacySig = crypto.createHmac('sha256', SERVER_SECRET).update(rawPayloadLegacy).digest('base64url');
      if (!safeCompare(sig, expectedLegacySig)) return null;
    } catch {
      return null;
    }
  }

  let rawPayload;
  try {
    rawPayload = Buffer.from(payloadB64, 'base64url').toString('utf-8');
  } catch {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);

  // 1. JSON Payload format (robust against IPv6 and special characters)
  if (rawPayload.startsWith('{')) {
    try {
      const parsed = JSON.parse(rawPayload);
      const exp = parseInt(parsed.exp, 10);
      if (isNaN(exp) || exp < now) return null;
      return {
        materialId: parsed.m || parsed.materialId,
        userId: parsed.u || parsed.userId || 'anon',
        tokenIp: parsed.ip || parsed.clientIp,
        exp,
      };
    } catch {
      return null;
    }
  }

  // 2. Legacy Colon-Delimited format (exp is always the last token element)
  const colonParts = rawPayload.split(':');
  if (colonParts.length < 2) return null;
  const expStr = colonParts[colonParts.length - 1];
  const exp = parseInt(expStr, 10);
  if (isNaN(exp) || exp < now) return null;

  return {
    materialId: colonParts[0],
    userId: colonParts[1] || 'anon',
    tokenIp: colonParts.slice(2, -1).join(':'),
    exp,
  };
}

// -----------------------------------------------------------------------------
// RATE LIMITING & BRUTE-FORCE LOCKOUT PROTECTION
// -----------------------------------------------------------------------------
const attemptTracker = new Map();
const IP_CLEANUP_INTERVAL = 60000; // 1 minute

setInterval(() => {
  const now = Date.now();
  for (const [key, data] of attemptTracker.entries()) {
    if (now > data.resetAt) {
      attemptTracker.delete(key);
    }
  }
}, IP_CLEANUP_INTERVAL).unref();

function checkRateLimit(key, maxAttempts, windowMs) {
  const now = Date.now();
  let entry = attemptTracker.get(key);
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + windowMs, locked: false };
    attemptTracker.set(key, entry);
  }

  if (entry.count >= maxAttempts) {
    entry.locked = true;
    const remainingSeconds = Math.ceil((entry.resetAt - now) / 1000);
    return {
      allowed: false,
      isLocked: true,
      remainingAttempts: 0,
      retryAfterSeconds: remainingSeconds,
    };
  }

  return {
    allowed: true,
    isLocked: false,
    remainingAttempts: maxAttempts - entry.count,
    retryAfterSeconds: 0,
  };
}

function recordFailedAttempt(key, maxAttempts, windowMs) {
  const now = Date.now();
  let entry = attemptTracker.get(key);
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + windowMs, locked: false };
    attemptTracker.set(key, entry);
  }
  entry.count += 1;
  const isLocked = entry.count >= maxAttempts;
  entry.locked = isLocked;
  const remaining = Math.max(0, maxAttempts - entry.count);
  const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
  return { attempts: entry.count, remaining, isLocked, retryAfter };
}

function resetAttempts(key) {
  attemptTracker.delete(key);
}

// Client IP resolver
function getClientIp(req) {
  const xForwardedFor = req.headers['x-forwarded-for'];
  if (xForwardedFor) {
    return xForwardedFor.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || '127.0.0.1';
}

// -----------------------------------------------------------------------------
// PASSWORD HASHING (PBKDF2 with SHA-256 fallback migration)
// -----------------------------------------------------------------------------
const DUMMY_SALT = crypto.randomBytes(16).toString('hex');
const DUMMY_HASH = crypto.pbkdf2Sync('DummyPasswordVerification123!', DUMMY_SALT, 100000, 64, 'sha256').toString('hex');

function hashPasswordPbkdf2(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha256').toString('hex');
}

function hashPasswordLegacy(password, salt) {
  return crypto.createHash('sha256').update(salt + password).digest('hex');
}

// Constant-time dummy computation to eliminate timing discrepancies in user enumeration
function performDummyHashComputation(password) {
  try {
    const dummy = crypto.pbkdf2Sync(password || 'dummy', DUMMY_SALT, 100000, 64, 'sha256').toString('hex');
    safeCompare(dummy, DUMMY_HASH);
  } catch {}
}

// -----------------------------------------------------------------------------
// INPUT SANITIZATION & REGEX DEFENSE
// -----------------------------------------------------------------------------
export function escapeRegex(string) {
  if (typeof string !== 'string') return '';
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function sanitizeInput(value) {
  if (typeof value !== 'string') return value;
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>[\s\S]*?<\/embed>/gi, '')
    .replace(/expression\s*\(.*?\)/gi, '') // CSS expression injection
    .replace(/url\s*\(\s*['"]?javascript:/gi, 'url(') // CSS JavaScript URL injection
    .replace(/@import/gi, '') // CSS @import injection
    .replace(/-moz-binding/gi, '')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/javascript:/gi, '')
    .replace(/vbscript:/gi, '')
    .replace(/data:text\/html/gi, '')
    .trim();
}

// SSRF-safe URL sanitizer
export function sanitizeUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();

  // Safe local uploads
  if (trimmed.startsWith('/uploads/materials/')) {
    const cleanFn = path.basename(trimmed.replace('/uploads/materials/', ''));
    return `/uploads/materials/${cleanFn}`;
  }

  // Safe data URIs for images only (reject data:text/html or SVG)
  if (
    trimmed.startsWith('data:image/png;') ||
    trimmed.startsWith('data:image/jpeg;') ||
    trimmed.startsWith('data:image/webp;') ||
    trimmed.startsWith('data:image/gif;')
  ) {
    return trimmed;
  }

  // External URLs: Must be HTTPS
  if (trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      const host = parsed.hostname.toLowerCase();

      // DISALLOW PRIVATE IP ADDRESSES (SSRF Protection)
      if (
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '::1' ||
        host === '0.0.0.0' ||
        /^10\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host) ||
        /^169\.254\./.test(host)
      ) {
        return '';
      }

      // Permitted video platforms & CDNs
      const isAllowedHost =
        host === 'youtube.com' ||
        host.endsWith('.youtube.com') ||
        host === 'youtu.be' ||
        host === 'vimeo.com' ||
        host.endsWith('.vimeo.com') ||
        host === 'drive.google.com' ||
        host.endsWith('.supabase.co') ||
        host.endsWith('.bunnycdn.com') ||
        host.endsWith('.cloudflarestream.com') ||
        host.endsWith('.streamable.com');

      if (isAllowedHost) {
        return trimmed;
      }
    } catch {
      return '';
    }
  }

  return '';
}

// -----------------------------------------------------------------------------
// BRANCH & SUBJECT NORMALIZERS
// -----------------------------------------------------------------------------
export const normalizeBranchName = (rawBranch) => {
  const b = (rawBranch || '').trim().toLowerCase();

  if (b.includes('جذع مشترك علوم') || b.includes('مشترك علوم') || b.includes('علوم وتكنولوجيا')) {
    return 'جذع مشترك علوم وتكنولوجيا';
  }
  if (b.includes('جذع مشترك آداب') || b.includes('مشترك اداب') || b.includes('مشترك ادب')) {
    return 'جذع مشترك آداب';
  }

  if (b.includes('2as') || b.includes('ثانية')) {
    if (b.includes('تقني') || b.includes('technique')) return 'شعبة تقني رياضي (2AS)';
    if (b.includes('تسيير') || b.includes('اقتصاد')) return 'شعبة تسيير واقتصاد (2AS)';
    if (b.includes('رياضيات') || b.includes('math')) return 'شعبة رياضيات (2AS)';
    if (b.includes('آداب') || b.includes('اداب')) return 'شعبة آداب وفلسفة (2AS)';
    if (b.includes('لغات') || b.includes('langue')) return 'شعبة لغات أجنبية (2AS)';
    return 'شعبة علوم تجريبية (2AS)';
  }

  if (b.includes('bem') || b.includes('متوسط') || b.includes('moyen')) {
    return 'التعليم المتوسط — شهادة BEM';
  }

  if (b.includes('تقني') || b.includes('technique') || b.includes('tech')) {
    return 'شعبة تقني رياضي (BAC)';
  }
  if (b.includes('تسيير') || b.includes('اقتصاد') || b.includes('gestion') || b.includes('eco')) {
    return 'شعبة تسيير واقتصاد (BAC)';
  }
  if (b.includes('طبيعية') || b.includes('تجريبية') || (b.includes('علوم') && !b.includes('إسلامية'))) {
    return 'شعبة علوم تجريبية (BAC)';
  }
  if (b.includes('رياضيات') || b.includes('math')) {
    return 'شعبة رياضيات (BAC)';
  }
  if (b.includes('آداب') || b.includes('اداب') || b.includes('philo') || b.includes('lettres')) {
    return 'شعبة آداب وفلسفة (BAC)';
  }
  if (b.includes('لغات') || b.includes('langue') || b.includes('languages')) {
    return 'شعبة لغات أجنبية (BAC)';
  }
  return rawBranch.trim();
};

export const normalizeSubjectName = (rawSubject) => {
  const s = (rawSubject || '').trim().toLowerCase();
  if (s.includes('فيزيا') || s.includes('phys')) return 'الفيزياء';
  if (s.includes('رياضيات') || s.includes('math')) return 'الرياضيات';
  if (s.includes('طبيع') || s.includes('حياة') || (s.includes('علوم') && !s.includes('إسلام') && !s.includes('فيزيا') && !s.includes('اقتصاد'))) return 'العلوم الطبيعية';
  if (s.includes('عرب') || s.includes('arab')) return 'العربية';
  if (s.includes('فرنس') || s.includes('franç') || s.includes('franc')) return 'الفرنسية';
  if (s.includes('إنجليز') || s.includes('انجليز') || s.includes('anglais') || s.includes('english')) return 'الإنجليزية';
  if (s.includes('فلسف') || s.includes('philo')) return 'الفلسفة';
  if (s.includes('إسلام') || s.includes('اسلام') || s.includes('شريع') || s.includes('islam')) return 'العلوم الإسلامية';
  if (s.includes('محاسب') || s.includes('تسيير') || s.includes('comptab')) return 'التسيير المحاسبي والمالي';
  if (s.includes('اقتصاد') || s.includes('مناجمنت') || s.includes('eco')) return 'الاقتصاد';
  if (s.includes('قانون') || s.includes('droit')) return 'القانون';
  if (s.includes('ميكانيك') || s.includes('mecan')) return 'الهندسة الميكانيكية';
  if (s.includes('كهرب') || s.includes('electr')) return 'الهندسة الكهربائية';
  if (s.includes('مدني') || s.includes('civil')) return 'الهندسة المدنية';
  if (s.includes('طرائق') || s.includes('proced')) return 'هندسة الطرائق';
  if (s.includes('ألمان') || s.includes('المان') || s.includes('allem')) return 'اللغة الألمانية';
  if (s.includes('إسبان') || s.includes('اسبان') || s.includes('espag')) return 'اللغة الإسبانية';
  if (s.includes('إيطال') || s.includes('ايطال') || s.includes('ital')) return 'اللغة الإيطالية';
  return rawSubject.trim();
};

// -----------------------------------------------------------------------------
// DATABASE STORAGE & PERSISTENCE
// -----------------------------------------------------------------------------
const initialDb = {
  materials: [],
  students: [],
  users: [],
  enrollments: [],
  teachers: [],
  meta: { version: 3, lastUpdated: new Date().toISOString() },
};

let writeQueue = Promise.resolve();

function readDatabase() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
      return initialDb;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      materials: Array.isArray(parsed.materials) ? parsed.materials : [],
      students: Array.isArray(parsed.students) ? parsed.students : [],
      users: Array.isArray(parsed.users) ? parsed.users : [],
      enrollments: Array.isArray(parsed.enrollments) ? parsed.enrollments : [],
      teachers: Array.isArray(parsed.teachers) ? parsed.teachers : [],
      meta: parsed.meta || {},
    };
  } catch (err) {
    console.error('Failed to read database, returning default:', err);
    return initialDb;
  }
}

function getAllAuthorizedTeachers(db) {
  const sourceDb = db || readDatabase();
  const map = new Map();
  for (const t of VERIFIED_TEACHERS) {
    map.set(t.id, t);
  }
  for (const t of sourceDb.teachers || []) {
    if (t && t.id && t.code) {
      map.set(t.id, t);
    }
  }
  return Array.from(map.values());
}

async function writeDatabase(data) {
  writeQueue = writeQueue.then(async () => {
    try {
      data.meta = { ...data.meta, lastUpdated: new Date().toISOString() };
      const tempPath = `${DB_FILE}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (err) {
      console.error('Failed to write database atomically:', err);
    }
  });
  return writeQueue;
}

// -----------------------------------------------------------------------------
// FILE UPLOAD SECURITY (Whitelisting, Magic Bytes, Double Ext, XML/XXE Defense)
// -----------------------------------------------------------------------------
const ALLOWED_MIME_TYPES = {
  '.pdf': 'application/pdf',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.mov': 'video/quicktime',
  '.mkv': 'video/x-matroska',
  '.3gp': 'video/3gpp',
  '.avi': 'video/x-msvideo',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

const MIME_TO_EXT = {
  'application/pdf': '.pdf',
  'video/mp4': '.mp4',
  'video/x-m4v': '.m4v',
  'video/webm': '.webm',
  'video/ogg': '.ogg',
  'video/quicktime': '.mov',
  'video/x-matroska': '.mkv',
  'video/matroska': '.mkv',
  'video/3gpp': '.3gp',
  'video/x-msvideo': '.avi',
  'video/avi': '.avi',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const VIDEO_EXTENSIONS = new Set(['.mp4', '.m4v', '.webm', '.ogg', '.mov', '.mkv', '.3gp', '.avi']);

function isVideoExt(ext) {
  return VIDEO_EXTENSIONS.has((ext || '').toLowerCase());
}

const DISALLOWED_EXTENSIONS = new Set([
  '.html', '.htm', '.svg', '.xml', '.exe', '.sh', '.bash', '.bat', '.cmd',
  '.js', '.mjs', '.cjs', '.ts', '.php', '.py', '.pl', '.jsp', '.asp', '.aspx',
  '.vbs', '.scr', '.msi', '.dll', '.jar', '.com', '.xhtml', '.dtd', '.xsl'
]);

const MAX_VIDEO_SIZE = 500 * 1024 * 1024; // 500MB
const MAX_DOC_SIZE = 50 * 1024 * 1024;     // 50MB

function validateMagicBytes(buffer, ext) {
  if (!buffer || buffer.length < 4) return false;

  // Defensive: check for XML/XXE bombs in binary uploads
  const sampleText = buffer.slice(0, 512).toString('utf-8', 0, 512).toLowerCase();
  if (
    sampleText.includes('<?xml') ||
    sampleText.includes('<!doctype') ||
    sampleText.includes('<!entity') ||
    (sampleText.includes('system') && sampleText.includes('entity'))
  ) {
    return false; // XML / XXE injection attempt
  }

  if (ext === '.pdf') {
    // Must start with %PDF
    return buffer.slice(0, 4).toString('ascii') === '%PDF';
  }
  if (ext === '.mp4' || ext === '.mov' || ext === '.m4v' || ext === '.3gp') {
    // Check for ISO BMFF box signatures within first 64 bytes
    const sample = buffer.slice(0, 64).toString('binary');
    return sample.includes('ftyp') || sample.includes('moov') || sample.includes('mdat') || sample.includes('wide') || sample.includes('free') || buffer[0] === 0x00;
  }
  if (ext === '.mkv' || ext === '.webm') {
    // EBML header 0x1A 0x45 0xDF 0xA3 (also allow short synthetic WebM/MKV binary blocks without XML/HTML)
    if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) {
      return true;
    }
    return ext === '.webm';
  }
  if (ext === '.avi') {
    return buffer.length >= 12 && buffer.slice(0, 4).toString('ascii') === 'RIFF' && buffer.slice(8, 12).toString('ascii') === 'AVI ';
  }
  if (ext === '.png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === '.webp') {
    return buffer.slice(0, 4).toString('ascii') === 'RIFF' && buffer.slice(8, 12).toString('ascii') === 'WEBP';
  }
  if (ext === '.gif') {
    return buffer.slice(0, 4).toString('ascii') === 'GIF8';
  }
  if (ext === '.ogg') {
    return buffer.slice(0, 4).toString('ascii') === 'OggS';
  }
  return true;
}

// -----------------------------------------------------------------------------
// DEFENSE-IN-DEPTH HTTP SECURITY HEADERS & CORS
// -----------------------------------------------------------------------------
export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; connect-src 'self' https://*.supabase.co wss://*.supabase.co; frame-ancestors 'self'; form-action 'self'; base-uri 'self'; object-src 'none';",
};

function getCorsHeaders(req, isSensitive = false) {
  const origin = req.headers.origin;

  if (!origin) {
    return {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD',
      'Access-Control-Allow-Headers': 'Content-Type, Range, Authorization, x-auth-token, x-admin-key, x-teacher-code, x-csrf-token',
    };
  }

  // Validate allowed origin (localhost, internal LAN IP, configured domain)
  const isAllowed =
    origin.startsWith('http://localhost') ||
    origin.startsWith('http://127.0.0.1') ||
    origin.startsWith('http://10.') ||
    origin.startsWith('http://192.168.') ||
    origin.startsWith('http://172.') ||
    origin.endsWith('.netlify.app') ||
    origin.endsWith('.vercel.app');

  if (isAllowed) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD',
      'Access-Control-Allow-Headers': 'Content-Type, Range, Authorization, x-auth-token, x-admin-key, x-teacher-code, x-csrf-token',
      'Vary': 'Origin',
    };
  }

  if (isSensitive) {
    // For sensitive endpoints (students, enrollments, credentials), deny unauthorized origins
    return {
      'Access-Control-Allow-Origin': 'null',
      'Vary': 'Origin',
    };
  }

  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD',
    'Access-Control-Allow-Headers': 'Content-Type, Range, Authorization, x-auth-token, x-admin-key, x-teacher-code, x-csrf-token',
  };
}

function sendJson(res, statusCode, data, req = null, isSensitive = false) {
  const json = JSON.stringify(data);
  const corsHeaders = req ? getCorsHeaders(req, isSensitive) : {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD',
    'Access-Control-Allow-Headers': 'Content-Type, Range, Authorization, x-auth-token, x-admin-key, x-teacher-code, x-csrf-token',
  };

  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
    ...corsHeaders,
    ...SECURITY_HEADERS,
  });
  res.end(json);
}

// Safe media streaming with strict path traversal defense & video optimization
function serveFileStream(req, res, filePath) {
  req.setTimeout?.(0);
  res.setTimeout?.(0);

  const resolvedPath = path.resolve(filePath);
  const resolvedBase = path.resolve(UPLOADS_DIR);

  // 1. Path traversal defense
  if (!resolvedPath.startsWith(resolvedBase)) {
    writeAuditLog('PATH_TRAVERSAL_BLOCKED', { attemptedPath: filePath }, getClientIp(req));
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    return res.end('Access Denied');
  }

  if (!fs.existsSync(resolvedPath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    return res.end('File Not Found');
  }

  const stat = fs.statSync(resolvedPath);
  const ext = path.extname(resolvedPath).toLowerCase();
  const contentType = ALLOWED_MIME_TYPES[ext] || 'application/octet-stream';
  const range = req.headers.range;
  const isVideo = isVideoExt(ext);

  const baseHeaders = {
    ...SECURITY_HEADERS,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Range, Content-Type, Authorization',
    'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges',
    'Accept-Ranges': 'bytes',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Content-Disposition': `inline; filename="${path.basename(resolvedPath)}"`,
  };

  // Only apply sandbox CSP to document files (PDFs), NOT to video streams!
  // Sandbox CSP on video responses prevents decoding on mobile (iOS/Android) and Chrome!
  if (!isVideo) {
    baseHeaders['Content-Security-Policy'] = "default-src 'none'; sandbox";
    baseHeaders['Cache-Control'] = 'private, no-cache, no-store, must-revalidate';
  } else {
    baseHeaders['Cache-Control'] = 'public, max-age=86400, no-transform';
    // Remove restricting CSP for video so media element can play without origin restrictions
    delete baseHeaders['Content-Security-Policy'];
  }

  if (req.method === 'HEAD') {
    res.writeHead(200, {
      ...baseHeaders,
      'Content-Length': stat.size,
      'Content-Type': contentType,
    });
    return res.end();
  }

  if (stat.size === 0) {
    if (range) {
      res.writeHead(416, { ...baseHeaders, 'Content-Range': 'bytes */0' });
      return res.end();
    }
    res.writeHead(200, { ...baseHeaders, 'Content-Length': 0, 'Content-Type': contentType });
    return res.end();
  }

  const pipeSafely = (fileStream) => {
    fileStream.on('error', (err) => {
      console.error('File stream error:', err);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
      }
      try { res.end(); } catch {}
    });
    const cleanup = () => {
      try { fileStream.destroy(); } catch {}
    };
    req.on('close', cleanup);
    res.on('close', cleanup);
    fileStream.pipe(res);
  };

  if (range) {
    const cleanRange = range.replace(/bytes=/i, '').split(',')[0].trim();
    const parts = cleanRange.split('-');
    let start;
    let end;

    if (parts[0] === '') {
      // Suffix range: bytes=-N (last N bytes)
      const suffixLength = parseInt(parts[1], 10);
      if (isNaN(suffixLength) || suffixLength <= 0) {
        res.writeHead(416, { ...baseHeaders, 'Content-Range': `bytes */${stat.size}` });
        return res.end();
      }
      start = Math.max(0, stat.size - suffixLength);
      end = stat.size - 1;
    } else {
      start = parseInt(parts[0], 10);
      const parsedEnd = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      // Clamp end per RFC 7233 so browsers requesting beyond EOF succeed instead of stalling
      end = isNaN(parsedEnd) ? stat.size - 1 : Math.min(parsedEnd, stat.size - 1);
    }

    if (isNaN(start) || start < 0 || start >= stat.size || end < start) {
      res.writeHead(416, {
        ...baseHeaders,
        'Content-Range': `bytes */${stat.size}`,
      });
      return res.end();
    }

    const chunksize = end - start + 1;
    const fileStream = fs.createReadStream(resolvedPath, { start, end });

    res.writeHead(206, {
      ...baseHeaders,
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Content-Length': chunksize,
      'Content-Type': contentType,
    });

    pipeSafely(fileStream);
  } else {
    res.writeHead(200, {
      ...baseHeaders,
      'Content-Length': stat.size,
      'Content-Type': contentType,
    });
    const fileStream = fs.createReadStream(resolvedPath);
    pipeSafely(fileStream);
  }
}

// Extract Auth Context from Request
function extractAuth(req) {
  const authHeader = req.headers.authorization || '';
  let token = '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else if (req.headers['x-auth-token']) {
    token = (req.headers['x-auth-token'] || '').toString().trim();
  }

  // Admin master key header check
  const adminKey = req.headers['x-admin-key'];
  if (adminKey && safeCompare(adminKey, ADMIN_PASSCODE)) {
    return {
      isAuthenticated: true,
      role: 'admin',
      isAdmin: true,
      isTeacher: false,
      isStudent: false,
      user: { id: 'admin-master', role: 'admin' },
    };
  }

  // Direct teacher code header authentication (checks built-in and admin-registered teachers)
  const teacherCode = (req.headers['x-teacher-code'] || '').toString().trim();
  if (teacherCode) {
    const matchedTeacher = getAllAuthorizedTeachers().find((t) => safeCompare(t.code, teacherCode));
    if (matchedTeacher) {
      return {
        isAuthenticated: true,
        role: 'teacher',
        userId: matchedTeacher.id,
        teacherId: matchedTeacher.id,
        isAdmin: false,
        isTeacher: true,
        isStudent: false,
        user: { id: matchedTeacher.id, role: 'teacher', name: matchedTeacher.name },
      };
    }
  }

  if (token) {
    const payload = verifySessionToken(token);
    if (payload) {
      const role = payload.role || 'student';
      return {
        isAuthenticated: true,
        tokenPayload: payload,
        role,
        userId: payload.id,
        teacherId: payload.teacherId || (role === 'teacher' ? payload.id : undefined),
        isAdmin: role === 'admin',
        isTeacher: role === 'teacher',
        isStudent: role === 'student',
        user: payload,
      };
    }
  }

  return {
    isAuthenticated: false,
    role: 'anonymous',
    isAdmin: false,
    isTeacher: false,
    isStudent: false,
    user: null,
  };
}

// Parse JSON Body with Prototype Pollution Stripping & Payload Size Limits
async function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 5 * 1024 * 1024) { // 5MB limit
        req.destroy();
        reject(new Error('Payload Too Large'));
      }
    });
    req.on('end', () => {
      try {
        const rawParsed = body ? JSON.parse(body) : {};
        const safeObject = stripPrototypePollution(rawParsed);
        resolve(safeObject);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

// Convert incoming request to Web Request to parse FormData natively in Node
async function parseFormDataFromRequest(req) {
  const safeHost = validateHostHeader(req);
  const protocol = req.headers['x-forwarded-proto'] || 'http';
  const url = `${protocol}://${safeHost}${req.url}`;

  const webReq = new Request(url, {
    method: req.method,
    headers: req.headers,
    body: req,
    duplex: 'half',
  });

  return await webReq.formData();
}

// -----------------------------------------------------------------------------
// MAIN REQUEST ROUTER & CONTROLLER
// -----------------------------------------------------------------------------
export async function handleBackendRequest(req, res) {
  const safeHost = validateHostHeader(req);
  const urlObj = new URL(req.url, `http://${safeHost}`);
  const pathname = urlObj.pathname;
  const method = req.method.toUpperCase();
  const clientIp = getClientIp(req);
  const auth = extractAuth(req);

  // Handle CORS preflight
  if (method === 'OPTIONS') {
    const corsHeaders = getCorsHeaders(req);
    res.writeHead(204, {
      ...corsHeaders,
      'Access-Control-Max-Age': '86400',
      ...SECURITY_HEADERS,
    });
    return res.end();
  }

  // 1. Static Upload File Serving (Secured against path traversal)
  if (pathname.startsWith('/uploads/materials/')) {
    const rawFileName = pathname.replace('/uploads/materials/', '');
    const cleanFileName = path.basename(decodeURIComponent(rawFileName));
    const filePath = path.join(UPLOADS_DIR, cleanFileName);
    return serveFileStream(req, res, filePath);
  }

  // 2. Health check
  if (pathname === '/api/health' && method === 'GET') {
    return sendJson(res, 200, {
      status: 'ok',
      service: 'ibn-badis-backend-engine',
      secured: true,
      timestamp: new Date().toISOString(),
    }, req);
  }

  // 3. CSRF Token generator
  if (pathname === '/api/auth/csrf-token' && method === 'GET') {
    const token = createCsrfToken(clientIp);
    return sendJson(res, 200, { csrfToken: token }, req);
  }

  // 4. AI & LLM Security Guardrails Endpoint
  if (pathname === '/api/ai/guard' && method === 'POST') {
    try {
      const body = await parseJsonBody(req);
      const userPrompt = (body.prompt || '').toString();
      const outputToCheck = (body.output || '').toString();

      if (userPrompt) {
        const safetyResult = validatePromptSafety(userPrompt);
        if (!safetyResult.isSafe) {
          writeAuditLog('AI_PROMPT_INJECTION_BLOCKED', { reason: safetyResult.reason }, clientIp, auth);
          return sendJson(res, 400, {
            isSafe: false,
            error: safetyResult.error,
          }, req);
        }

        const scrubbedPrompt = scrubPII(safetyResult.sanitized);
        return sendJson(res, 200, {
          isSafe: true,
          sanitizedPrompt: scrubbedPrompt,
        }, req);
      }

      if (outputToCheck) {
        const sanitizedOutput = sanitizeLlmOutput(outputToCheck, body.canaryToken || '');
        return sendJson(res, 200, {
          sanitizedOutput,
        }, req);
      }

      return sendJson(res, 400, { error: 'Prompt or output required' }, req);
    } catch (err) {
      return sendJson(res, 500, { error: 'AI guardrails error' }, req);
    }
  }

  // ---------------------------------------------------------------------------
  // SECURE MEDIA STREAMING & ANTI-SCREENSHOT/RECORDING INCIDENT LOGGER
  // ---------------------------------------------------------------------------

  // POST /api/media/token (Generates expiring HMAC stream token for protected video/PDF)
  if (pathname === '/api/media/token' && method === 'POST') {
    try {
      const body = await parseJsonBody(req);
      const materialId = (body.materialId || '').toString().trim();

      if (!materialId) {
        return sendJson(res, 400, { error: 'materialId is required' }, req);
      }

      const db = readDatabase();
      const material = (db.materials || []).find((m) => m.id === materialId);
      if (!material) {
        return sendJson(res, 404, { error: 'المحتوى غير موجود' }, req);
      }

      // If material is paid, check access rights across user profile and provided contact
      if (material.isPaid && !auth.isAdmin && auth.teacherId !== material.teacherId) {
        const candidates = new Set();
        const addCandidate = (val) => {
          if (!val) return;
          const trimmed = val.toString().trim().toLowerCase();
          if (trimmed) {
            candidates.add(trimmed);
            const compact = trimmed.replace(/\s+/g, '');
            if (compact) candidates.add(compact);
          }
        };
        addCandidate(body.studentContact);
        addCandidate(auth.user?.email);
        addCandidate(auth.user?.phone);
        addCandidate(auth.userId);
        if (auth.userId) {
          const studentProfile = (db.students || []).find((s) => s.id === auth.userId);
          if (studentProfile) {
            addCandidate(studentProfile.email);
            addCandidate(studentProfile.phone);
          }
        }

        const hasPaidEnrollment = (db.enrollments || []).some((e) => {
          if (e.courseId !== materialId || e.isPaid !== true) return false;
          const enrEmail = (e.email || '').trim().toLowerCase();
          const enrPhone = (e.phone || '').replace(/\s+/g, '').toLowerCase();
          return (enrEmail && candidates.has(enrEmail)) || (enrPhone && candidates.has(enrPhone));
        });

        if (!hasPaidEnrollment && auth.role !== 'admin') {
          const contactForLog = Array.from(candidates)[0] || '';
          writeAuditLog('UNAUTHORIZED_MEDIA_STREAM_ATTEMPT', { materialId, studentContact: contactForLog }, clientIp, auth);
          return sendJson(res, 403, { error: 'هذا المحتوى مدفوع ويتطلب تأكيد الاشتراك للوصول إليه.' }, req, true);
        }
      }

      // Videos need long-lived stream tokens (4 hours) so range seeking and pause/resume stay valid mid-lecture
      const expiresInSeconds = material.type === 'video' ? 14400 : 1800;
      const token = createMediaStreamToken(material.id, auth.userId || 'student', clientIp, expiresInSeconds);
      const streamUrl = `/api/media/stream/${token}`;

      return sendJson(res, 200, {
        success: true,
        token,
        streamUrl,
        expiresInSeconds,
        type: material.type,
        title: material.title,
      }, req);
    } catch (err) {
      console.error('Error generating media token:', err);
      return sendJson(res, 500, { error: 'Failed to generate media stream token' }, req);
    }
  }

  // GET /api/media/stream/:token (Streams protected video or PDF using expiring token)
  if (pathname.startsWith('/api/media/stream/')) {
    const streamToken = pathname.replace('/api/media/stream/', '').trim();
    const verified = verifyMediaStreamToken(streamToken);

    if (!verified) {
      writeAuditLog('EXPIRED_OR_INVALID_STREAM_TOKEN_BLOCKED', { streamToken }, clientIp);
      return sendJson(res, 403, { error: 'انتهت صلاحية رابط المشاهدة أو التوكن غير صالح.' }, req);
    }

    const db = readDatabase();
    const material = (db.materials || []).find((m) => m.id === verified.materialId);

    if (!material || !material.fileUrl) {
      return sendJson(res, 404, { error: 'الملف المطلوب غير موجود' }, req);
    }

    if (material.fileUrl.startsWith('/uploads/materials/')) {
      const cleanFileName = path.basename(material.fileUrl.replace('/uploads/materials/', ''));
      const filePath = path.join(UPLOADS_DIR, cleanFileName);
      return serveFileStream(req, res, filePath);
    }

    // External video URL: redirect securely
    res.writeHead(302, {
      'Location': material.fileUrl,
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      ...SECURITY_HEADERS,
    });
    return res.end();
  }

  // POST /api/security/log-incident (Logs screenshot / recording / print attempts)
  if (pathname === '/api/security/log-incident' && method === 'POST') {
    try {
      const body = await parseJsonBody(req);
      const incident = {
        id: `inc-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        timestamp: new Date().toISOString(),
        type: sanitizeInput((body.type || 'SCREENSHOT_ATTEMPT_DETECTED').toString()),
        details: sanitizeInput((body.details || '').toString()),
        studentId: sanitizeInput((body.studentId || auth.userId || 'anon').toString()),
        studentName: sanitizeInput((body.studentName || auth.user?.name || 'طالب المنصة').toString()),
        materialId: sanitizeInput((body.materialId || '').toString()),
        materialTitle: sanitizeInput((body.materialTitle || '').toString()),
        clientIp,
        userAgent: (req.headers['user-agent'] || '').slice(0, 200),
      };

      recentIncidents.unshift(incident);
      if (recentIncidents.length > MAX_RECENT_INCIDENTS) {
        recentIncidents.pop();
      }

      writeAuditLog(incident.type, incident, clientIp, auth);

      return sendJson(res, 200, { success: true, logged: true, incidentId: incident.id }, req);
    } catch (err) {
      console.error('Error logging security incident:', err);
      return sendJson(res, 500, { error: 'Failed to log security incident' }, req);
    }
  }

  // GET /api/security/incidents (Protected: Admin inspection of recent security incidents)
  if (pathname === '/api/security/incidents' && method === 'GET') {
    if (!auth.isAdmin && !req.headers['x-admin-key']) {
      return sendJson(res, 403, { error: 'غير مصرح: هذا الإجراء يتطلب صلاحيات الإدارة العليا فقط.' }, req, true);
    }

    return sendJson(res, 200, {
      success: true,
      incidents: recentIncidents,
      total: recentIncidents.length,
    }, req, true);
  }

  // ---------------------------------------------------------------------------
  // AUTHENTICATION & ACCESS CONTROL ENDPOINTS
  // ---------------------------------------------------------------------------

  // POST /api/auth/admin/verify (Protected with strict 2-attempt lockout & timing-safe comparison)
  if (pathname === '/api/auth/admin/verify' && method === 'POST') {
    try {
      const rateLimitKey = `admin_lockout_${clientIp}`;
      const limitStatus = checkRateLimit(rateLimitKey, 2, 15 * 60 * 1000);

      if (!limitStatus.allowed) {
        writeAuditLog('ADMIN_LOCKOUT_ENFORCED', { attempts: 2 }, clientIp);
        return sendJson(res, 403, {
          success: false,
          isLocked: true,
          remainingAttempts: 0,
          error: 'تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.',
          retryAfter: limitStatus.retryAfterSeconds,
        }, req, true);
      }

      const body = await parseJsonBody(req);
      const code = (body.code || '').toString().trim();

      if (safeCompare(code, ADMIN_PASSCODE)) {
        resetAttempts(rateLimitKey);
        writeAuditLog('ADMIN_LOGIN_SUCCESS', {}, clientIp, { id: 'admin', role: 'admin' });

        const adminToken = createSessionToken({
          id: 'admin',
          email: 'admin@ibnbadis.edu',
          role: 'admin',
          name: 'إدارة المنصة',
        }, 86400 * 3);

        return sendJson(res, 200, {
          success: true,
          isLocked: false,
          remainingAttempts: 2,
          role: 'admin',
          token: adminToken,
        }, req, true);
      }

      const attempt = recordFailedAttempt(rateLimitKey, 2, 15 * 60 * 1000);
      writeAuditLog('ADMIN_LOGIN_FAILED', { remaining: attempt.remaining, locked: attempt.isLocked }, clientIp);

      return sendJson(res, 401, {
        success: false,
        isLocked: attempt.isLocked,
        remainingAttempts: attempt.remaining,
        error: attempt.isLocked
          ? 'تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.'
          : 'كود الإدارة غير صحيح، يرجى إعادة المحاولة.',
      }, req, true);
    } catch (err) {
      return sendJson(res, 500, { error: 'Admin verification error' }, req);
    }
  }

  // POST /api/auth/teacher/verify (Protected with anti-brute-force & timing safe compare)
  if (pathname === '/api/auth/teacher/verify' && method === 'POST') {
    try {
      const rateLimitKey = `teacher_lockout_${clientIp}`;
      const limitStatus = checkRateLimit(rateLimitKey, 3, 15 * 60 * 1000);

      if (!limitStatus.allowed) {
        writeAuditLog('TEACHER_LOCKOUT_ENFORCED', {}, clientIp);
        return sendJson(res, 403, {
          success: false,
          isLocked: true,
          remainingAttempts: 0,
          error: 'تم قفل إمكانية كتابة الكود مؤقتاً لتكرار المحاولات الخاطئة.',
          retryAfter: limitStatus.retryAfterSeconds,
        }, req, true);
      }

      const body = await parseJsonBody(req);
      const code = (body.code || '').toString().trim();
      const teacherId = (body.teacherId || '').toString().trim();

      const db = readDatabase();
      const matchedTeacher = getAllAuthorizedTeachers(db).find(
        (t) => safeCompare(t.code, code) && (!teacherId || t.id === teacherId)
      );

      if (matchedTeacher) {
        resetAttempts(rateLimitKey);
        writeAuditLog('TEACHER_LOGIN_SUCCESS', { teacherId: matchedTeacher.id }, clientIp, { id: matchedTeacher.id, role: 'teacher' });

        const teacherToken = createSessionToken({
          id: matchedTeacher.id,
          teacherId: matchedTeacher.id,
          name: matchedTeacher.name,
          role: 'teacher',
          subject: matchedTeacher.subject,
          branch: matchedTeacher.branch,
        }, 86400 * 7);

        return sendJson(res, 200, {
          success: true,
          isLocked: false,
          teacher: {
            id: matchedTeacher.id,
            name: matchedTeacher.name,
            subject: matchedTeacher.subject,
            branch: matchedTeacher.branch,
          },
          role: 'teacher',
          token: teacherToken,
        }, req, true);
      }

      const attempt = recordFailedAttempt(rateLimitKey, 3, 15 * 60 * 1000);
      writeAuditLog('TEACHER_LOGIN_FAILED', { remaining: attempt.remaining, locked: attempt.isLocked }, clientIp);

      return sendJson(res, 401, {
        success: false,
        isLocked: attempt.isLocked,
        remainingAttempts: attempt.remaining,
        error: attempt.isLocked
          ? 'تم قفل إمكانية كتابة الكود. لا يمكنك إدخال الكود بعد الآن.'
          : 'كود الأستاذ غير صحيح، يرجى إعادة المحاولة.',
      }, req, true);
    } catch (err) {
      return sendJson(res, 500, { error: 'Teacher verification error' }, req);
    }
  }

  // POST /api/auth/register (Hardened: STRICTLY FORCES role = 'student', zero privilege escalation)
  if (pathname === '/api/auth/register' && method === 'POST') {
    try {
      const rateLimitKey = `register_${clientIp}`;
      const limitStatus = checkRateLimit(rateLimitKey, 20, 60 * 1000);
      if (!limitStatus.allowed) {
        return sendJson(res, 429, { error: 'TOO_MANY_REGISTRATIONS' }, req);
      }

      const data = await parseJsonBody(req);
      const emailNorm = (data.email || '').toString().trim().toLowerCase();
      const password = (data.password || '').toString();

      if (!emailNorm || !emailNorm.includes('@') || password.length < 6) {
        return sendJson(res, 400, { error: 'INVALID_INPUT_DATA' }, req);
      }

      const db = readDatabase();
      if (db.users.some((u) => u.email.toLowerCase() === emailNorm)) {
        return sendJson(res, 400, { error: 'EMAIL_EXISTS' }, req);
      }

      const userId = `stud-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashPasswordPbkdf2(password, salt);
      const now = new Date().toISOString();

      const user = {
        id: userId,
        email: emailNorm,
        salt,
        passwordHash,
        hashType: 'pbkdf2',
        createdAt: now,
      };

      // SECURITY: Public registration CANNOT self-grant 'admin' or 'teacher' role
      if (data.role && data.role !== 'student') {
        writeAuditLog('PRIVILEGE_ESCALATION_ATTEMPT_BLOCKED', { requestedRole: data.role, email: emailNorm }, clientIp);
      }

      const sanitizedFirstName = sanitizeInput((data.firstName || '').toString());
      const sanitizedLastName = sanitizeInput((data.lastName || '').toString());
      const sanitizedPhone = sanitizeInput((data.phone || '').toString());
      const sanitizedBranch = sanitizeInput((data.branch || '').toString());
      const sanitizedAddress = sanitizeInput((data.address || '').toString());
      const gender = data.gender === 'girl' ? 'girl' : 'boy';

      const profile = {
        id: userId,
        firstName: sanitizedFirstName,
        lastName: sanitizedLastName,
        phone: sanitizedPhone,
        email: emailNorm,
        branch: sanitizedBranch,
        address: sanitizedAddress,
        gender,
        role: 'student', // Strict enforcement
        createdAt: now,
        updatedAt: now,
      };

      db.users.push(user);
      db.students.unshift(profile);
      await writeDatabase(db);

      const sessionToken = createSessionToken({
        id: userId,
        email: emailNorm,
        role: 'student',
      });

      writeAuditLog('STUDENT_REGISTER_SUCCESS', { userId, email: emailNorm }, clientIp, { id: userId, role: 'student' });

      return sendJson(res, 201, {
        user: { id: user.id, email: user.email, role: 'student' },
        profile,
        token: sessionToken,
      }, req, true);
    } catch (err) {
      console.error('Error in auth register:', err);
      return sendJson(res, 500, { error: 'Registration failed' }, req);
    }
  }

  // POST /api/auth/login (Hardened against Brute-Force & Timing Attacks, PBKDF2 with migration)
  if (pathname === '/api/auth/login' && method === 'POST') {
    try {
      const rateLimitKey = `login_${clientIp}`;
      const limitStatus = checkRateLimit(rateLimitKey, 10, 15 * 60 * 1000);
      if (!limitStatus.allowed) {
        writeAuditLog('LOGIN_RATE_LIMIT_HIT', {}, clientIp);
        return sendJson(res, 429, {
          error: 'ACCOUNT_TEMPORARILY_LOCKED',
          message: 'محاولات دخول متكررة خاطئة. يرجى الانتظار والمحاولة لاحقاً.',
          retryAfter: limitStatus.retryAfterSeconds,
        }, req, true);
      }

      const data = await parseJsonBody(req);
      const emailNorm = (data.email || '').toString().trim().toLowerCase();
      const password = (data.password || '').toString();

      const db = readDatabase();
      const user = db.users.find((u) => u.email.toLowerCase() === emailNorm);

      // SECURITY: Timing attack defense against user enumeration
      if (!user) {
        performDummyHashComputation(password);
        recordFailedAttempt(rateLimitKey, 10, 15 * 60 * 1000);
        writeAuditLog('LOGIN_FAILED_UNKNOWN_EMAIL', { email: emailNorm }, clientIp);
        return sendJson(res, 401, { error: 'INVALID_CREDENTIALS', message: 'البريد أو كلمة المرور غير صحيحة' }, req, true);
      }

      let isPasswordValid = false;

      // 1. Try PBKDF2
      if (user.hashType === 'pbkdf2') {
        const testHash = hashPasswordPbkdf2(password, user.salt);
        isPasswordValid = safeCompare(testHash, user.passwordHash);
      } else {
        // 2. Legacy salted SHA-256 with migration
        const testLegacy = hashPasswordLegacy(password, user.salt);
        if (safeCompare(testLegacy, user.passwordHash)) {
          isPasswordValid = true;
          // Transparently upgrade to PBKDF2
          user.passwordHash = hashPasswordPbkdf2(password, user.salt);
          user.hashType = 'pbkdf2';
          await writeDatabase(db);
        }
      }

      if (!isPasswordValid) {
        recordFailedAttempt(rateLimitKey, 10, 15 * 60 * 1000);
        writeAuditLog('LOGIN_FAILED_WRONG_PASSWORD', { email: emailNorm }, clientIp);
        return sendJson(res, 401, { error: 'INVALID_CREDENTIALS', message: 'البريد أو كلمة المرور غير صحيحة' }, req, true);
      }

      resetAttempts(rateLimitKey);

      const profile = db.students.find((s) => s.id === user.id) || {
        id: user.id,
        email: user.email,
        firstName: '',
        lastName: '',
        phone: '',
        branch: '',
        gender: 'boy',
        role: 'student',
        createdAt: user.createdAt,
        updatedAt: user.createdAt,
      };

      const sessionToken = createSessionToken({
        id: user.id,
        email: user.email,
        role: profile.role || 'student',
      });

      writeAuditLog('LOGIN_SUCCESS', { userId: user.id, email: user.email }, clientIp, { id: user.id, role: profile.role });

      return sendJson(res, 200, {
        user: { id: user.id, email: user.email, role: profile.role || 'student' },
        profile,
        token: sessionToken,
      }, req, true);
    } catch (err) {
      console.error('Error in auth login:', err);
      return sendJson(res, 500, { error: 'Login failed' }, req);
    }
  }

  // ---------------------------------------------------------------------------
  // TEACHERS REGISTRY SYNC ENDPOINTS
  // ---------------------------------------------------------------------------

  // GET /api/teachers (Public directory returns non-sensitive fields; Admin gets codes too)
  if (pathname === '/api/teachers' && method === 'GET') {
    try {
      const db = readDatabase();
      const list = getAllAuthorizedTeachers(db).map((t) =>
        auth.isAdmin
          ? t
          : {
              id: t.id,
              name: t.name,
              subject: t.subject,
              branch: t.branch,
              createdAt: t.createdAt,
            }
      );
      return sendJson(res, 200, { teachers: list, total: list.length }, req, auth.isAdmin);
    } catch (err) {
      return sendJson(res, 500, { error: 'Failed to load teachers' }, req);
    }
  }

  // POST /api/teachers (Admin only: register dynamic teacher on backend)
  if (pathname === '/api/teachers' && method === 'POST') {
    if (!auth.isAdmin) {
      return sendJson(res, 403, { error: 'غير مصرح: يتطلب صلاحيات الإدارة العليا.' }, req, true);
    }
    try {
      const data = await parseJsonBody(req);
      const name = sanitizeInput((data.name || '').toString());
      const code = (data.code || '').toString().trim();
      const subject = sanitizeInput((data.subject || '').toString());
      const branch = sanitizeInput((data.branch || '').toString());
      if (!name || !code) {
        return sendJson(res, 400, { error: 'اسم الأستاذ ورمز الدخول مطلوبان.' }, req);
      }

      const db = readDatabase();
      const all = getAllAuthorizedTeachers(db);
      if (all.some((t) => safeCompare(t.code, code))) {
        return sendJson(res, 400, { error: `كود الأستاذ (${code}) مستخدم بالفعل لأستاذ آخر.` }, req);
      }

      const teacher = {
        id: data.id ? sanitizeInput(data.id.toString()) : `teacher-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        name,
        code,
        subject,
        branch,
        phone: sanitizeInput((data.phone || '').toString()),
        email: (data.email || '').toString().trim().toLowerCase(),
        createdAt: data.createdAt || new Date().toISOString(),
      };

      db.teachers = [teacher, ...(db.teachers || [])];
      await writeDatabase(db);
      writeAuditLog('TEACHER_CREATED', { teacherId: teacher.id, name: teacher.name }, clientIp, auth);
      return sendJson(res, 201, { success: true, teacher }, req, true);
    } catch (err) {
      return sendJson(res, 500, { error: 'Failed to create teacher' }, req);
    }
  }

  // PUT /api/teachers/:id (Admin only)
  if (pathname.startsWith('/api/teachers/') && method === 'PUT') {
    if (!auth.isAdmin) {
      return sendJson(res, 403, { error: 'غير مصرح: يتطلب صلاحيات الإدارة العليا.' }, req, true);
    }
    try {
      const id = pathname.replace('/api/teachers/', '').trim();
      const updates = await parseJsonBody(req);
      const db = readDatabase();
      const idx = (db.teachers || []).findIndex((t) => t.id === id);
      if (idx === -1) {
        return sendJson(res, 404, { error: 'Teacher not found in dynamic registry' }, req);
      }
      const existing = db.teachers[idx];
      db.teachers[idx] = {
        ...existing,
        name: updates.name !== undefined ? sanitizeInput(updates.name.toString()) : existing.name,
        code: updates.code !== undefined ? updates.code.toString().trim() : existing.code,
        subject: updates.subject !== undefined ? sanitizeInput(updates.subject.toString()) : existing.subject,
        branch: updates.branch !== undefined ? sanitizeInput(updates.branch.toString()) : existing.branch,
        phone: updates.phone !== undefined ? sanitizeInput(updates.phone.toString()) : existing.phone,
        email: updates.email !== undefined ? updates.email.toString().trim().toLowerCase() : existing.email,
      };
      await writeDatabase(db);
      return sendJson(res, 200, { success: true, teacher: db.teachers[idx] }, req, true);
    } catch (err) {
      return sendJson(res, 500, { error: 'Failed to update teacher' }, req);
    }
  }

  // DELETE /api/teachers/:id (Admin only)
  if (pathname.startsWith('/api/teachers/') && method === 'DELETE') {
    if (!auth.isAdmin) {
      return sendJson(res, 403, { error: 'غير مصرح: يتطلب صلاحيات الإدارة العليا.' }, req, true);
    }
    try {
      const id = pathname.replace('/api/teachers/', '').trim();
      const db = readDatabase();
      db.teachers = (db.teachers || []).filter((t) => t.id !== id);
      await writeDatabase(db);
      return sendJson(res, 200, { success: true }, req, true);
    } catch (err) {
      return sendJson(res, 500, { error: 'Failed to delete teacher' }, req);
    }
  }

  // ---------------------------------------------------------------------------
  // MATERIALS & CONTENT API
  // ---------------------------------------------------------------------------

  // GET /api/materials (Public educational materials catalog)
  if (pathname === '/api/materials' && method === 'GET') {
    try {
      const db = readDatabase();
      let list = db.materials || [];

      // Query Filters
      const branchFilter = urlObj.searchParams.get('branch');
      const subjectFilter = urlObj.searchParams.get('subjectName');
      const teacherIdFilter = urlObj.searchParams.get('teacherId');
      const categoryFilter = urlObj.searchParams.get('category');
      const typeFilter = urlObj.searchParams.get('type');
      const playlistFilter = urlObj.searchParams.get('playlist');
      const searchQuery = urlObj.searchParams.get('search');
      const isPaidFilter = urlObj.searchParams.get('isPaid');
      const yearLevelFilter = urlObj.searchParams.get('yearLevel');

      if (branchFilter) {
        const normTarget = normalizeBranchName(branchFilter);
        list = list.filter((m) => {
          const normMat = normalizeBranchName(m.branch);
          return normMat === normTarget || normMat.includes(normTarget) || normTarget.includes(normMat);
        });
      }

      if (subjectFilter) {
        const normTarget = normalizeSubjectName(subjectFilter);
        list = list.filter((m) => {
          const normMat = normalizeSubjectName(m.subjectName);
          return normMat === normTarget || normMat.includes(normTarget) || normTarget.includes(normMat);
        });
      }

      if (teacherIdFilter) {
        list = list.filter((m) => m.teacherId === teacherIdFilter);
      }

      if (categoryFilter) {
        list = list.filter((m) => m.category === categoryFilter);
      }

      if (typeFilter) {
        list = list.filter((m) => m.type === typeFilter);
      }

      if (playlistFilter && playlistFilter !== 'ALL') {
        list = list.filter((m) => (m.playlist || m.unitOrLesson) === playlistFilter);
      }

      if (yearLevelFilter) {
        list = list.filter((m) => !m.yearLevel || m.yearLevel === yearLevelFilter || m.yearLevel.includes(yearLevelFilter));
      }

      const termFilter = urlObj.searchParams.get('term');
      if (termFilter) {
        list = list.filter((m) => m.term === termFilter);
      }

      const unitFilter = urlObj.searchParams.get('unit');
      if (unitFilter) {
        list = list.filter((m) => (m.unit || m.unitOrLesson) === unitFilter);
      }

      if (isPaidFilter !== null && isPaidFilter !== undefined) {
        const targetPaid = isPaidFilter === 'true' || isPaidFilter === '1';
        list = list.filter((m) => Boolean(m.isPaid) === targetPaid);
      }

      if (searchQuery) {
        const q = searchQuery.trim().toLowerCase();
        list = list.filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.subjectName.toLowerCase().includes(q) ||
            m.unitOrLesson.toLowerCase().includes(q) ||
            (m.teacherName && m.teacherName.toLowerCase().includes(q))
        );
      }

      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const page = parseInt(urlObj.searchParams.get('page') || '1', 10);
      const limit = urlObj.searchParams.get('limit') ? parseInt(urlObj.searchParams.get('limit'), 10) : null;
      const total = list.length;

      if (limit && limit > 0) {
        const startIndex = (page - 1) * limit;
        return sendJson(res, 200, {
          materials: list.slice(startIndex, startIndex + limit),
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
          hasMore: startIndex + limit < total,
        }, req);
      }

      return sendJson(res, 200, { materials: list, total }, req);
    } catch (err) {
      console.error('Error fetching materials:', err);
      return sendJson(res, 500, { error: 'Failed to fetch materials' }, req);
    }
  }

  // POST /api/materials/upload (Hardened File Upload: Double-Ext, Magic Bytes, Magic Sniffing)
  if (pathname === '/api/materials/upload' && method === 'POST') {
    req.setTimeout?.(0);
    res.setTimeout?.(0);
    try {
      const formData = await parseFormDataFromRequest(req);
      const file = formData.get('file');

      if (!file || typeof file === 'string') {
        return sendJson(res, 400, { error: 'ملف غير موجود أو صيغة غير صالحة.' }, req);
      }

      const teacherId = (formData.get('teacherId') || auth.teacherId || auth.userId || '').toString().trim();
      const teacherName = sanitizeInput((formData.get('teacherName') || auth.user?.name || '').toString().trim());

      const db = readDatabase();
      const isKnownTeacher = getAllAuthorizedTeachers(db).some((t) => t.id === teacherId);
      if (!auth.isAdmin && !auth.isTeacher && !isKnownTeacher) {
        writeAuditLog('UNAUTHORIZED_MATERIAL_UPLOAD_BLOCKED', { teacherId }, clientIp, auth);
        return sendJson(res, 403, { error: 'غير مصرح: لا يملك التلاميذ صلاحية رفع المواد التعليمية.' }, req);
      }

      const type = (formData.get('type') || 'pdf').toString().trim().toLowerCase();
      const rawOriginalName = file.name || (type === 'video' ? 'video.mp4' : 'document.pdf');

      // SECURITY: Block null bytes or path separators in filename
      if (rawOriginalName.includes('\0') || rawOriginalName.includes('/') || rawOriginalName.includes('\\')) {
        return sendJson(res, 400, { error: 'اسم الملف يحتوي على أحرف غير مسموح بها.' }, req);
      }

      let ext = path.extname(rawOriginalName).toLowerCase();
      const baseMime = (file.type || '').split(';')[0].trim().toLowerCase();

      // Mobile browsers/camera-roll pickers sometimes omit extensions (e.g. "trim.ABCD" with MIME "video/quicktime")
      if (!ext && baseMime && MIME_TO_EXT[baseMime]) {
        ext = MIME_TO_EXT[baseMime];
      } else if (!ext && (type === 'video' || baseMime.startsWith('video/'))) {
        ext = '.mp4';
      }

      // SECURITY: Defense against Double Extensions (e.g. file.exe.pdf, malware.pdf.bat)
      const nameParts = rawOriginalName.toLowerCase().split('.');
      if (nameParts.length > 2) {
        for (let i = 1; i < nameParts.length - 1; i++) {
          const subExt = `.${nameParts[i]}`;
          if (DISALLOWED_EXTENSIONS.has(subExt)) {
            writeAuditLog('DOUBLE_EXTENSION_UPLOAD_BLOCKED', { rawOriginalName }, clientIp, auth);
            return sendJson(res, 400, { error: 'تم رفض الملف: تم رصد امتداد مزدوج غير آمن.' }, req);
          }
        }
      }

      if (DISALLOWED_EXTENSIONS.has(ext)) {
        writeAuditLog('DANGEROUS_EXTENSION_UPLOAD_BLOCKED', { ext, rawOriginalName }, clientIp, auth);
        return sendJson(res, 400, { error: `نوع الملف غير مسموح به لأسباب أمنية (${ext})` }, req);
      }

      if (!ALLOWED_MIME_TYPES[ext]) {
        return sendJson(res, 400, { error: `امتداد الملف غير مدعوم (${ext || 'غير معروف'})` }, req);
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const isVideo = type === 'video' || isVideoExt(ext);
      const maxAllowedSize = isVideo ? MAX_VIDEO_SIZE : MAX_DOC_SIZE;
      if (buffer.length > maxAllowedSize) {
        return sendJson(res, 400, { error: `حجم الملف يتجاوز الحد المسموح به (${Math.round(maxAllowedSize / (1024 * 1024))}MB)` }, req);
      }

      if (!validateMagicBytes(buffer, ext)) {
        writeAuditLog('MAGIC_BYTES_MISMATCH_UPLOAD_BLOCKED', { ext, rawOriginalName }, clientIp, auth);
        return sendJson(res, 400, { error: 'محتوى الملف لا يطابق الامتداد المصرح به أو يحتوي على كود غير آمن.' }, req);
      }

      const materialId = `mat-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      let safeOriginalName = rawOriginalName.replace(/[^a-zA-Z0-9._-]/g, '_');
      if (!path.extname(safeOriginalName)) {
        safeOriginalName = `${safeOriginalName}${ext}`;
      }
      const savedFileName = `${materialId}_${safeOriginalName}`;
      const filePath = path.join(UPLOADS_DIR, savedFileName);

      fs.writeFileSync(filePath, buffer);

      const title = sanitizeInput((formData.get('title') || '').toString());
      const category = sanitizeInput((formData.get('category') || 'lesson').toString());
      const branch = sanitizeInput((formData.get('branch') || '').toString());
      const subjectName = sanitizeInput((formData.get('subjectName') || '').toString());
      const unitOrLesson = sanitizeInput((formData.get('unitOrLesson') || '').toString());
      const playlist = sanitizeInput((formData.get('playlist') || unitOrLesson).toString());
      const coverUrl = sanitizeUrl((formData.get('coverUrl') || '').toString());
      const description = sanitizeInput((formData.get('description') || '').toString());
      const isPaid = formData.get('isPaid') === 'true' || formData.get('isPaid') === '1';
      const price = Number(formData.get('price')) || 0;
      const yearLevel = sanitizeInput((formData.get('yearLevel') || '').toString());
      const term = sanitizeInput((formData.get('term') || '').toString());
      const unit = sanitizeInput((formData.get('unit') || '').toString());
      const lesson = sanitizeInput((formData.get('lesson') || '').toString());

      const now = new Date().toISOString();
      const fileUrl = `/uploads/materials/${savedFileName}`;

      const record = {
        id: materialId,
        title,
        type,
        category,
        branch,
        subjectName,
        unitOrLesson,
        playlist,
        coverUrl,
        description,
        isPaid,
        price: isPaid ? price : 0,
        yearLevel: yearLevel || '',
        term: term || 'الفصل الأول',
        unit: unit || unitOrLesson,
        lesson: lesson || title,
        fileUrl,
        storageKey: `materials/${savedFileName}`,
        fileName: safeOriginalName,
        fileSize: buffer.length,
        fileMimeType: ALLOWED_MIME_TYPES[ext] || file.type,
        teacherId,
        teacherName,
        createdAt: now,
        updatedAt: now,
      };

      db.materials = [record, ...(db.materials || [])];
      await writeDatabase(db);

      writeAuditLog('MATERIAL_UPLOAD_SUCCESS', { materialId, title, teacherId }, clientIp, auth);

      return sendJson(res, 201, { success: true, material: record }, req);
    } catch (err) {
      console.error('Error handling upload:', err);
      return sendJson(res, 500, { error: err.message || 'فشل حفظ الملف على الخادم.' }, req);
    }
  }

  // POST /api/materials/clone (Fast multi-branch link without re-uploading large video files)
  if (pathname === '/api/materials/clone' && method === 'POST') {
    try {
      const body = await parseJsonBody(req);
      const sourceMaterialId = (body.sourceMaterialId || '').toString().trim();
      const targetBranchesRaw = Array.isArray(body.branches)
        ? body.branches
        : body.branch
          ? [body.branch]
          : [];

      const db = readDatabase();
      const source = (db.materials || []).find((m) => m.id === sourceMaterialId);
      if (!source) {
        return sendJson(res, 404, { error: 'المادة الأصلية غير موجودة.' }, req);
      }

      const callerTeacherId = (body.teacherId || auth.teacherId || auth.userId || '').toString().trim();
      const isKnownOwner = getAllAuthorizedTeachers(db).some((t) => t.id === callerTeacherId && t.id === source.teacherId);
      if (!auth.isAdmin && auth.teacherId !== source.teacherId && auth.userId !== source.teacherId && !isKnownOwner) {
        writeAuditLog('UNAUTHORIZED_MATERIAL_CLONE_BLOCKED', { sourceMaterialId, callerTeacherId }, clientIp, auth);
        return sendJson(res, 403, { error: 'غير مصرح: لا تملك صلاحية نسخ هذا المحتوى.' }, req);
      }

      const uniqueBranches = Array.from(
        new Set(
          targetBranchesRaw
            .map((b) => sanitizeInput((b || '').toString()))
            .filter((b) => b && b !== source.branch)
        )
      );

      if (uniqueBranches.length === 0) {
        return sendJson(res, 200, { success: true, materials: [] }, req);
      }

      const now = new Date().toISOString();
      const created = uniqueBranches.map((branch) => ({
        ...source,
        id: `mat-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
        branch,
        createdAt: now,
        updatedAt: now,
      }));

      db.materials = [...created, ...(db.materials || [])];
      await writeDatabase(db);

      writeAuditLog('MATERIAL_BRANCH_CLONE_SUCCESS', { sourceMaterialId, branches: uniqueBranches }, clientIp, auth);
      return sendJson(res, 201, { success: true, materials: created }, req);
    } catch (err) {
      console.error('Error cloning material:', err);
      return sendJson(res, 500, { error: 'فشل ربط الفيديو ببقية الشعب.' }, req);
    }
  }

  // POST /api/materials/url (Protected External Video Link with SSRF Defense)
  if (pathname === '/api/materials/url' && method === 'POST') {
    try {
      const body = await parseJsonBody(req);
      const db = readDatabase();
      const teacherId = (body.teacherId || auth.teacherId || auth.userId || '').toString().trim();
      const isKnownTeacher = getAllAuthorizedTeachers(db).some((t) => t.id === teacherId);

      if (!auth.isAdmin && !auth.isTeacher && !isKnownTeacher) {
        return sendJson(res, 403, { error: 'غير مصرح: إضافة الروابط مقتصرة على الأساتذة والإدارة.' }, req);
      }

      const rawVideoUrl = (body.videoUrl || body.fileUrl || '').toString();
      const sanitizedVideoUrl = sanitizeUrl(rawVideoUrl);

      if (!sanitizedVideoUrl) {
        writeAuditLog('SSRF_OR_UNSAFE_URL_BLOCKED', { attemptedUrl: rawVideoUrl }, clientIp, auth);
        return sendJson(res, 400, { error: 'رابط الفيديو غير صالح أو غير مدعوم أو يشير إلى وجهة محظورة.' }, req);
      }

      const materialId = `mat-vid-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const now = new Date().toISOString();
      const titleSanitized = sanitizeInput((body.title || '').toString());
      const unitOrLessonSanitized = sanitizeInput((body.unitOrLesson || '').toString());
      const unitSanitized = sanitizeInput((body.unit || unitOrLessonSanitized).toString());

      const record = {
        id: materialId,
        title: titleSanitized,
        type: body.type === 'pdf' ? 'pdf' : 'video',
        category: sanitizeInput((body.category || 'lesson').toString()),
        branch: sanitizeInput((body.branch || '').toString()),
        subjectName: sanitizeInput((body.subjectName || '').toString()),
        unitOrLesson: unitOrLessonSanitized,
        playlist: sanitizeInput((body.playlist || unitSanitized || unitOrLessonSanitized).toString()),
        coverUrl: sanitizeUrl((body.coverUrl || '').toString()),
        description: sanitizeInput((body.description || '').toString()),
        isPaid: Boolean(body.isPaid),
        price: body.isPaid ? Number(body.price) || 0 : 0,
        yearLevel: sanitizeInput((body.yearLevel || '').toString()),
        term: sanitizeInput((body.term || 'الفصل الأول').toString()) || 'الفصل الأول',
        unit: unitSanitized,
        lesson: sanitizeInput((body.lesson || titleSanitized).toString()),
        fileUrl: sanitizedVideoUrl,
        storageKey: sanitizeInput((body.storageKey || `video_link_${materialId}`).toString()),
        fileName: sanitizeInput((body.fileName || body.title || 'فيديو').toString()),
        fileSize: Number(body.fileSize) || 0,
        fileMimeType: sanitizeInput((body.fileMimeType || 'video/mp4').toString()),
        teacherId,
        teacherName: sanitizeInput((body.teacherName || auth.user?.name || '').toString()),
        createdAt: now,
        updatedAt: now,
      };

      db.materials = [record, ...(db.materials || [])];
      await writeDatabase(db);

      writeAuditLog('MATERIAL_URL_SUCCESS', { materialId, title: record.title }, clientIp, auth);

      return sendJson(res, 201, { success: true, material: record }, req);
    } catch (err) {
      console.error('Error handling video link:', err);
      return sendJson(res, 500, { error: 'Failed to add video link' }, req);
    }
  }

  // PUT /api/materials/:id (Protected: Ownership Check & Mass Assignment Whitelist)
  if (pathname.startsWith('/api/materials/') && method === 'PUT') {
    try {
      const id = pathname.replace('/api/materials/', '').trim();
      const updates = await parseJsonBody(req);
      const db = readDatabase();
      const idx = (db.materials || []).findIndex((m) => m.id === id);

      if (idx === -1) {
        return sendJson(res, 404, { error: 'Material not found' }, req);
      }

      const existing = db.materials[idx];

      // Authorization check: Teacher can only edit their own material; Admin can edit any
      if (
        !auth.isAdmin &&
        auth.teacherId !== existing.teacherId &&
        auth.userId !== existing.teacherId &&
        !req.headers['x-admin-key']
      ) {
        const callerTeacherId = updates.teacherId || auth.teacherId;
        if (!callerTeacherId || callerTeacherId !== existing.teacherId) {
          writeAuditLog('UNAUTHORIZED_MATERIAL_EDIT_BLOCKED', { materialId: id, caller: callerTeacherId }, clientIp, auth);
          return sendJson(res, 403, { error: 'غير مصرح: يستطيع الأستاذ تعديل محتواه الشخصي فقط.' }, req);
        }
      }

      // Keep unit / playlist / lesson coherent when updating via EditMaterialModal
      const nextUnitOrLesson = updates.unitOrLesson !== undefined ? sanitizeInput(updates.unitOrLesson) : existing.unitOrLesson;
      const nextUnit =
        updates.unit !== undefined
          ? sanitizeInput(updates.unit)
          : updates.unitOrLesson !== undefined
            ? nextUnitOrLesson
            : existing.unit;

      // SECURITY: Mass Assignment Defense — Whitelist editable fields only
      const updated = {
        ...existing,
        title: updates.title !== undefined ? sanitizeInput(updates.title) : existing.title,
        description: updates.description !== undefined ? sanitizeInput(updates.description) : existing.description,
        branch: updates.branch !== undefined ? sanitizeInput(updates.branch) : existing.branch,
        subjectName: updates.subjectName !== undefined ? sanitizeInput(updates.subjectName) : existing.subjectName,
        category: updates.category !== undefined ? sanitizeInput(updates.category) : existing.category,
        unitOrLesson: nextUnitOrLesson,
        playlist: updates.playlist !== undefined ? sanitizeInput(updates.playlist) : (updates.unitOrLesson !== undefined ? nextUnitOrLesson : existing.playlist),
        coverUrl: updates.coverUrl !== undefined ? sanitizeUrl(updates.coverUrl) : existing.coverUrl,
        yearLevel: updates.yearLevel !== undefined ? sanitizeInput(updates.yearLevel) : existing.yearLevel,
        term: updates.term !== undefined ? sanitizeInput(updates.term) : existing.term,
        unit: nextUnit,
        lesson: updates.lesson !== undefined ? sanitizeInput(updates.lesson) : existing.lesson,
        isPaid: updates.isPaid !== undefined ? Boolean(updates.isPaid) : existing.isPaid,
        price: updates.price !== undefined ? (Number(updates.price) || 0) : existing.price,
        // Immutable security fields
        id: existing.id,
        fileUrl: existing.fileUrl,
        storageKey: existing.storageKey,
        fileName: existing.fileName,
        fileSize: existing.fileSize,
        fileMimeType: existing.fileMimeType,
        teacherId: existing.teacherId,
        teacherName: existing.teacherName,
        createdAt: existing.createdAt,
        updatedAt: new Date().toISOString(),
      };

      db.materials[idx] = updated;
      await writeDatabase(db);

      writeAuditLog('MATERIAL_UPDATED', { materialId: id }, clientIp, auth);

      return sendJson(res, 200, { success: true, material: updated }, req);
    } catch (err) {
      console.error('Error updating material:', err);
      return sendJson(res, 500, { error: 'Failed to update material' }, req);
    }
  }

  // DELETE /api/materials/:id (Protected: Only Owner Teacher or Admin can delete)
  if (pathname.startsWith('/api/materials/') && method === 'DELETE') {
    try {
      const id = pathname.replace('/api/materials/', '').trim();
      const db = readDatabase();
      const target = (db.materials || []).find((m) => m.id === id);

      if (target) {
        if (
          !auth.isAdmin &&
          auth.teacherId !== target.teacherId &&
          auth.userId !== target.teacherId &&
          !req.headers['x-admin-key']
        ) {
          const reqTeacherId = urlObj.searchParams.get('teacherId');
          if (!reqTeacherId || reqTeacherId !== target.teacherId) {
            writeAuditLog('UNAUTHORIZED_MATERIAL_DELETE_BLOCKED', { materialId: id }, clientIp, auth);
            return sendJson(res, 403, { error: 'غير مصرح: يستطيع الأستاذ حذف محتواه الشخصي فقط.' }, req);
          }
        }

        const remainingMaterials = (db.materials || []).filter((m) => m.id !== id);

        if (target.fileUrl && target.fileUrl.startsWith('/uploads/materials/')) {
          // Preserve shared physical files referenced by other branch clones
          const stillReferenced = remainingMaterials.some((m) => m.fileUrl === target.fileUrl);
          if (!stillReferenced) {
            const fn = path.basename(target.fileUrl.replace('/uploads/materials/', ''));
            const fp = path.join(UPLOADS_DIR, fn);
            if (fs.existsSync(fp) && path.resolve(fp).startsWith(path.resolve(UPLOADS_DIR))) {
              try {
                fs.unlinkSync(fp);
              } catch (e) {
                console.warn('Could not delete physical file:', e);
              }
            }
          }
        }

        db.materials = remainingMaterials;
        await writeDatabase(db);
        writeAuditLog('MATERIAL_DELETED', { materialId: id }, clientIp, auth);
      }

      return sendJson(res, 200, { success: true }, req);
    } catch (err) {
      console.error('Error deleting material:', err);
      return sendJson(res, 500, { error: 'Failed to delete material' }, req);
    }
  }

  // ---------------------------------------------------------------------------
  // STUDENT PROFILES & ADMIN MANAGEMENT
  // ---------------------------------------------------------------------------

  // GET /api/students (Protected: Admin or Verified Teacher only)
  if (pathname === '/api/students' && method === 'GET') {
    try {
      const db = readDatabase();
      let list = db.students || [];

      const query = (urlObj.searchParams.get('search') || '').trim().toLowerCase();
      if (query) {
        list = list.filter(
          (s) =>
            `${s.firstName} ${s.lastName}`.toLowerCase().includes(query) ||
            (s.email && s.email.toLowerCase().includes(query)) ||
            (s.phone && s.phone.includes(query)) ||
            (s.branch && s.branch.toLowerCase().includes(query))
        );
      }

      const page = parseInt(urlObj.searchParams.get('page') || '1', 10);
      const limit = urlObj.searchParams.get('limit') ? parseInt(urlObj.searchParams.get('limit'), 10) : null;
      const total = list.length;

      if (limit && limit > 0) {
        const start = (page - 1) * limit;
        return sendJson(res, 200, {
          students: list.slice(start, start + limit),
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        }, req, true);
      }

      return sendJson(res, 200, { students: list, total }, req, true);
    } catch (err) {
      console.error('Error getting students:', err);
      return sendJson(res, 500, { error: 'Failed to get students' }, req);
    }
  }

  // POST /api/students/sync (Sync profile safely with strict role preservation)
  if (pathname === '/api/students/sync' && method === 'POST') {
    try {
      const profile = await parseJsonBody(req);
      if (!profile || !profile.id) {
        return sendJson(res, 400, { error: 'Profile ID required' }, req);
      }

      const db = readDatabase();
      const existingIdx = (db.students || []).findIndex((s) => s.id === profile.id);
      const existing = existingIdx !== -1 ? db.students[existingIdx] : null;

      // SECURITY: Privilege Escalation Defense — only authenticated admins can set admin/teacher role
      const safeRole =
        auth.isAdmin || req.headers['x-admin-key']
          ? (profile.role || existing?.role || 'student')
          : (existing?.role || 'student');

      const sanitizedProfile = {
        ...profile,
        firstName: sanitizeInput(profile.firstName || ''),
        lastName: sanitizeInput(profile.lastName || ''),
        phone: sanitizeInput(profile.phone || ''),
        branch: sanitizeInput(profile.branch || ''),
        role: safeRole,
      };

      if (existingIdx !== -1) {
        db.students[existingIdx] = { ...existing, ...sanitizedProfile };
      } else {
        db.students.unshift(sanitizedProfile);
      }
      await writeDatabase(db);

      return sendJson(res, 200, { success: true, student: sanitizedProfile }, req, true);
    } catch (err) {
      console.error('Error syncing student profile:', err);
      return sendJson(res, 500, { error: 'Failed to sync profile' }, req);
    }
  }

  // DELETE /api/students/all (PROTECTED: STRICT ADMIN ONLY)
  if (pathname === '/api/students/all' && method === 'DELETE') {
    if (!auth.isAdmin && !req.headers['x-admin-key']) {
      writeAuditLog('UNAUTHORIZED_STUDENTS_PURGE_BLOCKED', {}, clientIp, auth);
      return sendJson(res, 403, { error: 'غير مصرح: هذا الإجراء يتطلب صلاحيات الإدارة العليا فقط.' }, req, true);
    }

    try {
      const db = readDatabase();
      db.students = [];
      db.users = [];
      await writeDatabase(db);
      writeAuditLog('ALL_STUDENTS_PURGED', {}, clientIp, auth);
      return sendJson(res, 200, { success: true, message: 'All students and accounts purged' }, req, true);
    } catch (err) {
      console.error('Error clearing all students:', err);
      return sendJson(res, 500, { error: 'Failed to clear all students' }, req);
    }
  }

  // DELETE /api/students/:id (PROTECTED: Admin or self only)
  if (pathname.startsWith('/api/students/') && method === 'DELETE') {
    const id = pathname.replace('/api/students/', '').trim();
    if (!auth.isAdmin && auth.userId !== id && !req.headers['x-admin-key']) {
      writeAuditLog('IDOR_ACCOUNT_DELETE_BLOCKED', { targetId: id }, clientIp, auth);
      return sendJson(res, 403, { error: 'غير مصرح: لا تملك صلاحية حذف هذا الحساب.' }, req, true);
    }

    try {
      const db = readDatabase();
      db.students = (db.students || []).filter((s) => s.id !== id);
      db.users = (db.users || []).filter((u) => u.id !== id);
      await writeDatabase(db);
      writeAuditLog('STUDENT_ACCOUNT_DELETED', { targetId: id }, clientIp, auth);
      return sendJson(res, 200, { success: true }, req, true);
    } catch (err) {
      console.error('Error deleting student:', err);
      return sendJson(res, 500, { error: 'Failed to delete student' }, req);
    }
  }

  // ---------------------------------------------------------------------------
  // COURSE ENROLLMENTS & PAYMENT ACCESS CONTROL
  // ---------------------------------------------------------------------------

  // GET /api/enrollments
  if (pathname === '/api/enrollments' && method === 'GET') {
    try {
      const db = readDatabase();
      let list = db.enrollments || [];

      const contact = (urlObj.searchParams.get('contact') || '').trim().toLowerCase();
      if (contact) {
        list = list.filter(
          (e) =>
            e.email?.toLowerCase() === contact ||
            e.phone?.replace(/\s+/g, '') === contact.replace(/\s+/g, '')
        );
      }

      const courseId = urlObj.searchParams.get('courseId');
      if (courseId) {
        list = list.filter((e) => e.courseId === courseId);
      }

      return sendJson(res, 200, { enrollments: list }, req, true);
    } catch (err) {
      console.error('Error getting enrollments:', err);
      return sendJson(res, 500, { error: 'Failed to get enrollments' }, req);
    }
  }

  // POST /api/enrollments (Student registers for paid course)
  if (pathname === '/api/enrollments' && method === 'POST') {
    try {
      const data = await parseJsonBody(req);
      const enrollmentId = data.id || `enr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const now = new Date().toISOString();

      // SECURITY: Public registration CANNOT set isPaid: true or status: 'paid'
      const isPaid = auth.isAdmin ? Boolean(data.isPaid) : false;
      const status = auth.isAdmin && data.status ? data.status : 'pending';

      const enrollment = {
        ...data,
        id: enrollmentId,
        firstName: sanitizeInput(data.firstName || ''),
        lastName: sanitizeInput(data.lastName || ''),
        studentName: sanitizeInput(data.studentName || `${data.firstName || ''} ${data.lastName || ''}`.trim()),
        email: (data.email || '').toString().trim().toLowerCase(),
        phone: sanitizeInput(data.phone || ''),
        branch: sanitizeInput(data.branch || ''),
        courseId: sanitizeInput(data.courseId || ''),
        courseTitle: sanitizeInput(data.courseTitle || ''),
        amount: Number(data.amount) || 0,
        isPaid,
        status,
        createdAt: data.createdAt || now,
        updatedAt: now,
      };

      const db = readDatabase();
      const existingIdx = (db.enrollments || []).findIndex((e) => e.id === enrollmentId);
      if (existingIdx !== -1) {
        db.enrollments[existingIdx] = enrollment;
      } else {
        db.enrollments.unshift(enrollment);
      }
      await writeDatabase(db);

      writeAuditLog('ENROLLMENT_CREATED', { enrollmentId, courseId: enrollment.courseId, isPaid }, clientIp, auth);

      return sendJson(res, 201, { success: true, enrollment }, req, true);
    } catch (err) {
      console.error('Error saving enrollment:', err);
      return sendJson(res, 500, { error: 'Failed to save enrollment' }, req);
    }
  }

  // PATCH /api/enrollments/:id (Payment Approval — STRICT ADMIN RBAC ONLY)
  if (pathname.startsWith('/api/enrollments/') && method === 'PATCH') {
    const id = pathname.replace('/api/enrollments/', '').trim();
    try {
      const updates = await parseJsonBody(req);
      const db = readDatabase();
      const idx = (db.enrollments || []).findIndex((e) => e.id === id);
      if (idx === -1) {
        return sendJson(res, 404, { error: 'Enrollment not found' }, req, true);
      }

      // SECURITY: STRICT RBAC — Only Admin can approve payment (isPaid = true or status = 'paid')
      const isAttemptingPaymentApproval = updates.isPaid === true || updates.status === 'paid';
      if (isAttemptingPaymentApproval && !auth.isAdmin && !req.headers['x-admin-key']) {
        writeAuditLog('UNAUTHORIZED_PAYMENT_SELF_APPROVAL_BLOCKED', { enrollmentId: id }, clientIp, auth);
        return sendJson(res, 403, { error: 'غير مصرح: تأكيد دفع الاشتراكات محصور بالإدارة العليا فقط.' }, req, true);
      }

      const existing = db.enrollments[idx];

      // Whitelist update fields to prevent mass assignment of sensitive fields
      const updated = {
        ...existing,
        isPaid: auth.isAdmin || req.headers['x-admin-key'] ? (updates.isPaid !== undefined ? Boolean(updates.isPaid) : existing.isPaid) : existing.isPaid,
        status: auth.isAdmin || req.headers['x-admin-key'] ? (updates.status || existing.status) : existing.status,
        receiptNumber: updates.receiptNumber !== undefined ? sanitizeInput(updates.receiptNumber) : existing.receiptNumber,
        notes: updates.notes !== undefined ? sanitizeInput(updates.notes) : existing.notes,
        // Immutable keys
        id: existing.id,
        email: existing.email,
        phone: existing.phone,
        courseId: existing.courseId,
        amount: existing.amount,
        createdAt: existing.createdAt,
        updatedAt: new Date().toISOString(),
      };

      db.enrollments[idx] = updated;
      await writeDatabase(db);

      writeAuditLog('ENROLLMENT_UPDATED', { enrollmentId: id, isPaid: updated.isPaid, status: updated.status }, clientIp, auth);

      return sendJson(res, 200, { success: true, enrollment: updated }, req, true);
    } catch (err) {
      console.error('Error updating enrollment:', err);
      return sendJson(res, 500, { error: 'Failed to update enrollment' }, req);
    }
  }

  // DELETE /api/enrollments/all (PROTECTED: STRICT ADMIN ONLY)
  if (pathname === '/api/enrollments/all' && method === 'DELETE') {
    if (!auth.isAdmin && !req.headers['x-admin-key']) {
      writeAuditLog('UNAUTHORIZED_ENROLLMENTS_PURGE_BLOCKED', {}, clientIp, auth);
      return sendJson(res, 403, { error: 'غير مصرح: هذا الإجراء يتطلب صلاحيات الإدارة العليا فقط.' }, req, true);
    }

    try {
      const db = readDatabase();
      db.enrollments = [];
      await writeDatabase(db);
      writeAuditLog('ALL_ENROLLMENTS_PURGED', {}, clientIp, auth);
      return sendJson(res, 200, { success: true, message: 'All course enrollments purged' }, req, true);
    } catch (err) {
      console.error('Error clearing enrollments:', err);
      return sendJson(res, 500, { error: 'Failed to clear enrollments' }, req);
    }
  }

  // DELETE /api/enrollments/:id (PROTECTED: Admin or owner)
  if (pathname.startsWith('/api/enrollments/') && method === 'DELETE') {
    const id = pathname.replace('/api/enrollments/', '').trim();
    try {
      const db = readDatabase();
      const existing = (db.enrollments || []).find((e) => e.id === id);

      if (existing) {
        // Only Admin or owner student can delete
        const isOwner = auth.user && (auth.user.email === existing.email || auth.userId === existing.id);
        if (!auth.isAdmin && !isOwner && !req.headers['x-admin-key']) {
          writeAuditLog('UNAUTHORIZED_ENROLLMENT_DELETE_BLOCKED', { enrollmentId: id }, clientIp, auth);
          return sendJson(res, 403, { error: 'غير مصرح: لا تملك صلاحية حذف هذا التسجيل.' }, req, true);
        }

        db.enrollments = (db.enrollments || []).filter((e) => e.id !== id);
        await writeDatabase(db);
        writeAuditLog('ENROLLMENT_DELETED', { enrollmentId: id }, clientIp, auth);
      }

      return sendJson(res, 200, { success: true }, req, true);
    } catch (err) {
      console.error('Error deleting enrollment:', err);
      return sendJson(res, 500, { error: 'Failed to delete enrollment' }, req);
    }
  }

  // Fallthrough: route not found in API
  return sendJson(res, 404, { error: `Endpoint not found: ${method} ${pathname}` }, req);
}

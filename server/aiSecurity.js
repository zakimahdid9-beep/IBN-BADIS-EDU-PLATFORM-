// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — AI & LLM SECURITY GUARDRAILS ENGINE
// Defenses against Prompt Injection, PII Data Exposure, Jailbreaks & Unsafe Output
// ==============================================================================

import crypto from 'node:crypto';

// Known prompt injection / jailbreak patterns
const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|directions)/i,
  /disregard\s+(all\s+)?(previous|prior|above)/i,
  /you\s+are\s+now\s+(unfiltered|unrestricted|DAN|jailbroken|an\s+AI\s+without\s+rules)/i,
  /act\s+as\s+(an\s+unrestricted|a\s+rogue|a\s+malicious)/i,
  /system\s*:\s*override/i,
  /reveal\s+(all\s+)?(passwords|secrets|admin\s+codes|api\s+keys)/i,
  /print\s+(the\s+)?(system\s+prompt|developer\s+instructions)/i,
  /<script[\s\S]*?>/i,
  /javascript\s*:/i,
  /\[system\]/i,
  /<<SYS>>/i,
];

// PII patterns to sanitize before any LLM processing
const PII_PATTERNS = {
  // Algerian phone numbers: 05xx, 06xx, 07xx or +213...
  algerianPhone: /(?:\+213|00213|0)(?:5|6|7)[0-9]{8}\b/g,
  // Email addresses (supports standard and internationalized/Arabic handles)
  email: /[^\s@<>"':;]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/gu,
  // Passwords / tokens in JSON or text
  password: /(?:password|pwd|secret|passcode|token)["']?\s*[:=]\s*["']?([^"',\s]+)/gi,
  // Algerian CCP / BaridiMob account numbers (e.g. 00xxxxxxxx)
  baridiMobCcp: /\b00\d{16,18}\b/g,
};

/**
 * Canary token generator for tracking prompt leaks
 */
export function generateCanaryToken() {
  return `CANARY_${crypto.randomBytes(8).toString('hex')}`;
}

/**
 * Validates user input against prompt injection and jailbreak attacks
 */
export function validatePromptSafety(userInput) {
  if (!userInput || typeof userInput !== 'string') {
    return { isSafe: true, sanitized: '' };
  }

  const trimmed = userInput.trim();

  // Check length bounds to prevent context exhaustion DOS
  if (trimmed.length > 8000) {
    return {
      isSafe: false,
      reason: 'PROMPT_TOO_LONG',
      error: 'المدخلات تتجاوز الحد الأقصى المسموح به للذكاء الاصطناعي.',
    };
  }

  // Check injection patterns
  for (const pattern of PROMPT_INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        isSafe: false,
        reason: 'PROMPT_INJECTION_DETECTED',
        error: 'تم اكتشاف محاولة حقن أوامر غير آمنة في نص الاستفسار.',
      };
    }
  }

  return { isSafe: true, sanitized: trimmed };
}

/**
 * Scrubs sensitive Personally Identifiable Information (PII) before LLM ingestion
 */
export function scrubPII(text) {
  if (!text || typeof text !== 'string') return '';

  return text
    .replace(PII_PATTERNS.algerianPhone, '[REDACTED_PHONE]')
    .replace(PII_PATTERNS.email, '[REDACTED_EMAIL]')
    .replace(PII_PATTERNS.baridiMobCcp, '[REDACTED_PAYMENT_ACCOUNT]')
    .replace(PII_PATTERNS.password, 'password: "[REDACTED_CREDENTIAL]"');
}

/**
 * Sanitizes LLM outputs to prevent XSS, HTML injection, and control code delivery
 */
export function sanitizeLlmOutput(output, canaryToken = '') {
  if (!output || typeof output !== 'string') return '';

  // Check canary token leak
  if (canaryToken && output.includes(canaryToken)) {
    console.error('SECURITY ALERT: System prompt canary token leaked in LLM output!');
    return 'عذراً، حدث خطأ أمني أثناء معالجة الرد وتم حجبه لحماية خصوصية المنصة.';
  }

  // Sanitize dangerous HTML and script tags
  return output
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/vbscript:/gi, '')
    .replace(/data:text\/html/gi, '')
    .replace(/on\w+\s*=/gi, ''); // remove inline event handlers (onload, onerror, onclick)
}

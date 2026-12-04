// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — FRONTEND AI & LLM SECURITY GUARDRAILS
// Sanitization, Prompt Injection Defense, PII Masking & Safe Output Rendering
// ==============================================================================

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|directions)/i,
  /disregard\s+(all\s+)?(previous|prior|above)/i,
  /you\s+are\s+now\s+(unfiltered|unrestricted|DAN|jailbroken)/i,
  /act\s+as\s+(an\s+unrestricted|a\s+rogue|a\s+malicious)/i,
  /system\s*:\s*override/i,
  /reveal\s+(all\s+)?(passwords|secrets|admin\s+codes|api\s+keys)/i,
  /print\s+(the\s+)?(system\s+prompt|developer\s+instructions)/i,
];

const PII_PATTERNS = {
  phone: /(?:\+213|00213|0)(?:5|6|7)[0-9]{8}\b/g,
  email: /[^\s@<>"':;]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/gu,
  account: /\b00\d{16,18}\b/g,
};

export const aiSecurityService = {
  /**
   * Validate and sanitize prompt before sending to any AI endpoint
   */
  validateAndSanitizePrompt(prompt: string): { isSafe: boolean; sanitized: string; error?: string } {
    if (!prompt || typeof prompt !== 'string') {
      return { isSafe: true, sanitized: '' };
    }

    const trimmed = prompt.trim();
    if (trimmed.length > 5000) {
      return {
        isSafe: false,
        sanitized: '',
        error: 'النص المدخل طويل جداً (الحد الأقصى 5000 حرف).',
      };
    }

    for (const pat of PROMPT_INJECTION_PATTERNS) {
      if (pat.test(trimmed)) {
        return {
          isSafe: false,
          sanitized: '',
          error: 'تم رصد محاولة تجاوز أو حقن أوامر غير مسموح بها.',
        };
      }
    }

    // Mask sensitive student phone numbers and emails
    const scrubbed = trimmed
      .replace(PII_PATTERNS.phone, '[REDACTED_PHONE]')
      .replace(PII_PATTERNS.email, '[REDACTED_EMAIL]')
      .replace(PII_PATTERNS.account, '[REDACTED_ACCOUNT]');

    return { isSafe: true, sanitized: scrubbed };
  },

  /**
   * Sanitize AI output before displaying in React DOM
   */
  sanitizeOutput(rawOutput: string): string {
    if (!rawOutput || typeof rawOutput !== 'string') return '';
    return rawOutput
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/vbscript:/gi, '')
      .replace(/data:text\/html/gi, '')
      .replace(/on\w+\s*=/gi, '');
  },
};

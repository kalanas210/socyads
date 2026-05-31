/**
 * Contact-info masking for chat (Fiverr-style anti-leakage). Redacts emails,
 * phone numbers, URLs, and @handles so buyers/sellers can't trivially move the
 * deal off-platform. Pure module — the original text is never persisted (only a
 * `hadContact` flag is stored as a moderation signal). See DECISIONS D-035.
 */

export interface MaskResult {
  masked: string;
  hadContact: boolean;
}

const EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;

const URL =
  /\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+\.(?:com|net|org|io|lk|me|co|app|dev|xyz|info|tv|gg|link|page|site|online|biz|us|uk|in)(?:\/[^\s]*)?\b/gi;

// 7+ digits, optionally grouped with spaces, dots, dashes, parens, leading +.
const PHONE = /\+?\d[\d\s().-]{5,}\d/g;

const HANDLE = /(?<![\w/@])@[a-z0-9._]{2,30}\b/gi;

export function maskContactInfo(text: string): MaskResult {
  let hadContact = false;
  const flag = (replacement: string) => () => {
    hadContact = true;
    return replacement;
  };

  let out = text;
  out = out.replace(EMAIL, flag('[contact hidden]'));
  out = out.replace(URL, flag('[link hidden]'));
  out = out.replace(PHONE, (m) => {
    const digits = m.replace(/\D/g, '');
    if (digits.length >= 7) {
      hadContact = true;
      return '[contact hidden]';
    }
    return m;
  });
  out = out.replace(HANDLE, flag('[handle hidden]'));

  return { masked: out, hadContact };
}

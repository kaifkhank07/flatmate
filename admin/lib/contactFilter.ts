/**
 * Utility to detect contact information (phone numbers and email addresses)
 * and compute plain-text length in listing descriptions.
 */

export interface ContactValidationResult {
  hasContact: boolean;
  hasPhone: boolean;
  hasEmail: boolean;
  message?: string;
}

/**
 * Extracts human-readable plain text from Quill HTML.
 */
export function extractPlainTextFromHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Computes visible plain-text character count from Quill HTML or plain text
 * without collapsing intentional internal spaces/newlines.
 */
export function getDescriptionPlainTextLength(htmlOrText: string): number {
  if (!htmlOrText) return 0;
  return htmlOrText
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n+$/, "").length;
}

export function isPhoneDetected(text: string): boolean {
  if (!text) return false;

  const indianMobileRegex = /(?:(?:\+|00)?91[\s.-]*)?(?:0[\s.-]*)?[6-9](?:[\s.-]*\d){9}\b/;
  if (indianMobileRegex.test(text)) return true;

  const intlPhoneRegex = /\+\d{1,3}[\s.-]?(?:\(?\d{2,4}\)?[\s.-]?){2,4}\d{2,4}\b/;
  if (intlPhoneRegex.test(text)) return true;

  const keywordPhoneRegex =
    /(?:call|ph(?:one)?|mob(?:ile)?|whatsapp|contact|reach me|ping me|tel)[\s:.-]+(?:\+?\d[\d\s.-]{6,}\d)/i;
  if (keywordPhoneRegex.test(text)) return true;

  const wordDigitsRegex = /(?:\b(?:zero|one|two|three|four|five|six|seven|eight|nine)\b[\s,-]*){7,}/i;
  if (wordDigitsRegex.test(text)) return true;

  return false;
}

export function isEmailDetected(text: string): boolean {
  if (!text) return false;

  const standardEmailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/i;
  if (standardEmailRegex.test(text)) return true;

  const obfuscatedEmailRegex =
    /\b[A-Za-z0-9._%+-]+(?:\s*@\s*|\s*\[at\]\s*|\s*\(at\)\s*|\s+at\s+)[A-Za-z0-9.-]+(?:\s*\.\s*|\s*\[dot\]\s*|\s*\(dot\)\s*|\s+dot\s+)[A-Za-z]{2,}\b/i;
  if (obfuscatedEmailRegex.test(text)) return true;

  return false;
}

export function validateDescriptionContact(htmlOrText: string): ContactValidationResult {
  if (!htmlOrText) {
    return { hasContact: false, hasPhone: false, hasEmail: false };
  }

  const plainText = extractPlainTextFromHtml(htmlOrText);
  if (!plainText) {
    return { hasContact: false, hasPhone: false, hasEmail: false };
  }

  const hasPhone = isPhoneDetected(plainText);
  const hasEmail = isEmailDetected(plainText);
  const hasContact = hasPhone || hasEmail;

  let message: string | undefined = undefined;
  if (hasPhone && hasEmail) {
    message =
      "Phone numbers and email addresses are not allowed in the listing description. Please use the in-app chat.";
  } else if (hasPhone) {
    message =
      "Phone numbers are not allowed in the listing description. Please use the in-app chat.";
  } else if (hasEmail) {
    message =
      "Email addresses are not allowed in the listing description. Please use the in-app chat.";
  }

  return {
    hasContact,
    hasPhone,
    hasEmail,
    message,
  };
}

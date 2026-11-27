/**
 * Validates that an external URL uses http: or https: and is well-formed.
 * Blocks javascript:, data:, vbscript:, and malformed URLs.
 */
export function isValidHttpUrl(value: string | undefined | null): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(value: string | undefined | null): string | null {
  if (!isValidHttpUrl(value)) return null;
  return new URL(value!.trim()).toString();
}

export function isExampleDemoUrl(value: string | undefined | null): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.hostname === 'example.org' || parsed.hostname === 'example.com' || parsed.hostname.endsWith('.example.org');
  } catch {
    return false;
  }
}

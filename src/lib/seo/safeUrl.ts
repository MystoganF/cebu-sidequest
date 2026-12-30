/**
 * Validates that an external URL (e.g., optional future affiliate booking links)
 * uses HTTPS before rendering as an anchor href.
 */
export function isSafeHttpsUrl(raw: string | undefined): raw is string {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

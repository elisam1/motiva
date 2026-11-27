import type { Opportunity } from '../types/motiva';

const DEFAULT_TIMEZONE = 'Africa/Accra';

/**
 * Formats a Date into YYYY-MM-DD in the specified IANA timezone.
 */
export function getDateStringInTimezone(date: Date, timeZone: string = DEFAULT_TIMEZONE): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(date); // en-CA yields YYYY-MM-DD
  } catch {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: DEFAULT_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(date);
  }
}

/**
 * Evaluates whether an opportunity deadline has passed.
 * - Date-only deadlines (YYYY-MM-DD) stay active throughout that stated date in
 *   deadlineTimezone (defaulting to Africa/Accra) and expire after that date ends.
 * - Full ISO timestamps with explicit timezone offsets are compared directly.
 */
export function isOpportunityExpired(
  deadline: string,
  deadlineTimezone: string = DEFAULT_TIMEZONE,
  now: Date = new Date()
): boolean {
  if (!deadline || !deadline.trim()) return false;
  const trimmed = deadline.trim();

  // Date-only format: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const tz = deadlineTimezone && deadlineTimezone.trim() ? deadlineTimezone.trim() : DEFAULT_TIMEZONE;
    const todayInTz = getDateStringInTimezone(now, tz);
    return todayInTz > trimmed;
  }

  // Full timestamp format
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return false;
  }
  return now.getTime() > parsed.getTime();
}

export function isOpportunityActive(opp: Opportunity, now: Date = new Date()): boolean {
  return (
    opp.publicationStatus === 'Published' &&
    !isOpportunityExpired(opp.deadline, opp.deadlineTimezone || DEFAULT_TIMEZONE, now)
  );
}

export function getDaysRemaining(
  deadline: string,
  deadlineTimezone: string = DEFAULT_TIMEZONE,
  now: Date = new Date()
): number | null {
  if (!deadline || !deadline.trim()) return null;
  const trimmed = deadline.trim();
  const tz = deadlineTimezone && deadlineTimezone.trim() ? deadlineTimezone.trim() : DEFAULT_TIMEZONE;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const todayStr = getDateStringInTimezone(now, tz);
    const todayUtc = Date.parse(`${todayStr}T00:00:00Z`);
    const targetUtc = Date.parse(`${trimmed}T00:00:00Z`);
    if (Number.isNaN(todayUtc) || Number.isNaN(targetUtc)) return null;
    return Math.round((targetUtc - todayUtc) / (1000 * 60 * 60 * 24));
  }

  const target = new Date(trimmed);
  if (Number.isNaN(target.getTime())) return null;
  const diffMs = target.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDeadlineLabel(
  deadline: string,
  deadlineTimezone: string = DEFAULT_TIMEZONE
): string {
  if (!deadline) return 'Not specified';
  const expired = isOpportunityExpired(deadline, deadlineTimezone);
  const days = getDaysRemaining(deadline, deadlineTimezone);
  const formattedDate = formatReadableDate(deadline);

  if (expired) {
    return `Expired (${formattedDate})`;
  }
  if (days === 0) {
    return `Closes today · ${formattedDate}`;
  }
  if (days !== null && days > 0 && days <= 7) {
    return `${days}d left · ${formattedDate}`;
  }
  return formattedDate;
}

export function formatReadableDate(dateValue: string): string {
  if (!dateValue) return 'Not specified';
  const trimmed = dateValue.trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? new Date(`${trimmed}T12:00:00Z`)
    : new Date(trimmed);

  if (Number.isNaN(parsed.getTime())) return dateValue;

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

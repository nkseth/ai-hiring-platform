import { formatDistanceToNow } from 'date-fns';

export function formatDate(
  date: Date | string | number | undefined,
  opts: Intl.DateTimeFormatOptions = {}
) {
  if (!date) return '';

  try {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  } catch (_err) {
    return '';
  }
}

/**
 * Converts timestamp to date format (YYYY-MM-DD)
 * Used for date-only fields like expiryDateFrom
 */
export function formatToDate(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toISOString().split('T')[0];
}

/**
 * Converts timestamp to datetime format (YYYY-MM-DDTHH:mm:ssZ)
 * Used for datetime fields like expiryDateTo
 */
export function formatToDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toISOString();
}

/**
 * Parses date range string and returns formatted dates
 * Input format: "1749753000000,1750098600000"
 * Returns: { from: "2025-06-27", to: "2025-06-27T23:59:59Z" }
 */
export function parseDateRange(dateRange: string): {
  from: string;
  to: string;
} | null {
  if (!dateRange || !dateRange.includes(',')) {
    return null;
  }

  const [fromTimestamp, toTimestamp] = dateRange.split(',').map(Number);

  if (isNaN(fromTimestamp) || isNaN(toTimestamp)) {
    return null;
  }

  return {
    from: formatToDate(fromTimestamp),
    to: formatToDateTime(toTimestamp)
  };
}

export function formatRelativeDate(
  dateString: string | null | undefined
): string {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';
    return formatDistanceToNow(date, { addSuffix: true });
  } catch {
    return 'Invalid date';
  }
}

/**
 * Converts a timestamp range string into backend query parameters with ISO 8601 UTC format.
 * Example input: "1752085800000,1753381800000"
 * Output: { expiryDateFrom: "2024-12-09T00:00:00.000Z", expiryDateTo: "2025-12-24T00:00:00.000Z" }
 */
/**
 * Finds ISO 8601 date strings embedded in text and replaces them with
 * human-readable formatted dates (e.g., "Mar 23, 2026, 2:30 PM").
 *
 * Matches patterns like:
 *   - 2026-03-23T14:30:00.000Z
 *   - 2026-03-23T14:30:00Z
 *   - 2026-03-23T14:30:00+05:30
 *   - 2026-03-23 (date-only)
 */
export function formatDatesInText(text: string): string {
  if (!text) return text;

  // Match ISO 8601 datetime strings (with optional time, fractional seconds, and timezone)
  const isoDateRegex = /\b(\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)?)\b/g;

  return text.replace(isoDateRegex, (match) => {
    try {
      const date = new Date(match);
      if (isNaN(date.getTime())) return match;

      // If the match has a time component, include time in the output
      const hasTime = match.includes('T');

      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        ...(hasTime && {
          hour: 'numeric',
          minute: '2-digit',
        }),
      }).format(date);
    } catch {
      return match;
    }
  });
}

export function parseTimestampRangeToParams(
  range: string,
  fromKey: string,
  toKey: string
): Record<string, string> {
  const [fromTs, toTs] = range.split(',').map(Number);
  const result: Record<string, string> = {};

  if (!isNaN(fromTs)) {
    result[fromKey] = new Date(fromTs).toISOString();
  }

  if (!isNaN(toTs)) {
    result[toKey] = new Date(toTs).toISOString();
  }

  return result;
}

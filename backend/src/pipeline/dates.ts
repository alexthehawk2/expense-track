/**
 * Resolve the date a model returned (absolute ISO, or a relative phrase it
 * failed to resolve) into a concrete Date. Anchored on the user's "today".
 */
const WEEKDAYS = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

export function resolveSpentAt(value: string | null, today: Date): Date {
  if (!value) return today;

  // Already an absolute ISO date.
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (iso) {
    const d = new Date(value + 'T00:00:00');
    if (!Number.isNaN(d.getTime())) return d;
  }

  const phrase = value.toLowerCase().trim();
  const base = new Date(today);
  base.setHours(0, 0, 0, 0);

  if (phrase === 'today') return base;
  if (phrase === 'yesterday') return addDays(base, -1);
  if (phrase === 'day before yesterday') return addDays(base, -2);
  if (phrase === 'tomorrow') return addDays(base, 1);

  // "last <weekday>" or bare "<weekday>" → most recent past occurrence.
  const wdMatch = /(?:last\s+)?(\w+day)/.exec(phrase);
  if (wdMatch) {
    const target = WEEKDAYS.indexOf(wdMatch[1] as string);
    if (target >= 0) {
      let diff = base.getDay() - target;
      if (diff <= 0) diff += 7;
      return addDays(base, -diff);
    }
  }

  // "N days ago"
  const agoMatch = /(\d+)\s+days?\s+ago/.exec(phrase);
  if (agoMatch) return addDays(base, -Number(agoMatch[1]));

  return base;
}

function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

/** ISO YYYY-MM-DD in local time. */
export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function startOfPrevMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() - 1, 1);
}

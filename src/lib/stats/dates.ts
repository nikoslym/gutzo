/** Athens calendar helpers safe for the browser (schedule.ts is server-only). */

export function athensDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Athens",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function previousDateKey(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function nextDateKey(dateKey: string): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Longest run of consecutive Athens date keys. */
export function longestStreakFromKeys(keys: readonly string[]): number {
  if (keys.length === 0) return 0;
  const set = new Set(keys);
  const sorted = [...keys].sort();
  let best = 1;
  for (const start of sorted) {
    let len = 1;
    let cursor = start;
    for (;;) {
      const forward = nextDateKey(cursor);
      if (!set.has(forward)) break;
      len += 1;
      cursor = forward;
    }
    if (len > best) best = len;
  }
  return best;
}

/** Current streak ending at today, or yesterday if today is empty. */
export function streakFromKeys(keys: readonly string[], todayKey: string): number {
  const set = new Set(keys);
  let cursor = set.has(todayKey) ? todayKey : previousDateKey(todayKey);
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = previousDateKey(cursor);
  }
  return streak;
}

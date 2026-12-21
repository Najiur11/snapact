export type DateRange = 'any' | 'today' | 'week' | 'month';

export const DATE_RANGES: { key: DateRange; label: string }[] = [
  { key: 'any', label: 'Any time' },
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'This week' },
  { key: 'month', label: 'This month' },
];

/** Start of the range in local time (ms), or undefined for "any time". Weeks start on Monday. */
export function rangeStart(range: DateRange, now = new Date()): number | undefined {
  if (range === 'any') return undefined;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (range === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // back to Monday
  if (range === 'month') d.setDate(1);
  return d.getTime();
}

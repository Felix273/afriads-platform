const DAY = 86_400_000;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const toIso = (date: Date) => date.toISOString().slice(0, 10);

export const addDays = (iso: string, days: number) => toIso(new Date(Date.parse(iso) + days * DAY));

/** Whole days from start to end, counting both. */
export const daysBetween = (start: string, end: string) => Math.round((Date.parse(end) - Date.parse(start)) / DAY) + 1;

export function isoFromParts(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  const real = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real ? toIso(date) : null;
}

export function formatDate(iso: string, withYear = true) {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${withYear ? `${MONTHS[month - 1]} ${year}` : MONTHS[month - 1].slice(0, 3)}`;
}

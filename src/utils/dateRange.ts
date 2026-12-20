// Calendar-date helpers for analytics filters. Dates are "YYYY-MM-DD" keys, inclusive.
export interface DateRange {
  from: string;
  to: string;
}

export const MAX_RANGE_DAYS = 366; // keep in sync with the backend limit

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pad = (n: number) => String(n).padStart(2, "0");

// Local calendar date. toISOString() would give the UTC date (yesterday before 5:30 AM IST).
export const toDateKey = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const keyToDate = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (key: string, days: number) => {
  const d = keyToDate(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
};

export const daysInRange = ({ from, to }: DateRange) =>
  Math.round((keyToDate(to).getTime() - keyToDate(from).getTime()) / 86400000) + 1;

export const PRESETS = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "7 Days" },
  { key: "30d", label: "30 Days" },
] as const;
export type PresetKey = (typeof PRESETS)[number]["key"];

export const presetRange = (preset: PresetKey): DateRange => {
  const today = toDateKey(new Date());
  if (preset === "yesterday") {
    const yesterday = addDays(today, -1);
    return { from: yesterday, to: yesterday };
  }
  if (preset === "7d") return { from: addDays(today, -6), to: today };
  if (preset === "30d") return { from: addDays(today, -29), to: today };
  return { from: today, to: today };
};

export const formatDateKey = (key: string, withYear = false) => {
  const d = keyToDate(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? ` ${d.getFullYear()}` : ""}`;
};

export const formatRangeLabel = ({ from, to }: DateRange) => {
  if (from === to) return formatDateKey(from, true);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${formatDateKey(from, !sameYear)} – ${formatDateKey(to, true)}`;
};

// Trip dates are calendar days stored as UTC midnight. They are handled as "YYYY-MM-DD"
// strings so the browser's time zone can never shift them to the previous day.

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_TRIP_DAYS = 366;

export const toIsoDay = (value?: string | null) => (value ? value.slice(0, 10) : "");

/** "2026-08-04" or an ISO timestamp -> "04-08-2026" */
export const formatDate = (value?: string | null) =>
  toIsoDay(value).split("-").reverse().join("-");

/** "04-08-2026" -> "2026-08-04", or "" when it is not a real date */
export const parseDate = (text: string) => {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(text);
  if (!match) return "";
  const [, day, month, year] = match;
  const iso = `${year}-${month}-${day}`;
  const date = new Date(`${iso}T00:00:00Z`);
  const isReal = !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso);
  return isReal && +year >= 1900 && +year <= 2100 ? iso : "";
};

/** "2026-08-04" -> "Tuesday, 04-08-2026" */
export const formatDateWithWeekday = (value: string) => {
  const weekday = new Date(`${toIsoDay(value)}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    timeZone: "UTC",
  });
  return `${weekday}, ${formatDate(value)}`;
};

export const countDays = (start: string, end: string) =>
  start && end ? Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS) + 1 : 0;

/** Every day from start to end, inclusive. Empty when the range is invalid. */
export const listDays = (start: string, end: string) => {
  const count = countDays(start, end);
  if (count < 1 || count > MAX_TRIP_DAYS) return [];
  return Array.from({ length: count }, (_, i) =>
    new Date(Date.parse(start) + i * DAY_MS).toISOString().slice(0, 10)
  );
};

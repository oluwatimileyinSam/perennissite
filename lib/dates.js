const LAGOS = "Africa/Lagos";

// YYYY-MM-DD in Lagos time.
export function lagosDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: LAGOS,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function lagosToday() {
  return lagosDate();
}

export function shiftDate(isoDate, days) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const moment = new Date(Date.UTC(y, m - 1, d, 12));
  moment.setUTCDate(moment.getUTCDate() + days);
  return moment.toISOString().slice(0, 10);
}

export function isValidDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
}

function parseKickoff(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const text = String(value);
  const moment = new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(text) ? text : `${text}Z`);
  return Number.isNaN(moment.getTime()) ? null : moment;
}

export function kickoffTime(value) {
  const moment = parseKickoff(value);
  if (!moment) return "TBC";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: LAGOS,
    hour: "2-digit",
    minute: "2-digit",
  }).format(moment);
}

export function kickoffSortKey(value) {
  return parseKickoff(value)?.getTime() ?? Number.MAX_SAFE_INTEGER;
}

export function prettyDate(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

export function shortDate(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

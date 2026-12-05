// Pure day-boundary helpers (local timezone, matching what the UI displays).

const DAY_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// 'YYYY-MM-DD' for the local calendar day a date falls on.
function localDayKey(dateLike) {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  if (isNaN(d)) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isDayKey(value) {
  return DAY_KEY_REGEX.test(value);
}

function isValidDate(value) {
  return value instanceof Date ? !isNaN(value) : !isNaN(new Date(value));
}

// Start of the local day (inclusive).
function dayStart(dayKey) {
  return new Date(`${dayKey}T00:00:00.000`);
}

// Start of the NEXT local day (exclusive upper bound).
function dayEndExclusive(dayKey) {
  const end = dayStart(dayKey);
  end.setDate(end.getDate() + 1);
  return end;
}

// Groups items by the local day of their `open_time` field.
// Returns a Map of dayKey -> array of items (insertion order preserved).
function groupByDay(items, dateField = 'open_time') {
  const groups = new Map();
  for (const item of items) {
    const key = localDayKey(item[dateField]);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return groups;
}

// Bounds for ?from=&to= query params. Date-only strings mean the whole local
// day: `to` is inclusive of that entire day (end bound is exclusive).
// Returns { start: Date|null, endExclusive: Date|null }.
function queryDayBounds(from, to) {
  const bounds = { start: null, endExclusive: null };
  if (from && isValidDate(from)) {
    bounds.start = isDayKey(from) ? dayStart(from) : new Date(from);
  }
  if (to && isValidDate(to)) {
    bounds.endExclusive = isDayKey(to)
      ? dayEndExclusive(to)
      : new Date(new Date(to).getTime() + 1);
  }
  return bounds;
}

module.exports = {
  localDayKey,
  isDayKey,
  isValidDate,
  dayStart,
  dayEndExclusive,
  groupByDay,
  queryDayBounds,
};

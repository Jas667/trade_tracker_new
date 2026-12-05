export function localDayKey(dateLike) {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function dayKeyToDate(dayKey) {
  const [y, m, d] = dayKey.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dayKey, delta) {
  const d = dayKeyToDate(dayKey);
  d.setDate(d.getDate() + delta);
  return localDayKey(d);
}

export function formatDayKey(dayKey) {
  return dayKeyToDate(dayKey).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function shortDayLabel(dayKey) {
  return dayKeyToDate(dayKey).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

export function todayKey() {
  return localDayKey(new Date());
}

// Impure helpers kept at module scope so component render code stays lint-clean.
export function nowISO() {
  return new Date().toISOString();
}

export function randomRef() {
  return Math.floor(Math.random() * 1e9) + 1;
}

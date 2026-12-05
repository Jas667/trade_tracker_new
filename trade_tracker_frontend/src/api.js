export const API = "http://localhost:3000";

export async function fetchJSON(path, options = {}) {
  const res = await fetch(`${API}${path}`, options);
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export function json(method, body) {
  return {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export function buildQuery({ from, to, tags } = {}) {
  const params = new URLSearchParams();
  if (from) params.append("from", from);
  if (to) params.append("to", to);
  if (tags && tags.length > 0) params.append("tags", tags.join(","));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export async function loadTrades(filters) {
  return fetchJSON(`/trades${buildQuery(filters)}`, { cache: "no-store" });
}

export async function loadTrade(id) {
  return fetchJSON(`/trades/${id}`, { cache: "no-store" });
}

export async function loadTags() {
  return fetchJSON("/trades/tags");
}

export async function loadAnalytics(filters) {
  const query = buildQuery(filters);
  const [plByHour, plByDirection, winRateData, avgData] = await Promise.all([
    fetchJSON(`/trades/analytics/pl-by-hour${query}`),
    fetchJSON(`/trades/analytics/pl-by-direction${query}`),
    fetchJSON(`/trades/analytics/win-rate${query}`),
    fetchJSON(`/trades/analytics/avg-win-loss${query}`),
  ]);
  return {
    plByHour,
    plByDirection,
    winRate: winRateData.winRate,
    buyWinRate: winRateData.buyWinRate || 0,
    sellWinRate: winRateData.sellWinRate || 0,
    avgWin: avgData.avgWin,
    avgLoss: avgData.avgLoss,
  };
}

export async function loadDays() {
  return fetchJSON("/days");
}

export async function loadDay(date) {
  return fetchJSON(`/days/${date}`);
}

export async function saveDayNote(date, notes) {
  return fetchJSON(`/days/${date}`, json("PUT", { notes }));
}

export function imageUrl(filename) {
  return `${API}/uploads/${filename}`;
}

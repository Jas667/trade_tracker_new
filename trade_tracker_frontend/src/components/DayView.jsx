import { useState, useEffect } from "react";
import NoteEditor from "./NoteEditor";
import { loadDay, loadDays, saveDayNote, imageUrl } from "../api";
import { addDays, formatDayKey } from "../utils/dates";

function DayTradeRow({ trade, onOpen }) {
  const firstDetail = trade.TradeDetails?.[0];
  const pnl = parseFloat(trade.realized_pnl || 0);
  const thumb = trade.TradeImages?.[0];

  return (
    <tr
      onClick={() => onOpen(trade)}
      style={{ cursor: "pointer" }}
    >
      <td>
        {new Date(trade.open_time).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })}
      </td>
      <td>{trade.market}</td>
      <td>{firstDetail?.buySell || "-"}</td>
      <td>{firstDetail?.price || "-"}</td>
      <td>{trade.status}</td>
      <td
        style={{
          color: pnl >= 0 ? "green" : "red",
          fontWeight: 500,
        }}
      >
        {trade.realized_pnl}
      </td>
      <td>{trade.Tags?.map((tag) => tag.name).join(", ")}</td>
      <td>
        {thumb ? (
          <img
            src={imageUrl(thumb.filename)}
            alt=""
            style={{
              width: 56,
              height: 36,
              objectFit: "cover",
              borderRadius: 3,
              border: "1px solid #ddd",
            }}
          />
        ) : (
          <span style={{ color: "#bbb", fontSize: 12 }}>—</span>
        )}
      </td>
    </tr>
  );
}

export default function DayView({ date, onDateChange, onOpenTrade }) {
  const [day, setDay] = useState({ date: "", notes: "", trades: [] });
  const [days, setDays] = useState([]);

  // Derived: stale day data means we're still loading the selected date
  const loading = day.date !== date;

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadDay(date), loadDays()])
      .then(([dayData, daysList]) => {
        if (!cancelled) {
          setDay(dayData);
          setDays(daysList);
        }
      })
      .catch((err) => {
        console.error("Failed to load day:", err);
      });
    return () => {
      cancelled = true;
    };
  }, [date]);

  const saveNote = async (notes) => {
    await saveDayNote(date, notes);
    setDays(await loadDays());
    setDay((d) => ({ ...d, notes }));
  };

  const trades = day.trades || [];
  const totalPnl = trades.reduce(
    (sum, t) => sum + parseFloat(t.realized_pnl || 0),
    0,
  );
  const wins = trades.filter((t) => parseFloat(t.realized_pnl || 0) > 0).length;
  const losses = trades.filter(
    (t) => parseFloat(t.realized_pnl || 0) < 0,
  ).length;

  return (
    <div>
      {/* Day navigation */}
      <div
        style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          marginBottom: 16,
          flexWrap: "wrap",
        }}
      >
        <button
          onClick={() => onDateChange(addDays(date, -1))}
          title="Previous day"
        >
          ← Prev
        </button>
        <input
          type="date"
          value={date}
          onChange={(e) => e.target.value && onDateChange(e.target.value)}
        />
        <button onClick={() => onDateChange(addDays(date, 1))} title="Next day">
          Next →
        </button>
        <h2 style={{ margin: 0 }}>{formatDayKey(date)}</h2>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 24 }}>
        <div>
          {/* Day summary */}
          <div
            style={{
              display: "flex",
              gap: 24,
              padding: "10px 16px",
              background: "#f8f9fa",
              borderRadius: 8,
              marginBottom: 16,
              fontSize: 14,
            }}
          >
            <span>
              <strong>Trades:</strong> {trades.length}
            </span>
            <span>
              <strong>Wins:</strong> <span style={{ color: "#10b981" }}>{wins}</span>
            </span>
            <span>
              <strong>Losses:</strong>{" "}
              <span style={{ color: "#ef4444" }}>{losses}</span>
            </span>
            <span>
              <strong>Total P&amp;L:</strong>{" "}
              <span
                style={{
                  color: totalPnl >= 0 ? "#10b981" : "#ef4444",
                  fontWeight: 600,
                }}
              >
                {totalPnl.toFixed(2)}
              </span>
            </span>
          </div>

          {/* Trades of the day */}
          {loading ? (
            <div style={{ color: "#666", padding: 20 }}>Loading…</div>
          ) : trades.length > 0 ? (
            <table
              border="1"
              cellPadding="8"
              style={{ width: "100%", borderCollapse: "collapse" }}
            >
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Market</th>
                  <th>Buy/Sell</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Realized P&amp;L</th>
                  <th>Tags</th>
                  <th>Chart</th>
                </tr>
              </thead>
              <tbody>
                {trades.map((t) => (
                  <DayTradeRow key={t.id} trade={t} onOpen={onOpenTrade} />
                ))}
              </tbody>
            </table>
          ) : (
            <div
              style={{
                textAlign: "center",
                padding: 32,
                color: "#666",
                background: "#fafafa",
                borderRadius: 8,
              }}
            >
              No trades on this day. You can still add a day note on the right.
            </div>
          )}
          <div style={{ fontSize: 12, color: "#888", marginTop: 8 }}>
            Click a trade to open its full details (screenshots + notes).
          </div>
        </div>

          {/* Day note */}
        <div>
          {loading ? (
            <div style={{ color: "#666" }}>Loading…</div>
          ) : (
            <NoteEditor
              key={date}
              label="Day Note"
              value={day.notes}
              onSave={saveNote}
              placeholder="How was the session? Overall thoughts, market conditions, what to improve..."
              rows={10}
            />
          )}
        </div>
      </div>

      {/* Other trading days (quick jump) */}
      {days.length > 0 && (
        <div style={{ marginTop: 28 }}>
          <strong>Jump to another day</strong>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              marginTop: 8,
            }}
          >
            {days.map((d) => (
              <button
                key={d.date}
                onClick={() => onDateChange(d.date)}
                style={{
                  background: d.date === date ? "#3b82f6" : "#eee",
                  color: d.date === date ? "white" : "black",
                  border: "none",
                  borderRadius: 14,
                  padding: "5px 12px",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                {new Date(d.date + "T12:00:00").toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "short",
                })}
                {"  "}
                <span
                  style={{
                    color:
                      d.date === date
                        ? "white"
                        : d.total_pnl >= 0
                          ? "#10b981"
                          : "#ef4444",
                  }}
                >
                  {d.total_pnl >= 0 ? "+" : ""}
                  {d.total_pnl}
                </span>
                {d.has_note && (
                  <span style={{ marginLeft: 4, fontSize: 11 }}>[note]</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

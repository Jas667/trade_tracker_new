import { useState } from "react";
import { fetchJSON, json } from "../api";

export default function TradesPage({ trades, onOpenTrade, onTradesChanged }) {
  const [currentPage, setCurrentPage] = useState(1);
  const TRADES_PER_PAGE = 20;

  const [form, setForm] = useState({
    dateTime: "",
    reference: "",
    market: "",
    tradeCcy: "USD",
    buySell: "Buy",
    orderType: "Market",
    quantity: "",
    price: "",
    spread: "0",
    openClose: "Open",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      dateTime: new Date(form.dateTime).toISOString(),
    };
    await fetchJSON(`/trades`, json("POST", payload));
    setForm({ ...form, reference: "", quantity: "", price: "" });
    setCurrentPage(1);
    onTradesChanged();
  };

  const sortedForTable = [...trades].sort(
    (a, b) => new Date(b.open_time) - new Date(a.open_time),
  );

  const totalPages = Math.max(1, Math.ceil(sortedForTable.length / TRADES_PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const paginatedTrades = sortedForTable.slice(
    (page - 1) * TRADES_PER_PAGE,
    page * TRADES_PER_PAGE,
  );

  return (
    <div>
      {/* Manual Entry Form */}
      <form
        onSubmit={handleSubmit}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
          gap: 8,
          marginBottom: 30,
        }}
      >
        <input
          type="datetime-local"
          value={form.dateTime}
          onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
          required
        />
        <input
          placeholder="Reference"
          value={form.reference}
          onChange={(e) => setForm({ ...form, reference: e.target.value })}
          required
        />
        <input
          placeholder="Market"
          value={form.market}
          onChange={(e) => setForm({ ...form, market: e.target.value })}
          required
        />
        <select
          value={form.buySell}
          onChange={(e) => setForm({ ...form, buySell: e.target.value })}
        >
          <option>Buy</option>
          <option>Sell</option>
        </select>
        <input
          placeholder="Quantity"
          type="number"
          step="0.01"
          value={form.quantity}
          onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          required
        />
        <input
          placeholder="Price"
          type="number"
          step="0.0001"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: e.target.value })}
          required
        />
        <input
          placeholder="Spread (positive)"
          type="number"
          step="0.0001"
          value={form.spread}
          onChange={(e) => setForm({ ...form, spread: e.target.value })}
        />
        <select
          value={form.openClose}
          onChange={(e) => setForm({ ...form, openClose: e.target.value })}
        >
          <option>Open</option>
          <option value="Full Close">Close (Partial or Full)</option>
        </select>
        <button type="submit" style={{ gridColumn: "span 2" }}>
          Add Trade
        </button>
      </form>

      {/* Trades Table */}
      <table
        border="1"
        cellPadding="8"
        style={{ width: "100%", borderCollapse: "collapse" }}
      >
        <thead>
          <tr>
            <th>Open Time</th>
            <th>Market</th>
            <th>Buy/Sell</th>
            <th>Price</th>
            <th>Status</th>
            <th>Remaining Qty</th>
            <th>Realized P&amp;L</th>
            <th>Tags</th>
            <th>Chart</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {paginatedTrades.length > 0 ? (
            paginatedTrades.map((t) => {
              const firstDetail = t.TradeDetails?.[0];
              return (
                <tr
                  key={t.id}
                  onClick={() => onOpenTrade(t)}
                  style={{ cursor: "pointer" }}
                >
                  <td>{new Date(t.open_time).toLocaleString()}</td>
                  <td>{t.market}</td>
                  <td>{firstDetail?.buySell || "-"}</td>
                  <td>{firstDetail?.price || "-"}</td>
                  <td>{t.status}</td>
                  <td>{t.remaining_quantity}</td>
                  <td
                    style={{
                      color: (t.realized_pnl || 0) >= 0 ? "green" : "red",
                      fontWeight: 500,
                    }}
                  >
                    {t.realized_pnl}
                  </td>
                  <td>{t.Tags?.map((tag) => tag.name).join(", ")}</td>
                  <td style={{ textAlign: "center" }}>
                    {(t.TradeImages?.length || 0) > 0 ? (
                      <span style={{ color: "#3b82f6", fontSize: 12 }}>
                        {t.TradeImages.length} img
                      </span>
                    ) : (
                      ""
                    )}
                  </td>
                  <td style={{ textAlign: "center" }}>
                    {t.notes ? (
                      <span style={{ color: "#10b981", fontSize: 12 }}>
                        note
                      </span>
                    ) : (
                      ""
                    )}
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td
                colSpan="10"
                style={{ textAlign: "center", padding: 20, color: "#666" }}
              >
                No trades found for the selected filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* Pagination */}
      {trades.length > TRADES_PER_PAGE && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
            marginTop: 16,
          }}
        >
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            style={{
              padding: "6px 14px",
              fontSize: 14,
              cursor: page === 1 ? "not-allowed" : "pointer",
              opacity: page === 1 ? 0.5 : 1,
            }}
          >
            ← Previous
          </button>

          <span style={{ fontSize: 14, color: "#444" }}>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong>{" "}
            &nbsp;•&nbsp; {trades.length} trades
          </span>

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            style={{
              padding: "6px 14px",
              fontSize: 14,
              cursor: page === totalPages ? "not-allowed" : "pointer",
              opacity: page === totalPages ? 0.5 : 1,
            }}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

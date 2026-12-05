import { useState } from "react";
import Modal from "./Modal";
import NoteEditor from "./NoteEditor";
import ImageUploader from "./ImageUploader";
import ImageGallery from "./ImageGallery";
import { fetchJSON, json, loadTrade } from "../api";
import { nowISO, randomRef } from "../utils/dates";

// Trade detail: summary, editable legs, tags, notes and screenshots.
export default function TradeDetailModal({
  trade,
  allTags,
  onClose,
  onUpdate,
  onListChanged,
  onTagsChanged,
  onDeleted,
  onOpenDay,
}) {
  const [editingDetail, setEditingDetail] = useState(null);
  const [tagInput, setTagInput] = useState("");

  const reload = async () => {
    const updated = await loadTrade(trade.id);
    onUpdate(updated);
    onListChanged();
  };

  const saveDetail = async (detail) => {
    await fetchJSON(`/trades/details/${detail.id}`, json("PUT", detail));
    setEditingDetail(null);
    await reload();
  };

  const deleteDetail = async (id) => {
    if (!confirm("Delete this trade detail?")) return;
    await fetchJSON(`/trades/details/${id}`, { method: "DELETE" });
    await reload();
  };

  const addNewDetail = async () => {
    const newDetail = {
      trade_id: trade.id,
      dateTime: nowISO(),
      reference: randomRef(),
      market: trade.market,
      tradeCcy: "GBP",
      buySell: "Buy",
      orderType: "Market",
      quantity: 0,
      price: 0,
      spread: 0,
      openClose: "Open",
    };
    await fetchJSON(`/trades/details`, json("POST", newDetail));
    await reload();
  };

  const addTag = async () => {
    const name = tagInput.trim();
    if (!name) return;
    await fetchJSON(`/trades/tags`, json("POST", { name }));
    await fetchJSON(`/trades/${trade.id}/tags`, json("POST", { name }));
    setTagInput("");
    await reload();
    onTagsChanged();
  };

  const removeTag = async (tagId) => {
    await fetchJSON(`/trades/${trade.id}/tags/${tagId}`, {
      method: "DELETE",
    });
    await reload();
    onTagsChanged();
  };

  const saveNotes = async (notes) => {
    await fetchJSON(`/trades/${trade.id}`, json("PUT", { notes }));
    await reload();
  };

  const deleteImage = async (img) => {
    await fetchJSON(`/trades/images/${img.id}`, { method: "DELETE" });
    await reload();
  };

  const deleteTrade = async () => {
    if (!confirm("Delete this trade?")) return;
    await fetchJSON(`/trades/${trade.id}`, { method: "DELETE" });
    onDeleted();
  };

  return (
    <Modal onClose={onClose} width={560}>
      <h2 style={{ marginTop: 0 }}>
        Trade on {trade.market}{" "}
        <span
          style={{
            fontSize: 13,
            fontWeight: 400,
            color: trade.status === "closed" ? "#666" : "#3b82f6",
            background: trade.status === "closed" ? "#eee" : "#dbeafe",
            padding: "2px 8px",
            borderRadius: 10,
            verticalAlign: "middle",
          }}
        >
          {trade.status}
        </span>
      </h2>

      <div style={{ marginBottom: 14, fontSize: 14, color: "#444" }}>
        <strong>Opened:</strong>{" "}
        {new Date(trade.open_time).toLocaleString()}
        {trade.close_time && (
          <>
            {" "}
            &nbsp; <strong>Closed:</strong>{" "}
            {new Date(trade.close_time).toLocaleString()}
          </>
        )}
        <br />
        <strong>Remaining Qty:</strong> {trade.remaining_quantity}
        {"   "}
        <strong>Realized P&amp;L:</strong>{" "}
        <span
          style={{
            color: Number(trade.realized_pnl) >= 0 ? "#10b981" : "#ef4444",
            fontWeight: 600,
          }}
        >
          {trade.realized_pnl}
        </span>
      </div>

      {/* Screenshots */}
      <div style={{ marginBottom: 16 }}>
        <strong>Chart Screenshots</strong>
        <ImageGallery images={trade.TradeImages} onDelete={deleteImage} />
        <div style={{ marginTop: 8 }}>
          <ImageUploader tradeId={trade.id} onUploaded={reload} />
        </div>
      </div>

      {/* Notes */}
      <div style={{ marginBottom: 16 }}>
        <NoteEditor
          key={trade.id}
          label="Trade Notes"
          value={trade.notes}
          onSave={saveNotes}
          placeholder="Why did you take this trade? What happened? Lessons learned..."
        />
      </div>

      {/* Legs */}
      <div style={{ marginBottom: 16 }}>
        <strong>Trade Details:</strong>
        {trade.TradeDetails?.map((d) => (
          <div
            key={d.id}
            style={{
              border: "1px solid #ddd",
              padding: 8,
              margin: "6px 0",
              borderRadius: 4,
            }}
          >
            {editingDetail?.id === d.id ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 6,
                }}
              >
                <input
                  type="datetime-local"
                  value={editingDetail.dateTime?.slice(0, 16)}
                  onChange={(e) =>
                    setEditingDetail({
                      ...editingDetail,
                      dateTime: e.target.value,
                    })
                  }
                />
                <input
                  value={editingDetail.reference}
                  onChange={(e) =>
                    setEditingDetail({
                      ...editingDetail,
                      reference: e.target.value,
                    })
                  }
                />
                <input
                  value={editingDetail.market}
                  onChange={(e) =>
                    setEditingDetail({
                      ...editingDetail,
                      market: e.target.value,
                    })
                  }
                />
                <select
                  value={editingDetail.buySell}
                  onChange={(e) =>
                    setEditingDetail({
                      ...editingDetail,
                      buySell: e.target.value,
                    })
                  }
                >
                  <option>Buy</option>
                  <option>Sell</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  value={editingDetail.quantity}
                  onChange={(e) =>
                    setEditingDetail({
                      ...editingDetail,
                      quantity: e.target.value,
                    })
                  }
                />
                <input
                  type="number"
                  step="0.0001"
                  value={editingDetail.price}
                  onChange={(e) =>
                    setEditingDetail({
                      ...editingDetail,
                      price: e.target.value,
                    })
                  }
                />
                <button onClick={() => saveDetail(editingDetail)}>Save</button>
                <button onClick={() => setEditingDetail(null)}>Cancel</button>
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>
                  {new Date(d.dateTime).toLocaleString()} — {d.buySell}{" "}
                  {d.quantity} @ {d.price} ({d.openClose})
                </span>
                <span>
                  <button onClick={() => setEditingDetail({ ...d })}>
                    Edit
                  </button>
                  <button
                    onClick={() => deleteDetail(d.id)}
                    style={{ marginLeft: 4, color: "red" }}
                  >
                    Delete
                  </button>
                </span>
              </div>
            )}
          </div>
        ))}
        <button onClick={addNewDetail} style={{ marginTop: 8 }}>
          + Add New Detail
        </button>
      </div>

      {/* Tags */}
      <div style={{ marginTop: 16 }}>
        <strong>Tags on this Trade:</strong>
        <div style={{ margin: "6px 0" }}>
          {trade.Tags?.length > 0 ? (
            trade.Tags.map((tag) => (
              <span
                key={tag.id}
                style={{
                  background: "#eee",
                  padding: "2px 6px",
                  marginRight: 6,
                  borderRadius: 3,
                }}
              >
                {tag.name}{" "}
                <button
                  onClick={() => removeTag(tag.id)}
                  style={{
                    color: "#666",
                    border: "none",
                    background: "none",
                  }}
                >
                  ×
                </button>
              </span>
            ))
          ) : (
            <span style={{ color: "#666" }}>No tags</span>
          )}
        </div>

        <input
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder="Add tag..."
          list="tag-suggestions"
        />
        <datalist id="tag-suggestions">
          {Array.isArray(allTags) &&
            allTags.map((tag) => <option key={tag.id} value={tag.name} />)}
        </datalist>
        <button onClick={addTag} style={{ marginLeft: 8 }}>
          Add
        </button>
      </div>

      <div style={{ marginTop: 20, display: "flex", gap: 8 }}>
        <button onClick={onClose}>Close</button>
        {onOpenDay && (
          <button
            onClick={() => onOpenDay(trade.open_time)}
            style={{ background: "#3b82f6", color: "white" }}
          >
            View Day
          </button>
        )}
        <button
          onClick={deleteTrade}
          style={{ background: "#ef4444", color: "white" }}
        >
          Delete Trade
        </button>
      </div>
    </Modal>
  );
}

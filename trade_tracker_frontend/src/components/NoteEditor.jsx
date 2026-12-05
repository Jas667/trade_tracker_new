import { useState } from "react";

// Editable note block with explicit Save + saved/unsaved feedback.
// Remount via `key` when switching entity (trade/day) to reset state.
export default function NoteEditor({
  value,
  onSave,
  placeholder = "Write your notes here...",
  rows = 5,
  label = "Notes",
}) {
  const [text, setText] = useState(value || "");
  const [status, setStatus] = useState("idle"); // idle | saving | saved | error
  const [dirty, setDirty] = useState(false);

  const handleSave = async () => {
    setStatus("saving");
    try {
      await onSave(text);
      setDirty(false);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div>
      {label && (
        <strong style={{ display: "block", marginBottom: 6 }}>{label}</strong>
      )}
      <textarea
        value={text}
        placeholder={placeholder}
        rows={rows}
        onChange={(e) => {
          setText(e.target.value);
          setDirty(true);
          if (status === "saved" || status === "error") setStatus("idle");
        }}
        style={{
          width: "100%",
          boxSizing: "border-box",
          fontFamily: "inherit",
          fontSize: 14,
          padding: 8,
          borderRadius: 4,
          border: "1px solid #ddd",
          resize: "vertical",
        }}
      />
      <div
        style={{
          marginTop: 6,
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <button
          onClick={handleSave}
          disabled={status === "saving" || (!dirty && status !== "error")}
          style={{
            background: dirty || status === "error" ? "#3b82f6" : "#eee",
            color: dirty || status === "error" ? "white" : "#999",
            cursor: dirty || status === "error" ? "pointer" : "default",
          }}
        >
          {status === "saving" ? "Saving..." : "Save Note"}
        </button>
        {status === "saved" && (
          <span style={{ color: "#10b981", fontSize: 12 }}>Saved ✓</span>
        )}
        {status === "error" && (
          <span style={{ color: "#ef4444", fontSize: 12 }}>
            Failed to save — try again
          </span>
        )}
      </div>
    </div>
  );
}

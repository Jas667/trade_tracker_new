import { useState } from "react";
import Modal from "./Modal";
import { fetchJSON, json } from "../api";

// Bulk import of statement lines.
export default function PasteModal({ onClose, onImported }) {
  const [pasteText, setPasteText] = useState("");
  const [error, setError] = useState("");

  const handlePasteSubmit = async () => {
    const trimmed = pasteText.trim();
    if (!trimmed) return;

    const lines = trimmed.split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      if (!line.startsWith("Germany 40 DFT")) {
        setError(
          `Line ${i + 1} does not start with "Germany 40 DFT":\n\n${line}`,
        );
        return;
      }
    }

    try {
      const result = await fetchJSON(
        `/trades/paste`,
        json("POST", { text: pasteText }),
      );
      alert(`Imported ${result.imported} trades`);
      onImported();
    } catch (err) {
      setError("Error: " + (err.message || "Failed to import"));
    }
  };

  return (
    <Modal onClose={onClose} width={520}>
      <h3 style={{ marginTop: 0 }}>Paste Trades from Statement</h3>
      <textarea
        value={pasteText}
        onChange={(e) => {
          setPasteText(e.target.value);
          setError("");
        }}
        placeholder="Paste lines here..."
        style={{
          width: "100%",
          height: 200,
          fontFamily: "monospace",
          fontSize: 13,
          boxSizing: "border-box",
        }}
      />
      {error && (
        <div style={{ color: "#ef4444", fontSize: 12, marginTop: 8 }}>
          {error}
        </div>
      )}
      <div
        style={{
          marginTop: 16,
          display: "flex",
          gap: 8,
          justifyContent: "flex-end",
        }}
      >
        <button
          onClick={() => {
            onClose();
          }}
        >
          Cancel
        </button>
        <button
          onClick={handlePasteSubmit}
          style={{ background: "#10b981", color: "white" }}
        >
          Import Trades
        </button>
      </div>
    </Modal>
  );
}

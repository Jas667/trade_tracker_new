import { useEffect, useRef, useState } from "react";
import { fetchJSON } from "../api";

const ALLOWED = "image/png,image/jpeg,image/gif,image/webp";

// Attach screenshots to a trade: file picker + drag-and-drop + clipboard paste.
export default function ImageUploader({ tradeId, onUploaded }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const uploadFile = async (file) => {
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      setError("Only PNG, JPEG, GIF or WebP images are allowed");
      return;
    }
    setError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const created = await fetchJSON(`/trades/${tradeId}/images`, {
        method: "POST",
        body: formData,
      });
      onUploaded(created);
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  // Screenshot paste (Ctrl+V) anywhere while the uploader is mounted
  useEffect(() => {
    const onPaste = (e) => {
      const item = Array.from(e.clipboardData?.items || []).find((i) =>
        i.type.startsWith("image/"),
      );
      if (item) {
        e.preventDefault();
        uploadFile(item.getAsFile());
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        uploadFile(e.dataTransfer.files?.[0]);
      }}
      style={{
        border: `2px dashed ${dragOver ? "#3b82f6" : "#ddd"}`,
        borderRadius: 6,
        padding: 14,
        textAlign: "center",
        background: dragOver ? "#eff6ff" : "#fafafa",
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED}
        style={{ display: "none" }}
        onChange={(e) => {
          uploadFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div style={{ fontSize: 13, color: "#666", marginBottom: 8 }}>
        {uploading
          ? "Uploading..."
          : "Drag & drop a chart screenshot here, paste one (Ctrl+V), or"}
      </div>
      <button
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        style={{ background: "#3b82f6", color: "white" }}
      >
        {uploading ? "Uploading..." : "Attach Image"}
      </button>
      {error && (
        <div style={{ color: "#ef4444", fontSize: 12, marginTop: 8 }}>
          {error}
        </div>
      )}
    </div>
  );
}

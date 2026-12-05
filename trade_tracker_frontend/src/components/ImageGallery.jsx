import { useState } from "react";
import { imageUrl } from "../api";

// Thumbnail grid for a trade's screenshots; click opens a full-size lightbox.
export default function ImageGallery({ images, onDelete }) {
  const [lightbox, setLightbox] = useState(null); // image being viewed

  if (!images || images.length === 0) return null;

  return (
    <div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          marginTop: 6,
        }}
      >
        {images.map((img) => (
          <div
            key={img.id}
            style={{
              position: "relative",
              width: 120,
              height: 80,
              borderRadius: 4,
              overflow: "hidden",
              border: "1px solid #ddd",
              cursor: "pointer",
            }}
            onClick={() => setLightbox(img)}
            title={img.original_name}
          >
            <img
              src={imageUrl(img.filename)}
              alt={img.original_name}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
            {onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm("Delete this image?")) onDelete(img);
                }}
                style={{
                  position: "absolute",
                  top: 2,
                  right: 2,
                  background: "rgba(239,68,68,0.9)",
                  color: "white",
                  border: "none",
                  borderRadius: 3,
                  fontSize: 11,
                  padding: "1px 5px",
                  cursor: "pointer",
                }}
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>

      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.85)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 300,
            cursor: "zoom-out",
            padding: 20,
            boxSizing: "border-box",
          }}
        >
          <img
            src={imageUrl(lightbox.filename)}
            alt={lightbox.original_name}
            style={{
              maxWidth: "92vw",
              maxHeight: "82vh",
              objectFit: "contain",
              borderRadius: 4,
            }}
          />
          <div style={{ color: "#ccc", fontSize: 13, marginTop: 10 }}>
            {lightbox.original_name} — click anywhere to close
          </div>
        </div>
      )}
    </div>
  );
}

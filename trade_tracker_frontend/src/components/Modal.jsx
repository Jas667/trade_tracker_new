const overlay = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  background: "rgba(0,0,0,0.5)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 100,
};

export default function Modal({ children, onClose, width = 420, zIndex }) {
  return (
    <div
      style={zIndex ? { ...overlay, zIndex } : overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        style={{
          background: "white",
          padding: 24,
          width,
          maxWidth: "92vw",
          maxHeight: "85vh",
          overflowY: "auto",
          borderRadius: 8,
          boxSizing: "border-box",
        }}
      >
        {children}
      </div>
    </div>
  );
}

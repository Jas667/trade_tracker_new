import Modal from "./Modal";
import { fetchJSON } from "../api";

// Global tag list with delete.
export default function ManageTagsModal({ allTags, onClose, onTagsChanged }) {
  const deleteTag = async (tag) => {
    if (!confirm(`Delete tag "${tag.name}"? It will be removed from all trades.`))
      return;
    await fetchJSON(`/trades/tags/${tag.id}`, { method: "DELETE" });
    onTagsChanged();
  };

  return (
    <Modal onClose={onClose} width={400}>
      <h3>Manage Tags</h3>
      <div style={{ maxHeight: 300, overflowY: "auto", margin: "12px 0" }}>
        {allTags.length > 0 ? (
          allTags.map((tag) => (
            <div
              key={tag.id}
              style={{
                padding: "4px 0",
                borderBottom: "1px solid #eee",
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              {tag.name}
              <button onClick={() => deleteTag(tag)} style={{ color: "red" }}>
                Delete
              </button>
            </div>
          ))
        ) : (
          <div style={{ color: "#666" }}>No tags yet</div>
        )}
      </div>
      <button onClick={onClose}>Close</button>
    </Modal>
  );
}

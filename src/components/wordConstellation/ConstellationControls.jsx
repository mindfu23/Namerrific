import { useState, useRef } from "react";

function downloadFile(content, filename, type = "application/json") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ConstellationControls({ onSearch, loading, stats, onClear, onFitAll, onSave, onLoad }) {
  const [searchTerm, setSearchTerm] = useState("");
  const fileInputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      onSearch(searchTerm.trim());
      setSearchTerm("");
    }
  };

  const handleSave = () => {
    const data = onSave();
    if (!data) return;
    const timestamp = new Date().toISOString().slice(0, 10);
    const rootWords = data.nodes.filter((n) => n.isRoot).map((n) => n.id).join("-");
    const filename = `constellation-${rootWords || "unnamed"}-${timestamp}.json`;
    downloadFile(JSON.stringify(data, null, 2), filename);
  };

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = JSON.parse(evt.target.result);
        if (data.nodes && data.links) {
          onLoad(data);
        }
      } catch {
        // invalid file
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="constellation-controls">
      <form className="constellation-search" onSubmit={handleSubmit}>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={stats.nodes > 0 ? "Add another word..." : "Enter a word to begin..."}
          className="constellation-input"
        />
        <button
          type="submit"
          disabled={loading || !searchTerm.trim()}
          className="constellation-search-btn"
        >
          {loading ? "..." : "+"}
        </button>
      </form>
      <div className="constellation-stats">
        {stats.nodes > 0 && (
          <span className="stat-text">
            {stats.nodes} words · {stats.edges} links
          </span>
        )}
        <button className="constellation-action-btn load-btn" onClick={handleLoadClick}>
          Load
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileChange}
          style={{ display: "none" }}
        />
        {stats.nodes > 0 && (
          <>
            <button className="constellation-action-btn save-btn" onClick={handleSave}>
              Save
            </button>
            <button className="constellation-action-btn fit-btn" onClick={onFitAll}>
              Fit All
            </button>
            <button className="constellation-action-btn clear-btn" onClick={onClear}>
              Clear
            </button>
          </>
        )}
      </div>
    </div>
  );
}

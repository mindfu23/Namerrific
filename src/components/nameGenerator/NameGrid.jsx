import NameCard from "./NameCard";

export default function NameGrid({ results, seedWords, onSave }) {
  if (!results) {
    return (
      <div className="empty-state">
        Enter seed words above and click Generate.
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="empty-state">
        No names generated — try different seed words.
      </div>
    );
  }

  return (
    <>
      <div className="results-header">
        <div className="results-info">
          {results.length} names generated from: {seedWords.join(", ")}
        </div>
        <button className="save-results-btn" onClick={onSave}>
          Save Names
        </button>
      </div>
      <div className="results-grid">
        {results.map((item, i) => (
          <NameCard key={`${item.name}-${i}`} name={item.name} style={item.style} />
        ))}
      </div>
    </>
  );
}

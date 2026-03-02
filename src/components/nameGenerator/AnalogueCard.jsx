import { useWordContext } from "../../context/WordContext";

const LANG_COLORS = {
  Latin: "var(--lang-latin)",
  "Ancient Greek": "var(--lang-greek)",
  Sanskrit: "var(--lang-sanskrit)",
  PIE: "var(--lang-pie)",
};

export default function AnalogueCard({ language, results, loading, error }) {
  const { sendToConstellation } = useWordContext();
  const color = LANG_COLORS[language] || "var(--text-secondary)";

  return (
    <div className="analogue-card" style={{ borderColor: color + "33" }}>
      <div className="analogue-header" style={{ color }}>
        {language}
      </div>
      <div className="analogue-body">
        {loading && <div className="analogue-loading">Searching...</div>}
        {error && <div className="analogue-error">{error}</div>}
        {!loading && !error && results.length === 0 && (
          <div className="analogue-empty">No results</div>
        )}
        {!loading &&
          results.map((r, i) => (
            <div key={i} className="analogue-result">
              <span
                className="analogue-lemma"
                style={{ color }}
                onClick={() => sendToConstellation(r.lemma || r.root)}
                title="Explore in constellation"
              >
                {r.lemma || r.root}
              </span>
              {r.pos && <span className="analogue-pos">{r.pos}</span>}
              {r.meaning && <span className="analogue-meaning">{r.meaning}</span>}
              {r.definition && <span className="analogue-meaning">{r.definition}</span>}
            </div>
          ))}
      </div>
    </div>
  );
}

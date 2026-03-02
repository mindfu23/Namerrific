import { useState, useEffect, useRef } from "react";
import { lookupAllAncientLanguages } from "../../services/ancientWordApi";
import { lookupPIE } from "../../services/pieDataService";
import AnalogueCard from "./AnalogueCard";

function WordRow({ word }) {
  const [results, setResults] = useState({ latin: [], greek: [], sanskrit: [] });
  const [pieResults, setPieResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pieLoading, setPieLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setPieLoading(true);

    lookupAllAncientLanguages(word)
      .then(setResults)
      .finally(() => setLoading(false));

    lookupPIE(word)
      .then((roots) =>
        setPieResults(
          roots.map((r) => ({
            lemma: r.root,
            root: r.root,
            meaning: r.meaning,
            descendants: r.descendants,
          }))
        )
      )
      .finally(() => setPieLoading(false));
  }, [word]);

  return (
    <div className="analogue-word-row">
      <h3 className="analogues-title">
        "<span className="analogues-word">{word}</span>"
      </h3>
      <div className="analogues-grid">
        <AnalogueCard language="Latin" results={results.latin} loading={loading} />
        <AnalogueCard language="Ancient Greek" results={results.greek} loading={loading} />
        <AnalogueCard language="Sanskrit" results={results.sanskrit} loading={loading} />
        <AnalogueCard language="PIE" results={pieResults} loading={pieLoading} />
      </div>
      {pieResults.length > 0 && (
        <div className="pie-descendants">
          {pieResults.map((r, i) => (
            <div key={i} className="pie-root-detail">
              <span className="pie-root-label">{r.root}</span>
              <span className="pie-root-meaning">"{r.meaning}"</span>
              {r.descendants && (
                <span className="pie-desc-list">
                  {r.descendants.map((d, j) => (
                    <span key={j} className="pie-desc-item">
                      {d.lang}: {d.word}
                      {j < r.descendants.length - 1 ? " · " : ""}
                    </span>
                  ))}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AncientAnalogues({ words }) {
  if (!words || words.length === 0) return null;

  return (
    <div className="ancient-analogues">
      <h2 className="analogues-section-title">Ancient Analogues</h2>
      {words.map((word) => (
        <WordRow key={word} word={word} />
      ))}
    </div>
  );
}

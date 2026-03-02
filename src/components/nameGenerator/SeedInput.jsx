import { useState } from "react";

export default function SeedInput({ onGenerate, loading }) {
  const [seeds, setSeeds] = useState("");
  const [style, setStyle] = useState("all");
  const [count, setCount] = useState(40);

  const handleSubmit = (e) => {
    e.preventDefault();
    const words = seeds.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    onGenerate(words, count, style);
  };

  return (
    <form className="seed-input-form" onSubmit={handleSubmit}>
      <div className="seed-input-row">
        <div className="field field-seeds">
          <label htmlFor="seeds">Seed Words</label>
          <input
            type="text"
            id="seeds"
            value={seeds}
            onChange={(e) => setSeeds(e.target.value)}
            placeholder="e.g. info data synth quantum"
            autoComplete="off"
            autoFocus
          />
        </div>
        <div className="field">
          <label htmlFor="style">Style</label>
          <select id="style" value={style} onChange={(e) => setStyle(e.target.value)}>
            <option value="all">All</option>
            <option value="prefix">Prefix</option>
            <option value="suffix">Suffix</option>
            <option value="compound">Compound</option>
            <option value="blend">Blend</option>
            <option value="truncate">Truncate</option>
          </select>
        </div>
        <div className="field count-field">
          <label>Count</label>
          <div className="count-row">
            <input
              type="range"
              min="10"
              max="120"
              step="10"
              value={count}
              onChange={(e) => setCount(parseInt(e.target.value, 10))}
            />
            <span className="count-display">{count}</span>
          </div>
        </div>
        <button type="submit" className="btn-generate" disabled={loading || !seeds.trim()}>
          {loading ? "..." : "Generate"}
        </button>
      </div>
    </form>
  );
}

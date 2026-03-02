import { useState, useEffect, useCallback } from "react";
import { useWordContext } from "../../context/WordContext";
import { generateNames } from "../../lib/nameGenerator";
import SeedInput from "./SeedInput";
import NameGrid from "./NameGrid";
import AncientAnalogues from "./AncientAnalogues";

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function NameGeneratorTab() {
  const [results, setResults] = useState(null);
  const [seedWords, setSeedWords] = useState([]);
  const [analogueWords, setAnalogueWords] = useState([]);
  const { pendingAction, clearPendingAction } = useWordContext();

  useEffect(() => {
    if (pendingAction?.type === "generate") {
      const word = pendingAction.word;
      clearPendingAction();
      const words = [word];
      setSeedWords(words);
      setResults(generateNames(words, 40, "all"));
      setAnalogueWords(words);
    }
  }, [pendingAction, clearPendingAction]);

  const handleGenerate = (words, count, style) => {
    setSeedWords(words);
    const names = generateNames(words, count, style);
    setResults(names);
    setAnalogueWords(words);
  };

  const handleSave = useCallback(() => {
    if (!results || results.length === 0) return;
    const timestamp = new Date().toISOString().slice(0, 10);
    const seedLabel = seedWords.join("-");

    // Build a readable text file
    const lines = [];
    lines.push("NAMERRIFIC — Generated Names");
    lines.push(`Date: ${new Date().toLocaleString()}`);
    lines.push(`Seed words: ${seedWords.join(", ")}`);
    lines.push(`Results: ${results.length}`);
    lines.push("");
    lines.push("─".repeat(40));
    lines.push("");

    // Group by style
    const byStyle = {};
    results.forEach((r) => {
      if (!byStyle[r.style]) byStyle[r.style] = [];
      byStyle[r.style].push(r.name);
    });

    for (const [style, names] of Object.entries(byStyle)) {
      lines.push(`${style.toUpperCase()} (${names.length})`);
      names.forEach((name) => lines.push(`  ${name}`));
      lines.push("");
    }

    // All names flat list
    lines.push("─".repeat(40));
    lines.push("");
    lines.push("ALL NAMES (sorted by score)");
    results.forEach((r) => lines.push(`  ${r.name}  [${r.style}]`));

    const filename = `namerrific-${seedLabel}-${timestamp}.txt`;
    downloadFile(lines.join("\n"), filename, "text/plain");
  }, [results, seedWords]);

  return (
    <div className="name-generator-tab">
      <SeedInput onGenerate={handleGenerate} />
      <NameGrid results={results} seedWords={seedWords} onSave={handleSave} />
      <AncientAnalogues words={analogueWords} />
    </div>
  );
}

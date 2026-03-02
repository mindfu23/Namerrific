import { useState } from "react";
import { useWordContext } from "../../context/WordContext";

export default function NameCard({ name, style }) {
  const [showCopied, setShowCopied] = useState(false);
  const { sendToConstellation } = useWordContext();

  const handleCopy = () => {
    navigator.clipboard.writeText(name).then(() => {
      setShowCopied(true);
      setTimeout(() => setShowCopied(false), 800);
    });
  };

  const handleExplore = (e) => {
    e.stopPropagation();
    sendToConstellation(name.toLowerCase());
  };

  return (
    <div className={`name-card ${showCopied ? "show-copied" : ""}`} onClick={handleCopy}>
      <div className="name-text">{name}</div>
      <div className="name-style">{style}</div>
      <button
        className="explore-btn"
        onClick={handleExplore}
        title="Explore in Word Constellation"
      >
        *
      </button>
      <div className="copied-toast">Copied!</div>
    </div>
  );
}

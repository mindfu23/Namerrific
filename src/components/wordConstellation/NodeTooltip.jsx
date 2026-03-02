import { useWordContext } from "../../context/WordContext";

const DEPTH_COLORS = [
  "#f0c27f", "#7ec8e3", "#c3aed6", "#87d68d",
  "#f2a6a6", "#a6d1f2", "#f2d6a6", "#a6f2d1",
];

const getNodeColor = (depth) => DEPTH_COLORS[depth % DEPTH_COLORS.length];

export default function NodeTooltip({ node }) {
  const { sendToGenerator } = useWordContext();

  if (!node) return null;
  const color = getNodeColor(node.depth);

  return (
    <div className="node-tooltip">
      <span className="tooltip-name" style={{ color }}>{node.id}</span>
      <span className="tooltip-sep">·</span>
      <span className="tooltip-depth">depth {node.depth}</span>
      {node.score < 1 && (
        <>
          <span className="tooltip-sep">·</span>
          <span className="tooltip-score">
            similarity {(node.score * 100).toFixed(0)}%
          </span>
        </>
      )}
      <span className="tooltip-sep">·</span>
      <span className="tooltip-action" style={{ color, opacity: 0.7 }}>
        {node.expanded ? "click to collapse" : "click to expand"}
      </span>
      <span className="tooltip-sep">·</span>
      <button
        className="tooltip-use-btn"
        onClick={() => sendToGenerator(node.id)}
      >
        Use as Seed
      </button>
    </div>
  );
}

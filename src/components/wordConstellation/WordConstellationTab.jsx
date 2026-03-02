import { useState, useEffect, useRef, useCallback } from "react";
import { useWordContext } from "../../context/WordContext";
import { getRelatedWords } from "../../services/conceptNetApi";
import ForceGraph from "./ForceGraph";
import ConstellationControls from "./ConstellationControls";
import NodeTooltip from "./NodeTooltip";

export default function WordConstellationTab() {
  const nodesRef = useRef([]);
  const linksRef = useRef([]);
  const [nodes, setNodes] = useState([]);
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [stats, setStats] = useState({ nodes: 0, edges: 0 });
  const { pendingAction, clearPendingAction } = useWordContext();

  const collapseWord = useCallback((word) => {
    const key = word.toLowerCase().trim();
    const node = nodesRef.current.find((n) => n.id === key);
    if (!node || !node.expanded) return;

    // Find direct children: nodes linked to this word that were added by expanding it
    const childIds = new Set();
    linksRef.current.forEach((l) => {
      const srcId = l.source.id || l.source;
      const tgtId = l.target.id || l.target;
      if (srcId === key) {
        const child = nodesRef.current.find((n) => n.id === tgtId);
        if (child && !child.isRoot) childIds.add(tgtId);
      } else if (tgtId === key) {
        const child = nodesRef.current.find((n) => n.id === srcId);
        if (child && !child.isRoot) childIds.add(srcId);
      }
    });

    // Keep children that have other connections (linked to nodes besides the collapsed one)
    const protectedIds = new Set();
    childIds.forEach((childId) => {
      const otherLinks = linksRef.current.filter((l) => {
        const srcId = l.source.id || l.source;
        const tgtId = l.target.id || l.target;
        return (
          (srcId === childId && tgtId !== key) ||
          (tgtId === childId && srcId !== key)
        );
      });
      if (otherLinks.length > 0) protectedIds.add(childId);
    });

    // Remove unprotected children and their links
    const removeIds = new Set([...childIds].filter((id) => !protectedIds.has(id)));

    // Also recursively collect children of removed nodes that are expanded
    const collectDescendants = (parentId) => {
      linksRef.current.forEach((l) => {
        const srcId = l.source.id || l.source;
        const tgtId = l.target.id || l.target;
        let childId = null;
        if (srcId === parentId) childId = tgtId;
        else if (tgtId === parentId) childId = srcId;
        if (childId && !removeIds.has(childId) && childId !== key) {
          const child = nodesRef.current.find((n) => n.id === childId);
          if (child && !child.isRoot && !protectedIds.has(childId)) {
            // Check if ALL its links are to nodes being removed or to the parent chain
            const externalLinks = linksRef.current.filter((l2) => {
              const s = l2.source.id || l2.source;
              const t = l2.target.id || l2.target;
              const otherId = s === childId ? t : t === childId ? s : null;
              return otherId && !removeIds.has(otherId) && otherId !== parentId && otherId !== key;
            });
            if (externalLinks.length === 0) {
              removeIds.add(childId);
              collectDescendants(childId);
            }
          }
        }
      });
    };
    removeIds.forEach((id) => collectDescendants(id));

    node.expanded = false;

    const newNodes = nodesRef.current.filter((n) => !removeIds.has(n.id));
    const newLinks = linksRef.current.filter((l) => {
      const srcId = l.source.id || l.source;
      const tgtId = l.target.id || l.target;
      return !removeIds.has(srcId) && !removeIds.has(tgtId);
    });

    nodesRef.current = newNodes;
    linksRef.current = newLinks;
    setNodes([...newNodes]);
    setLinks([...newLinks]);
    setStats({ nodes: newNodes.length, edges: newLinks.length });
  }, []);

  const expandWord = useCallback(async (word, depth = 0) => {
    const key = word.toLowerCase().trim();
    const existingNode = nodesRef.current.find((n) => n.id === key);
    if (existingNode && existingNode.expanded) return;

    setLoading(true);
    setError(null);

    try {
      const related = await getRelatedWords(key);

      if (related.length === 0) {
        setError(`No related words found for "${word}"`);
        setLoading(false);
        return;
      }

      // Add or update source node
      if (!existingNode) {
        nodesRef.current = [...nodesRef.current, {
          id: key,
          depth,
          isRoot: depth === 0,
          expanded: true,
          score: 1,
          x: 400 + (Math.random() - 0.5) * 100,
          y: 300 + (Math.random() - 0.5) * 100,
        }];
      } else {
        existingNode.expanded = true;
      }

      // Add related nodes and links
      const newNodes = [...nodesRef.current];
      const newLinks = [...linksRef.current];

      related.forEach((r) => {
        if (!newNodes.find((n) => n.id === r.word)) {
          const sourceNode = newNodes.find((n) => n.id === key);
          newNodes.push({
            id: r.word,
            depth: depth + 1,
            isRoot: false,
            expanded: false,
            score: r.score,
            x: (sourceNode?.x || 400) + (Math.random() - 0.5) * 80,
            y: (sourceNode?.y || 300) + (Math.random() - 0.5) * 80,
          });
        }

        const linkExists = newLinks.find(
          (l) =>
            ((l.source.id || l.source) === key && (l.target.id || l.target) === r.word) ||
            ((l.source.id || l.source) === r.word && (l.target.id || l.target) === key)
        );
        if (!linkExists) {
          newLinks.push({
            source: key,
            target: r.word,
            weight: r.score,
          });
        }
      });

      nodesRef.current = newNodes;
      linksRef.current = newLinks;
      setNodes([...newNodes]);
      setLinks([...newLinks]);
      setStats({ nodes: newNodes.length, edges: newLinks.length });
    } catch (err) {
      setError(`Failed to fetch: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  // Handle pending actions from other tab
  useEffect(() => {
    if (pendingAction?.type === "explore") {
      const word = pendingAction.word;
      clearPendingAction();
      const maxDepth = nodesRef.current.length === 0
        ? 0
        : Math.max(...nodesRef.current.map((n) => n.depth)) + 1;
      expandWord(word, maxDepth);
    }
  }, [pendingAction, clearPendingAction, expandWord]);

  const handleSearch = (word) => {
    const maxDepth = nodesRef.current.length === 0
      ? 0
      : Math.max(...nodesRef.current.map((n) => n.depth)) + 1;
    expandWord(word, maxDepth);
  };

  const handleNodeClick = (node) => {
    if (node.expanded) {
      collapseWord(node.id);
    } else {
      expandWord(node.id, node.depth + 1);
    }
  };

  const handleClear = () => {
    nodesRef.current = [];
    linksRef.current = [];
    setNodes([]);
    setLinks([]);
    setStats({ nodes: 0, edges: 0 });
    setHoveredNode(null);
    setError(null);
  };

  const handleFitAll = () => {
    // ForceGraph handles fit internally on data change
  };

  const handleSave = useCallback(() => {
    if (nodesRef.current.length === 0) return null;
    // Serialize nodes/links with plain IDs (not D3 object references)
    const serializedNodes = nodesRef.current.map((n) => ({
      id: n.id,
      depth: n.depth,
      isRoot: n.isRoot,
      expanded: n.expanded,
      score: n.score,
    }));
    const serializedLinks = linksRef.current.map((l) => ({
      source: l.source.id || l.source,
      target: l.target.id || l.target,
      weight: l.weight,
    }));
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      nodes: serializedNodes,
      links: serializedLinks,
    };
  }, []);

  const handleLoad = useCallback((data) => {
    if (!data.nodes || !data.links) return;
    // Restore nodes with initial positions
    const loadedNodes = data.nodes.map((n, i) => ({
      ...n,
      x: 400 + (Math.cos((i / data.nodes.length) * Math.PI * 2)) * 150,
      y: 300 + (Math.sin((i / data.nodes.length) * Math.PI * 2)) * 150,
    }));
    const loadedLinks = data.links.map((l) => ({
      source: l.source,
      target: l.target,
      weight: l.weight,
    }));
    nodesRef.current = loadedNodes;
    linksRef.current = loadedLinks;
    setNodes([...loadedNodes]);
    setLinks([...loadedLinks]);
    setStats({ nodes: loadedNodes.length, edges: loadedLinks.length });
    setError(null);
    setHoveredNode(null);
  }, []);

  return (
    <div className="constellation-tab">
      <ConstellationControls
        onSearch={handleSearch}
        loading={loading}
        stats={stats}
        onClear={handleClear}
        onFitAll={handleFitAll}
        onSave={handleSave}
        onLoad={handleLoad}
      />
      {error && <div className="constellation-error">{error}</div>}
      {nodes.length === 0 && !loading && (
        <div className="constellation-welcome">
          <div className="welcome-orb">
            <div className="welcome-orb-inner" />
          </div>
          <p className="welcome-text">
            Enter a word above to begin mapping the
            <br />
            <span className="welcome-highlight">constellation of meaning</span>
            <br />
            <span className="welcome-hint">
              click any word to expand · drag to rearrange · scroll to zoom
            </span>
          </p>
        </div>
      )}
      <ForceGraph
        nodes={nodes}
        links={links}
        onNodeClick={handleNodeClick}
        onNodeHover={setHoveredNode}
      />
      <NodeTooltip node={hoveredNode} />
    </div>
  );
}

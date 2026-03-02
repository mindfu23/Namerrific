import { useRef, useEffect, useCallback } from "react";
import * as d3 from "d3";

const DEPTH_COLORS = [
  "#f0c27f", // gold - root
  "#7ec8e3", // sky blue
  "#c3aed6", // lavender
  "#87d68d", // sage
  "#f2a6a6", // coral
  "#a6d1f2", // ice
  "#f2d6a6", // peach
  "#a6f2d1", // mint
];

const getNodeColor = (depth) => DEPTH_COLORS[depth % DEPTH_COLORS.length];

export default function ForceGraph({ nodes, links, onNodeClick, onNodeHover, selectedWord }) {
  const svgRef = useRef(null);
  const simulationRef = useRef(null);
  const gRef = useRef(null);
  const zoomRef = useRef(null);

  // Initialize SVG, zoom, and simulation
  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const defs = svg.append("defs");
    const filter = defs.append("filter").attr("id", "glow");
    filter.append("feGaussianBlur").attr("stdDeviation", "3").attr("result", "coloredBlur");
    const merge = filter.append("feMerge");
    merge.append("feMergeNode").attr("in", "coloredBlur");
    merge.append("feMergeNode").attr("in", "SourceGraphic");

    const lineFilter = defs.append("filter").attr("id", "lineGlow");
    lineFilter.append("feGaussianBlur").attr("stdDeviation", "1.5").attr("result", "coloredBlur");
    const lineMerge = lineFilter.append("feMerge");
    lineMerge.append("feMergeNode").attr("in", "coloredBlur");
    lineMerge.append("feMergeNode").attr("in", "SourceGraphic");

    const g = svg.append("g").attr("class", "graph-container");
    gRef.current = g;

    g.append("g").attr("class", "links");
    g.append("g").attr("class", "nodes");

    const zoom = d3.zoom()
      .scaleExtent([0.05, 4])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });

    svg.call(zoom);
    zoomRef.current = zoom;

    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    simulationRef.current = d3.forceSimulation()
      .force("link", d3.forceLink().id((d) => d.id).distance((d) => 120 / (d.weight || 0.5)).strength((d) => d.weight * 0.4))
      .force("charge", d3.forceManyBody().strength(-250).distanceMax(400))
      .force("center", d3.forceCenter(width / 2, height / 2).strength(0.03))
      .force("collision", d3.forceCollide().radius(40))
      .force("x", d3.forceX(width / 2).strength(0.02))
      .force("y", d3.forceY(height / 2).strength(0.02))
      .alphaDecay(0.02)
      .velocityDecay(0.3);

    return () => {
      if (simulationRef.current) simulationRef.current.stop();
    };
  }, []);

  // Update graph when nodes/links change
  useEffect(() => {
    if (!gRef.current || !simulationRef.current) return;
    if (nodes.length === 0) return;

    const g = gRef.current;
    const linkGroup = g.select(".links");
    const nodeGroup = g.select(".nodes");

    // Links
    const link = linkGroup.selectAll(".link-line")
      .data(links, (d) => `${d.source.id || d.source}-${d.target.id || d.target}`);

    link.exit().transition().duration(300).attr("opacity", 0).remove();

    const linkEnter = link.enter().append("line")
      .attr("class", "link-line")
      .attr("stroke", (d) => {
        const sourceNode = nodes.find((n) => n.id === (d.source.id || d.source));
        return sourceNode ? getNodeColor(sourceNode.depth) : "#334155";
      })
      .attr("stroke-opacity", (d) => 0.15 + d.weight * 0.25)
      .attr("stroke-width", (d) => 0.5 + d.weight * 2)
      .attr("filter", "url(#lineGlow)")
      .attr("opacity", 0);

    linkEnter.transition().duration(500).attr("opacity", 1);

    // Nodes
    const node = nodeGroup.selectAll(".node-group")
      .data(nodes, (d) => d.id);

    node.exit().transition().duration(300).attr("opacity", 0).remove();

    const nodeEnter = node.enter().append("g")
      .attr("class", "node-group")
      .attr("cursor", "pointer")
      .attr("opacity", 0)
      .call(d3.drag()
        .on("start", (event, d) => {
          if (!event.active) simulationRef.current.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on("drag", (event, d) => {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on("end", (event, d) => {
          if (!event.active) simulationRef.current.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        })
      );

    // Outer glow
    nodeEnter.append("circle")
      .attr("class", "node-glow")
      .attr("r", (d) => (d.isRoot ? 22 : 14) + 6)
      .attr("fill", (d) => getNodeColor(d.depth))
      .attr("opacity", 0.08);

    // Main circle
    nodeEnter.append("circle")
      .attr("class", "node-circle")
      .attr("r", (d) => d.isRoot ? 22 : 10 + d.score * 8)
      .attr("fill", (d) => {
        const color = getNodeColor(d.depth);
        return d.expanded ? color : `${color}cc`;
      })
      .attr("stroke", (d) => getNodeColor(d.depth))
      .attr("stroke-width", (d) => d.isRoot ? 2.5 : 1.5)
      .attr("stroke-opacity", 0.6)
      .attr("filter", "url(#glow)");

    // Inner highlight
    nodeEnter.append("circle")
      .attr("class", "node-inner")
      .attr("r", (d) => (d.isRoot ? 22 : 10 + d.score * 8) * 0.35)
      .attr("fill", "white")
      .attr("opacity", 0.25);

    // Label
    nodeEnter.append("text")
      .attr("class", "node-label")
      .attr("text-anchor", "middle")
      .attr("dy", (d) => (d.isRoot ? 22 : 10 + d.score * 8) + 16)
      .attr("fill", (d) => getNodeColor(d.depth))
      .attr("font-size", (d) => d.isRoot ? "14px" : "11px")
      .attr("font-weight", (d) => d.isRoot ? "700" : "500")
      .attr("font-family", "'JetBrains Mono', 'Fira Code', monospace")
      .attr("paint-order", "stroke")
      .attr("stroke", "#0a0e17")
      .attr("stroke-width", "3px")
      .text((d) => d.id);

    // Expand/collapse indicator
    nodeEnter.append("text")
      .attr("class", "expand-indicator")
      .attr("text-anchor", "middle")
      .attr("dy", "4px")
      .attr("fill", "#0a0e17")
      .attr("font-size", "12px")
      .attr("font-weight", "700")
      .attr("font-family", "sans-serif")
      .attr("pointer-events", "none")
      .text((d) => d.expanded ? "\u2212" : "+");

    nodeEnter.transition().duration(600).attr("opacity", 1);

    // Hover
    nodeEnter
      .on("mouseenter", function (event, d) {
        if (onNodeHover) onNodeHover(d);
        d3.select(this).select(".node-circle")
          .transition().duration(200)
          .attr("r", (d) => (d.isRoot ? 22 : 10 + d.score * 8) + 4);
        d3.select(this).select(".node-glow")
          .transition().duration(200)
          .attr("r", (d) => (d.isRoot ? 22 : 14) + 14)
          .attr("opacity", 0.15);
      })
      .on("mouseleave", function (event, d) {
        if (onNodeHover) onNodeHover(null);
        d3.select(this).select(".node-circle")
          .transition().duration(200)
          .attr("r", (d) => d.isRoot ? 22 : 10 + d.score * 8);
        d3.select(this).select(".node-glow")
          .transition().duration(200)
          .attr("r", (d) => (d.isRoot ? 22 : 14) + 6)
          .attr("opacity", 0.08);
      })
      .on("click", (event, d) => {
        event.stopPropagation();
        if (onNodeClick) onNodeClick(d);
      });

    // Update simulation
    const allNodes = nodeGroup.selectAll(".node-group");
    const allLinks = linkGroup.selectAll(".link-line");

    simulationRef.current.nodes(nodes);
    simulationRef.current.force("link").links(links);
    simulationRef.current.alpha(0.5).restart();

    simulationRef.current.on("tick", () => {
      allLinks
        .attr("x1", (d) => d.source.x)
        .attr("y1", (d) => d.source.y)
        .attr("x2", (d) => d.target.x)
        .attr("y2", (d) => d.target.y);

      allNodes.attr("transform", (d) => `translate(${d.x},${d.y})`);
    });

    // Zoom to fit after brief settle
    setTimeout(() => {
      const svg = d3.select(svgRef.current);
      const zoom = zoomRef.current;
      if (!zoom || nodes.length === 0) return;

      const width = svgRef.current.clientWidth;
      const height = svgRef.current.clientHeight;
      const padding = 80;

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      nodes.forEach((n) => {
        if (n.x != null && n.y != null) {
          minX = Math.min(minX, n.x);
          maxX = Math.max(maxX, n.x);
          minY = Math.min(minY, n.y);
          maxY = Math.max(maxY, n.y);
        }
      });

      if (!isFinite(minX)) return;

      const graphWidth = maxX - minX || 1;
      const graphHeight = maxY - minY || 1;
      const scale = Math.min(
        (width - padding * 2) / graphWidth,
        (height - padding * 2) / graphHeight,
        2
      );
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;

      const transform = d3.zoomIdentity
        .translate(width / 2, height / 2)
        .scale(scale)
        .translate(-cx, -cy);

      svg.transition().duration(600).call(zoom.transform, transform);
    }, 800);
  }, [nodes, links, onNodeClick, onNodeHover]);

  return (
    <svg
      ref={svgRef}
      className="force-graph-svg"
    />
  );
}

const CONCEPTNET_BASE = "https://api.conceptnet.io";
const DATAMUSE_BASE = "https://api.datamuse.com";
const MAX_RELATED = 12;
const MIN_SCORE = 0.3;

const cache = new Map();

async function fetchConceptNet(key) {
  const url = `${CONCEPTNET_BASE}/related/c/en/${encodeURIComponent(key)}?filter=/c/en&limit=${MAX_RELATED + 5}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`ConceptNet returned ${res.status}`);

  const data = await res.json();
  return data.related
    .map((r) => ({
      word: r["@id"].split("/").pop().replace(/_/g, " "),
      score: r.weight,
    }))
    .filter((r) => r.word !== key && r.score >= MIN_SCORE && !r.word.includes(" "))
    .slice(0, MAX_RELATED);
}

async function fetchDatamuse(key) {
  // Combine meaning-like and trigger (associated) results for richer relationships
  const [mlRes, trgRes] = await Promise.allSettled([
    fetch(`${DATAMUSE_BASE}/words?ml=${encodeURIComponent(key)}&max=${MAX_RELATED}`),
    fetch(`${DATAMUSE_BASE}/words?rel_trg=${encodeURIComponent(key)}&max=6`),
  ]);

  const results = [];
  const seen = new Set();

  for (const settled of [mlRes, trgRes]) {
    if (settled.status !== "fulfilled" || !settled.value.ok) continue;
    const data = await settled.value.json();
    for (const item of data) {
      const word = item.word.toLowerCase();
      if (word === key || seen.has(word) || word.includes(" ")) continue;
      seen.add(word);
      // Normalize Datamuse scores to 0-1 range similar to ConceptNet
      const score = Math.min(1, Math.max(0.3, item.score / 40000000));
      results.push({ word, score });
    }
  }

  return results.slice(0, MAX_RELATED);
}

export async function getRelatedWords(word) {
  const key = word.toLowerCase().trim();
  if (cache.has(key)) return cache.get(key);

  let related;
  try {
    related = await fetchConceptNet(key);
  } catch {
    // ConceptNet unavailable — fall back to Datamuse
    related = await fetchDatamuse(key);
  }

  cache.set(key, related);
  return related;
}

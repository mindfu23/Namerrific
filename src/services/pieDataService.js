let pieData = null;

async function loadPIEData() {
  if (pieData) return pieData;
  try {
    const res = await fetch("/data/pie-roots.json");
    if (!res.ok) throw new Error(`PIE data: ${res.status}`);
    pieData = await res.json();
    return pieData;
  } catch (err) {
    console.warn("Failed to load PIE dataset:", err.message);
    return { index: {}, roots: {} };
  }
}

export async function lookupPIE(englishWord) {
  const data = await loadPIEData();
  const word = englishWord.toLowerCase().trim();

  // Direct index lookup
  let rootIds = data.index[word] || [];

  // Fuzzy fallback: check if the word appears as a substring in any gloss
  if (rootIds.length === 0) {
    const matches = [];
    for (const [gloss, ids] of Object.entries(data.index)) {
      if (gloss.includes(word) || word.includes(gloss)) {
        matches.push(...ids);
      }
    }
    rootIds = matches;
  }

  return [...new Set(rootIds)]
    .map((id) => data.roots[id])
    .filter(Boolean);
}

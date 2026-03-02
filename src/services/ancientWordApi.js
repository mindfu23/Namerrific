const ENDPOINTS = {
  latin: "https://latinwordnet.exeter.ac.uk",
  greek: "https://greekwordnet.chs.harvard.edu",
  sanskrit: "https://sanskritwordnet.unipv.it",
};

const cache = new Map();

async function fetchWithTimeout(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

function normalizeResults(data) {
  if (!data || !Array.isArray(data)) return [];
  return data.map((entry) => ({
    lemma: entry.lemma || entry.written_rep || entry.form || "",
    pos: entry.pos || "",
    morpho: entry.morpho || "",
    definition: entry.definition || entry.gloss || "",
  })).filter((e) => e.lemma);
}

export async function lookupLatin(englishWord) {
  const key = `latin:${englishWord.toLowerCase()}`;
  if (cache.has(key)) return cache.get(key);

  try {
    const res = await fetchWithTimeout(
      `${ENDPOINTS.latin}/api/translate/en/${encodeURIComponent(englishWord)}/`
    );
    if (!res.ok) throw new Error(`${res.status}`);
    const data = await res.json();
    const results = normalizeResults(data);
    cache.set(key, results);
    return results;
  } catch (err) {
    console.warn("Latin WordNet lookup failed:", err.message);
    return [];
  }
}

export async function lookupGreek(englishWord) {
  const key = `greek:${englishWord.toLowerCase()}`;
  if (cache.has(key)) return cache.get(key);

  try {
    const res = await fetchWithTimeout(
      `${ENDPOINTS.greek}/api/translate/en/${encodeURIComponent(englishWord)}/`
    );
    if (!res.ok) throw new Error(`${res.status}`);
    const data = await res.json();
    const results = normalizeResults(data);
    cache.set(key, results);
    return results;
  } catch (err) {
    console.warn("Greek WordNet lookup failed:", err.message);
    return [];
  }
}

export async function lookupSanskrit(englishWord) {
  const key = `sanskrit:${englishWord.toLowerCase()}`;
  if (cache.has(key)) return cache.get(key);

  try {
    const res = await fetchWithTimeout(
      `${ENDPOINTS.sanskrit}/api/translate/en/${encodeURIComponent(englishWord)}/`
    );
    if (!res.ok) throw new Error(`${res.status}`);
    const data = await res.json();
    const results = normalizeResults(data);
    cache.set(key, results);
    return results;
  } catch (err) {
    console.warn("Sanskrit WordNet lookup failed:", err.message);
    return [];
  }
}

export async function lookupAllAncientLanguages(englishWord) {
  const [latin, greek, sanskrit] = await Promise.allSettled([
    lookupLatin(englishWord),
    lookupGreek(englishWord),
    lookupSanskrit(englishWord),
  ]);
  return {
    latin: latin.status === "fulfilled" ? latin.value : [],
    greek: greek.status === "fulfilled" ? greek.value : [],
    sanskrit: sanskrit.status === "fulfilled" ? sanskrit.value : [],
  };
}

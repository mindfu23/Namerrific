import { PREFIXES, SUFFIXES, COMPOUND_TAILS, VOWELS } from "./wordBanks";
import { scoreName } from "./scoring";

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function strategyPrefixWord(word) {
  const results = [];
  for (const pre of PREFIXES) {
    if (pre === word || word.startsWith(pre)) continue;
    results.push({ name: cap(pre) + cap(word), style: "prefix" });
  }
  return results;
}

function strategyWordSuffix(word) {
  const results = [];
  for (const suf of SUFFIXES) {
    if (suf === word || word.endsWith(suf)) continue;
    let base = word;
    if (base.length && VOWELS.has(base[base.length - 1]) && VOWELS.has(suf[0])) {
      base = base.slice(0, -1);
    }
    results.push({ name: cap(base) + suf, style: "suffix" });
  }
  return results;
}

function strategyCompound(word) {
  const results = [];
  for (const tail of COMPOUND_TAILS) {
    if (tail === word) continue;
    results.push({ name: cap(word) + cap(tail), style: "compound" });
  }
  return results;
}

function strategyBlendTwo(wordA, wordB) {
  const results = [];
  const a = wordA.toLowerCase(),
    b = wordB.toLowerCase();

  // Overlap
  for (let i = 1; i < Math.min(a.length, b.length); i++) {
    if (a.endsWith(b.slice(0, i))) {
      const blended = a + b.slice(i);
      if (blended !== a && blended !== b) {
        results.push({ name: cap(blended), style: "blend" });
      }
    }
  }

  // Splice
  for (let sa = 2; sa < a.length; sa++) {
    for (let sb = 1; sb < b.length; sb++) {
      const candidate = a.slice(0, sa) + b.slice(sb);
      if (candidate.length >= 4 && candidate.length <= 12 && candidate !== a && candidate !== b) {
        results.push({ name: cap(candidate), style: "blend" });
      }
    }
  }
  return results;
}

function strategyTruncateSuffix(word) {
  const results = [];
  if (word.length < 3) return results;
  const shortSuffixes = ["ix", "ex", "ox", "ax", "on", "os", "ia", "io", "is", "us", "um", "al", "ar", "er", "or", "yx"];
  for (let trim = 0; trim < Math.min(3, word.length - 2); trim++) {
    const base = trim > 0 ? word.slice(0, word.length - trim) : word;
    for (const suf of shortSuffixes) {
      const candidate = base + suf;
      if (candidate.toLowerCase() !== word && candidate.length >= 4 && candidate.length <= 12) {
        results.push({ name: cap(candidate), style: "truncate" });
      }
    }
  }
  return results;
}

export function generateNames(seedWords, count = 40, style = "all") {
  let all = [];

  for (const raw of seedWords) {
    const w = raw.toLowerCase().trim();
    if (!w) continue;

    if (style === "all" || style === "prefix") all.push(...strategyPrefixWord(w));
    if (style === "all" || style === "suffix") all.push(...strategyWordSuffix(w));
    if (style === "all" || style === "compound") all.push(...strategyCompound(w));
    if (style === "all" || style === "truncate") all.push(...strategyTruncateSuffix(w));
  }

  if ((style === "all" || style === "blend") && seedWords.length >= 2) {
    for (let i = 0; i < seedWords.length; i++) {
      for (let j = i + 1; j < seedWords.length; j++) {
        all.push(...strategyBlendTwo(seedWords[i], seedWords[j]));
        all.push(...strategyBlendTwo(seedWords[j], seedWords[i]));
      }
    }
  }

  // Deduplicate
  const seen = new Set();
  all = all.filter((item) => {
    const key = item.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Score and sort
  all.sort((a, b) => scoreName(b.name) - scoreName(a.name));

  return all.slice(0, count);
}

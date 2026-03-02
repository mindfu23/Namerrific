#!/usr/bin/env node
/**
 * CLI wrapper for Namerrific's name generation logic.
 * Self-contained copy of the same algorithms used in the web app.
 *
 * Usage:
 *   node cli-generate.mjs <seed words> [--count N] [--style STYLE]
 *
 * Examples:
 *   node cli-generate.mjs nova spark
 *   node cli-generate.mjs idea dream thought --count 60 --style blend
 *   node cli-generate.mjs quantum --style prefix --count 20
 *
 * Styles: all, prefix, suffix, compound, blend, truncate
 */

// ── Word Banks (same as src/lib/wordBanks.js) ──────────────────────────

const PREFIXES = [
  "neo","proto","omni","poly","hyper","ultra","macro","micro",
  "mono","multi","para","peri","pseudo","quasi","semi","sub",
  "super","supra","trans","inter","intra","extra","exo","endo",
  "cyber","digi","techno","electro","auto","robo","algo",
  "nano","quantum","neural","synth","crypto","bio","gen",
  "aero","astro","cosmo","helio","terra","aqua",
  "ever","nova","lux","vox","zen","apex","prime","alpha",
  "beta","delta","sigma","omega","core","deep","bright",
  "clear","swift","true","open","free","smart","pure",
  "vivid","bold","edge","flex","next","meta","ether",
];

const SUFFIXES = [
  "tron","lix","nix","ix","ox","ax","ex",
  "ware","soft","tech","net","hub","lab","ops",
  "bot","bit","byte","code","dev","sys","io",
  "ify","ly","er","or","ize","ist","ium",
  "ity","ment","tion","sync","flux","flow","link",
  "grid","mesh","node","path","base","vault","stack",
  "craft","forge","works","mind","lens","scope","spark",
  "on","os","us","ia","ium","eon","ion",
  "ara","ora","ura","ica","elle","ette",
  "wave","pulse","glow","beam","core","zone","verse",
  "sphere","matrix","nexus","helix","prism","nova",
];

const COMPOUND_TAILS = [
  "mind","think","brain","logic","sense","vision","sight",
  "spark","pulse","wave","beam","ray","glow","flare",
  "forge","craft","works","smith","build","make",
  "vault","keep","guard","shield","gate","bridge",
  "stream","flow","tide","drift","surge","rush",
  "link","bond","mesh","weave","fuse","meld","blend",
  "stack","tower","spire","peak","crest","summit",
  "lab","hub","dock","port","base","camp",
  "lens","scope","view","scan","map","chart",
];

const VOWELS = new Set("aeiou");

// ── Scoring (same as src/lib/scoring.js) ────────────────────────────────

function scoreName(name) {
  let s = 0;
  const n = name.toLowerCase();
  const len = n.length;

  if (len >= 5 && len <= 9) s += 3;
  else if (len >= 4 && len <= 11) s += 1.5;
  else if (len > 14) s -= 2;

  const vc = [...n].filter((c) => VOWELS.has(c)).length;
  const ratio = vc / Math.max(len, 1);
  if (ratio >= 0.3 && ratio <= 0.5) s += 2;
  else if (ratio >= 0.2 && ratio <= 0.6) s += 1;

  let cc = 0, cv = 0;
  for (const c of n) {
    if (VOWELS.has(c)) { cv++; cc = 0; }
    else { cc++; cv = 0; }
    if (cc >= 3 || cv >= 3) s -= 1;
  }

  if ("aeioynx".includes(n[n.length - 1])) s += 0.5;
  s += Math.random() * 0.5;
  return s;
}

// ── Name Generation Strategies (same as src/lib/nameGenerator.js) ───────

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
  const a = wordA.toLowerCase(), b = wordB.toLowerCase();

  for (let i = 1; i < Math.min(a.length, b.length); i++) {
    if (a.endsWith(b.slice(0, i))) {
      const blended = a + b.slice(i);
      if (blended !== a && blended !== b) {
        results.push({ name: cap(blended), style: "blend" });
      }
    }
  }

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
  const shortSuffixes = ["ix","ex","ox","ax","on","os","ia","io","is","us","um","al","ar","er","or","yx"];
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

function generateNames(seedWords, count = 40, style = "all") {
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

  const seen = new Set();
  all = all.filter((item) => {
    const key = item.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  all.sort((a, b) => scoreName(b.name) - scoreName(a.name));
  return all.slice(0, count);
}

// ── CLI ─────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
let count = 40;
let style = "all";
const seeds = [];

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--count" && args[i + 1]) {
    count = parseInt(args[i + 1], 10);
    i++;
  } else if (args[i] === "--style" && args[i + 1]) {
    style = args[i + 1].toLowerCase();
    i++;
  } else if (!args[i].startsWith("--")) {
    seeds.push(args[i]);
  }
}

if (seeds.length === 0) {
  console.log("Usage: node cli-generate.mjs <seed words> [--count N] [--style STYLE]");
  console.log("Styles: all, prefix, suffix, compound, blend, truncate");
  process.exit(1);
}

const results = generateNames(seeds, count, style);

console.log(`\nNAMERRIFIC — ${results.length} names from: ${seeds.join(", ")}  [style: ${style}]\n`);
console.log("─".repeat(50));

// Group by style
const byStyle = {};
results.forEach((r) => {
  if (!byStyle[r.style]) byStyle[r.style] = [];
  byStyle[r.style].push(r.name);
});

for (const [s, names] of Object.entries(byStyle)) {
  console.log(`\n${s.toUpperCase()} (${names.length})`);
  const cols = 3;
  for (let i = 0; i < names.length; i += cols) {
    const row = names.slice(i, i + cols).map((n) => n.padEnd(20)).join("");
    console.log(`  ${row}`);
  }
}

console.log(`\n${"─".repeat(50)}`);
console.log(`\nALL (ranked by score):`);
results.forEach((r, i) => {
  console.log(`  ${String(i + 1).padStart(3)}.  ${r.name.padEnd(20)} [${r.style}]`);
});

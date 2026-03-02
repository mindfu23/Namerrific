import { VOWELS } from "./wordBanks";

export function scoreName(name) {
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

  let cc = 0,
    cv = 0;
  for (const c of n) {
    if (VOWELS.has(c)) {
      cv++;
      cc = 0;
    } else {
      cc++;
      cv = 0;
    }
    if (cc >= 3 || cv >= 3) s -= 1;
  }

  if ("aeioynx".includes(n[n.length - 1])) s += 0.5;
  s += Math.random() * 0.5;
  return s;
}

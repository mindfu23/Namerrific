#!/usr/bin/env python3
"""
Namify - Tech Name Generator

Generates brandable tech/app names by combining base words with
tech-sounding prefixes, suffixes, and blending strategies.

Usage:
    python namify.py                          # interactive mode
    python namify.py info data synth          # supply seed words as args
    python namify.py --count 50 info data     # control how many names
    python namify.py --style all info data    # filter by naming style
"""

import argparse
import itertools
import random
import sys

# ---------------------------------------------------------------------------
# Word banks
# ---------------------------------------------------------------------------

PREFIXES = [
    # Greek / Latin roots
    "neo", "proto", "omni", "poly", "hyper", "ultra", "macro", "micro",
    "mono", "multi", "para", "peri", "pseudo", "quasi", "semi", "sub",
    "super", "supra", "trans", "inter", "intra", "extra", "exo", "endo",
    # Tech-flavoured
    "cyber", "digi", "techno", "electro", "auto", "robo", "algo",
    "nano", "quantum", "neural", "synth", "crypto", "bio", "gen",
    "aero", "astro", "cosmo", "helio", "terra", "aqua",
    # Evocative / brandable
    "ever", "nova", "lux", "vox", "zen", "apex", "prime", "alpha",
    "beta", "delta", "sigma", "omega", "core", "deep", "bright",
    "clear", "swift", "true", "open", "free", "smart", "pure",
    "vivid", "bold", "edge", "flex", "next", "meta", "ether",
]

SUFFIXES = [
    # Classic tech
    "tron", "lix", "nix", "ix", "ox", "ax", "ex",
    "ware", "soft", "tech", "net", "hub", "lab", "ops",
    "bot", "bit", "byte", "code", "dev", "sys", "io",
    # Startup / SaaS
    "ify", "ly", "er", "or", "ize", "ist", "ium",
    "ity", "ment", "tion", "sync", "flux", "flow", "link",
    "grid", "mesh", "node", "path", "base", "vault", "stack",
    "craft", "forge", "works", "mind", "lens", "scope", "spark",
    # Sci-fi / futuristic
    "on", "os", "us", "ia", "ium", "eon", "ion",
    "ara", "ora", "ura", "ica", "ica", "elle", "ette",
    "wave", "pulse", "glow", "beam", "core", "zone", "verse",
    "sphere", "matrix", "nexus", "helix", "prism", "nova",
]

# Words that work well as the second half of a compound name
COMPOUND_TAILS = [
    "mind", "think", "brain", "logic", "sense", "vision", "sight",
    "spark", "pulse", "wave", "beam", "ray", "glow", "flare",
    "forge", "craft", "works", "smith", "build", "make",
    "vault", "keep", "guard", "shield", "gate", "bridge",
    "stream", "flow", "tide", "drift", "surge", "rush",
    "link", "bond", "mesh", "weave", "fuse", "meld", "blend",
    "stack", "tower", "spire", "peak", "crest", "summit",
    "lab", "hub", "dock", "port", "base", "camp",
    "lens", "scope", "view", "scan", "map", "chart",
]

# Vowels / consonants for blending
VOWELS = set("aeiou")


# ---------------------------------------------------------------------------
# Name generation strategies
# ---------------------------------------------------------------------------

def strategy_prefix_word(word: str) -> list[str]:
    """Attach a tech prefix to the word: NeoData, CyberSync."""
    results = []
    for pre in PREFIXES:
        # skip if prefix is same as or contains the word
        if pre == word or word.startswith(pre):
            continue
        name = pre.capitalize() + word.capitalize()
        results.append(name)
    return results


def strategy_word_suffix(word: str) -> list[str]:
    """Attach a tech suffix to the word: Datalix, Synthware."""
    results = []
    for suf in SUFFIXES:
        if suf == word or word.endswith(suf):
            continue
        # If word ends with vowel and suffix starts with vowel, drop trailing vowel
        base = word
        if base and base[-1] in VOWELS and suf[0] in VOWELS:
            base = base[:-1]
        name = base.capitalize() + suf
        results.append(name)
    return results


def strategy_compound(word: str) -> list[str]:
    """Combine word with a compound tail: DataForge, SynthMind."""
    results = []
    for tail in COMPOUND_TAILS:
        if tail == word:
            continue
        name = word.capitalize() + tail.capitalize()
        results.append(name)
    return results


def strategy_blend_two(word_a: str, word_b: str) -> list[str]:
    """Blend two words by overlapping or splicing: info+electron -> Infotron."""
    results = []
    a, b = word_a.lower(), word_b.lower()

    # Overlap: find where the end of A matches the start of B
    for i in range(1, min(len(a), len(b))):
        if a.endswith(b[:i]):
            blended = a + b[i:]
            if blended != a and blended != b:
                results.append(blended.capitalize())

    # Splice: first half of A + second half of B
    for split_a in range(2, len(a)):
        for split_b in range(1, len(b)):
            candidate = a[:split_a] + b[split_b:]
            if 4 <= len(candidate) <= 12 and candidate != a and candidate != b:
                results.append(candidate.capitalize())

    return results


def strategy_truncate_suffix(word: str) -> list[str]:
    """Truncate the word and add a suffix: Info -> Inflix, Synth -> Synthex."""
    results = []
    if len(word) < 3:
        return results
    # Try truncating last 1–2 chars then adding short suffixes
    short_suffixes = ["ix", "ex", "ox", "ax", "on", "os", "ia", "io",
                      "is", "us", "um", "al", "ar", "er", "or", "yx"]
    for trim in range(0, min(3, len(word) - 2)):
        base = word[:len(word) - trim] if trim > 0 else word
        for suf in short_suffixes:
            candidate = base + suf
            if candidate.lower() != word and 4 <= len(candidate) <= 12:
                results.append(candidate.capitalize())
    return results


# ---------------------------------------------------------------------------
# Scoring / filtering
# ---------------------------------------------------------------------------

def score_name(name: str) -> float:
    """Heuristic score: prefer names that are short, pronounceable, and balanced."""
    s = 0.0
    n = name.lower()

    # Length preference: sweet spot is 5-9 chars
    length = len(n)
    if 5 <= length <= 9:
        s += 3.0
    elif 4 <= length <= 11:
        s += 1.5
    elif length > 14:
        s -= 2.0

    # Vowel/consonant ratio (aim for ~40% vowels)
    vowel_count = sum(1 for c in n if c in VOWELS)
    ratio = vowel_count / max(length, 1)
    if 0.3 <= ratio <= 0.5:
        s += 2.0
    elif 0.2 <= ratio <= 0.6:
        s += 1.0

    # Penalise triple+ consecutive consonants or vowels
    consec_c = consec_v = 0
    for c in n:
        if c in VOWELS:
            consec_v += 1
            consec_c = 0
        else:
            consec_c += 1
            consec_v = 0
        if consec_c >= 3 or consec_v >= 3:
            s -= 1.0

    # Bonus for ending on a vowel or common ending consonant
    if n[-1] in "aeioynx":
        s += 0.5

    # Small random jitter so results vary between runs
    s += random.uniform(0, 0.5)

    return s


def deduplicate(names: list[str]) -> list[str]:
    """Case-insensitive dedup preserving order."""
    seen = set()
    out = []
    for name in names:
        key = name.lower()
        if key not in seen:
            seen.add(key)
            out.append(name)
    return out


# ---------------------------------------------------------------------------
# Main generator
# ---------------------------------------------------------------------------

STYLE_MAP = {
    "prefix":   "prefix_word",
    "suffix":   "word_suffix",
    "compound": "compound",
    "blend":    "blend",
    "truncate": "truncate",
    "all":      "all",
}


def generate_names(
    seed_words: list[str],
    count: int = 30,
    style: str = "all",
) -> list[str]:
    """Generate tech names from a list of seed words."""
    all_names: list[str] = []

    for word in seed_words:
        w = word.lower().strip()
        if not w:
            continue

        if style in ("all", "prefix_word", "prefix"):
            all_names.extend(strategy_prefix_word(w))

        if style in ("all", "word_suffix", "suffix"):
            all_names.extend(strategy_word_suffix(w))

        if style in ("all", "compound"):
            all_names.extend(strategy_compound(w))

        if style in ("all", "truncate"):
            all_names.extend(strategy_truncate_suffix(w))

    # Blend pairs of seed words
    if style in ("all", "blend") and len(seed_words) >= 2:
        for a, b in itertools.combinations(seed_words, 2):
            all_names.extend(strategy_blend_two(a, b))
            all_names.extend(strategy_blend_two(b, a))

    # Deduplicate
    all_names = deduplicate(all_names)

    # Score and sort
    scored = [(name, score_name(name)) for name in all_names]
    scored.sort(key=lambda x: x[1], reverse=True)

    return [name for name, _ in scored[:count]]


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def print_names(names: list[str]) -> None:
    """Pretty-print names in columns."""
    if not names:
        print("  (no names generated — try different seed words)")
        return

    col_width = max(len(n) for n in names) + 4
    cols = max(1, 80 // col_width)

    for i, name in enumerate(names):
        end = "\n" if (i + 1) % cols == 0 else ""
        print(f"  {name:<{col_width}}", end=end)

    if len(names) % cols != 0:
        print()


def interactive_mode() -> None:
    """Run in interactive loop."""
    print("\n  Namify — Tech Name Generator")
    print("  " + "=" * 34)
    print("  Type seed words separated by spaces (or 'quit' to exit).\n")

    while True:
        try:
            raw = input("  Seeds> ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\n")
            break

        if not raw or raw.lower() in ("quit", "exit", "q"):
            break

        words = raw.split()
        names = generate_names(words, count=40)
        print()
        print_names(names)
        print()


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Namify — generate brandable tech names from seed words.",
    )
    parser.add_argument(
        "words",
        nargs="*",
        help="Seed words (e.g. info data synth). Omit for interactive mode.",
    )
    parser.add_argument(
        "--count", "-n",
        type=int,
        default=40,
        help="Number of names to generate (default: 40).",
    )
    parser.add_argument(
        "--style", "-s",
        choices=["all", "prefix", "suffix", "compound", "blend", "truncate"],
        default="all",
        help="Naming style to use (default: all).",
    )

    args = parser.parse_args()

    if not args.words:
        interactive_mode()
    else:
        names = generate_names(args.words, count=args.count, style=args.style)
        print()
        print_names(names)
        print()


if __name__ == "__main__":
    main()

/* Shared by the browser worker and Node's tests. No dependencies. */
(function (root) {
  'use strict';

  const { tiers } = typeof module !== 'undefined' && module.exports ? require('./tiers.js') : root.KrillionTiers;
  const TIERS = Object.freeze(Object.fromEntries(tiers.map(tier => [tier.key, tier.sourceScore])));
  // Validate the source dataset against its original scores, then award the
  // quiz's points by tier. The supplied answer files stay unchanged.
  const QUIZ_POINTS = Object.freeze(Object.fromEntries(tiers.map(tier => [tier.key, tier.points])));

  function normalize(value) {
    return String(value).normalize('NFKD').replace(/\p{M}/gu, '')
      .toLowerCase().replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe')
      .replace(/&/g, 'and').replace(/[^\p{L}\p{N}+#]/gu, '');
  }

  function parseAnswers(text) {
    return text.split(/\r?\n/).filter(line => line.trim()).map((line, index) => {
      const match = /^([\s\S]*) — (One in a Krillion|Deep Cut|Rare|Schooler|Too Clever|Plankton) \((\d+)\)$/.exec(line);
      if (!match || !match[1].trim() || TIERS[match[2]] !== Number(match[3])) {
        throw new Error(`Unrecognized answer format on line ${index + 1}.`);
      }
      return { answer: match[1], tier: match[2], score: QUIZ_POINTS[match[2]] };
    });
  }

  // Banded Damerau–Levenshtein: insertion, deletion, substitution, adjacent swap.
  // Cells outside the edit budget cannot contribute to an accepted spelling.
  function distance(left, right, limit) {
    if (Math.abs(left.length - right.length) > limit) return limit + 1;
    let previousPrevious;
    let previous = Array.from({ length: right.length + 1 }, (_, i) => i <= limit ? i : limit + 1);
    for (let i = 1; i <= left.length; i++) {
      const current = new Array(right.length + 1).fill(limit + 1);
      current[0] = i <= limit ? i : limit + 1;
      let minimum = current[0];
      for (let j = Math.max(1, i - limit); j <= Math.min(right.length, i + limit); j++) {
        current[j] = Math.min(previous[j] + 1, current[j - 1] + 1,
          previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) {
          current[j] = Math.min(current[j], previousPrevious[j - 2] + 1);
        }
        minimum = Math.min(minimum, current[j]);
      }
      if (minimum > limit) return limit + 1;
      previousPrevious = previous;
      previous = current;
    }
    return previous[right.length];
  }

  function createMatcher(answers) {
    const exact = new Map();
    const lengths = new Map();
    answers.forEach(entry => {
      const key = normalize(entry.answer);
      if (!key) return;
      if (!exact.has(key)) {
        exact.set(key, []);
        if (!lengths.has(key.length)) lengths.set(key.length, []);
        lengths.get(key.length).push(key);
      }
      exact.get(key).push(entry);
    });

    function result(matches, corrected) {
      return matches.length === 1
        ? { status: 'match', entry: matches[0], corrected }
        : { status: 'ambiguous', candidates: matches.slice(0, 6), more: matches.length > 6 };
    }

    return {
      check(guess) {
        const key = normalize(guess);
        if (!key) return { status: 'empty' };
        if (exact.has(key)) return result(exact.get(key), false);
        // Short words, numbers, and symbols are easy to turn into a different answer.
        // Preserve them; never correct dates or e.g. C++ into C#.
        const limit = key.length < 5 ? 0 : key.length < 10 ? 1 : 2;
        if (!limit || key.length > 200) return { status: 'miss' };
        const numbers = key.match(/\d+/g)?.join('|') || '';
        const symbols = key.match(/[+#]/g)?.join('') || '';
        let best = limit + 1;
        let candidates = [];
        for (let length = key.length - limit; length <= key.length + limit; length++) {
          for (const candidate of lengths.get(length) || []) {
            if ((candidate.match(/\d+/g)?.join('|') || '') !== numbers ||
                (candidate.match(/[+#]/g)?.join('') || '') !== symbols) continue;
            const edits = distance(key, candidate, Math.min(limit, best));
            if (edits > limit || edits > best) continue;
            if (edits < best) { best = edits; candidates = []; }
            candidates.push(...exact.get(candidate));
          }
        }
        return candidates.length ? result(candidates, true) : { status: 'miss' };
      }
    };
  }

  const api = { normalize, parseAnswers, createMatcher, distance };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KrillionAnswers = api;
})(globalThis);

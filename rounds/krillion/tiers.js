/* Shared display names and points; source keys stay compatible with the dataset. */
(function (root) {
  'use strict';
  const tiers = Object.freeze([
    { key: 'Plankton', name: 'Surface', points: 0, sourceScore: 10 },
    { key: 'Too Clever', name: 'Shallows', points: 0.5, sourceScore: 15 },
    { key: 'Schooler', name: 'Open water', points: 1, sourceScore: 30 },
    { key: 'Rare', name: 'Deep sea', points: 1.5, sourceScore: 60 },
    { key: 'Deep Cut', name: 'Ocean floor', points: 2, sourceScore: 85 },
    { key: 'One in a Krillion', name: 'The abyss', points: 5, sourceScore: 100 }
  ].map(tier => Object.freeze(tier)));
  const byKey = new Map(tiers.map(tier => [tier.key, tier]));
  const api = Object.freeze({ tiers, label: key => byKey.get(key)?.name || key });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KrillionTiers = api;
})(globalThis);

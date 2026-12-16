'use strict';
importScripts('tiers.js?v=dive-5', 'matcher.js?v=dive-5');

let currentId;
let controller;
let matcher;
let abyssAnswers = [];

self.onmessage = async ({ data }) => {
  if (data.type === 'load') {
    currentId = data.id;
    matcher = null;
    abyssAnswers = [];
    controller?.abort();
    controller = new AbortController();
    try {
      const response = await fetch(data.path, { signal: controller.signal });
      if (!response.ok) throw new Error(`Answer file could not be loaded (${response.status}).`);
      const body = await response.text();
      if (currentId !== data.id) return;
      const answers = KrillionAnswers.parseAnswers(body);
      if (!answers.length || answers.length !== data.count) throw new Error('The answer file is incomplete. Rebuild the question catalog.');
      matcher = KrillionAnswers.createMatcher(answers);
      const abyssTier = KrillionTiers.tiers.at(-1).key;
      abyssAnswers = answers.filter(entry => entry.tier === abyssTier).map(entry => entry.answer);
      self.postMessage({ type: 'ready', id: data.id, count: answers.length });
    } catch (error) {
      if (currentId === data.id && error.name !== 'AbortError') {
        self.postMessage({ type: 'error', id: data.id, message: error.message });
      }
    }
  } else if (data.type === 'check' && data.id === currentId && matcher) {
    self.postMessage({ type: 'result', id: data.id, guess: data.guess, result: matcher.check(data.guess) });
  } else if (data.type === 'reveal-abyss' && data.id === currentId && matcher) {
    self.postMessage({ type: 'abyss', id: data.id, answers: abyssAnswers });
  }
};

// Presentation structure shared by the deck, host picker and question editor.
(() => {
  'use strict';
  function sections(quiz) {
    const groups = [];
    quiz.questions.forEach((question, questionIndex) => {
      let group = groups.at(-1);
      if (!group || group.name !== question.round) {
        group = { name: question.round, round: quiz.rounds?.find(round => round.name === question.round), questions: [] };
        groups.push(group);
      }
      group.questions.push({ question, questionIndex, ordinal: group.questions.length + 1 });
    });
    return groups;
  }
  function buildDeck(quiz) {
    const deck = [{ kind: 'sound-check' }, { kind: 'cover' }, { kind: 'teams' }];
    const groups = sections(quiz);
    const addGroup = group => {
      if (group.round && group.round.intro !== false) deck.push({ kind: 'intro', round: group.round, questionIndex: group.questions[0].questionIndex });
      group.questions.forEach(({ questionIndex, ordinal }) => deck.push({ kind: 'question', round: group.round, questionIndex, ordinal }));
    };
    const regular = groups.filter(group => group.round?.slot !== 'tiebreaker');
    regular.forEach((group, index) => {
      if (group.round?.blockNumber === 5 && regular[index - 1]?.round?.blockNumber === 4) deck.push({ kind: 'break' });
      addGroup(group);
    });
    deck.push({ kind: 'end' });
    groups.filter(group => group.round?.slot === 'tiebreaker').forEach(addGroup);
    return deck;
  }
  function nextIndex(deck, index) {
    if (index + 1 < deck.length) return index + 1;
    return deck[index]?.kind === 'end' ? 0 : Math.max(0, deck.findIndex(slide => slide.kind === 'end'));
  }
  function pickerBlocks(quiz, deck) {
    const blocks = [];
    let previousName;
    deck.forEach((slide, index) => {
      if (slide.kind === 'break') {
        blocks.push({ key: 'midpoint-break', groups: [{ name: 'Halfway break', slides: [{ ...slide, index }] }] });
        previousName = undefined;
        return;
      }
      if (!['intro', 'question'].includes(slide.kind)) return;
      const name = slide.round?.name || quiz.questions[slide.questionIndex].round;
      const number = slide.round?.blockNumber;
      const key = number ? `block-${number}` : `custom-${name}`;
      let block = blocks.at(-1);
      if (!block || block.key !== key) {
        block = { key, number, groups: [] };
        blocks.push(block);
        previousName = undefined;
      }
      let group = block.groups.at(-1);
      if (previousName !== name) {
        group = { name, round: slide.round, slides: [] };
        block.groups.push(group);
      }
      group.slides.push({ ...slide, index });
      previousName = name;
    });
    return blocks;
  }
  function questionLabel(question, ordinal) {
    question = window.OriginleSelection?.resolve(question) || question;
    if (question.originleRole === 'reveal') return `Reveal · ${question.originleName}`;
    return question.originleGuest
      ? `Clue ${question.originleStep || ordinal} · ${question.originleTitle || 'Video clue'}`
      : question.text;
  }
  window.QuizStructure = { sections, buildDeck, nextIndex, pickerBlocks, questionLabel };
})();

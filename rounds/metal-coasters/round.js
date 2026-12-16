// Question order below is the order used in the presentation.
window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
window.QUIZ_ROUNDS["metal-coasters"] = {
  "id": "metal-coasters",
  "name": "Metal band vs roller coasters",
  "category": "Roller coaster",
  "title": "Roller coasters",
  "theme": "coasters",
  "image": "media/rounds/iron-gwazi.jpg",
  "presentation": "metal-vs",
  "introImages": [
    {
      "src": "rounds/metal-coasters/assets/intro-hevisaurus.jpg",
      "alt": "Hevisaurus playing metal in a rehearsal room, dressed as five dinosaurs with guitars, drums and a keyboard",
      "credit": "Hevisaurus promotional photograph, via amass",
      "source": "https://amass.jp/image/127008/104082"
    },
    {
      "src": "rounds/metal-coasters/assets/intro-wacky-worm.jpg",
      "alt": "A Wacky Worm roller coaster with a huge grinning green caterpillar face at the front of the train",
      "credit": "Deggeller Attractions",
      "source": "https://deggeller.com/rides/byid/74"
    }
  ],
  "questionDuration": 60,
  "questions": [
    {
      "id": "coasters-dragon-khan",
      "text": "Dragon Khan",
      "answer": "Roller coaster",
      "answerDetail": "Eight inversions at PortAventura Park in Spain.",
      "answerImage": "rounds/metal-coasters/assets/dragon-khan-overview.jpg",
      "answerAlt": "A train upside down on Dragon Khan’s red track, with its loops rising above the Chinese-themed gardens at PortAventura Park",
      "answerCredit": "Boris23 / Wikimedia Commons · public domain",
      "answerSource": "https://commons.wikimedia.org/wiki/File:Rollercoaster_dragon_khan_universal_port_aventura_spain.jpg"
    },
    {
      "id": "coasters-raging-speedhorn",
      "text": "Raging Speedhorn",
      "answer": "Metal band",
      "answerDetail": "British sludge metal from Corby, Northamptonshire.",
      "answerImage": "media/rounds/raging-speedhorn.jpg",
      "answerAlt": "The six members of Raging Speedhorn",
      "answerCredit": "Raging Speedhorn / promotional photo via The Rockpit",
      "answerSource": "https://www.therockpit.net/2025/raging-speedhorn-announce-november-tour-celebrating-the-25-year-anniversary-of-their-self-titled-debut/"
    },
    {
      "id": "coasters-gloryhammer",
      "text": "Gloryhammer",
      "answer": "Metal band",
      "answerDetail": "Fantasy power metal. The costumes are part of the job.",
      "answerImage": "media/rounds/gloryhammer.jpg",
      "answerAlt": "Gloryhammer posing in fantasy armour and costumes",
      "answerCredit": "Gloryhammer / promotional photo via Concert Team",
      "answerSource": "https://label.napalmrecords.com/gloryhammer"
    },
    {
      "id": "coasters-iron-gwazi",
      "text": "Iron Gwazi",
      "answer": "Roller coaster",
      "answerDetail": "A wood-and-steel hybrid at Busch Gardens Tampa Bay, Florida.",
      "answerImage": "media/rounds/iron-gwazi.jpg",
      "answerAlt": "The Iron Gwazi entrance and purple roller coaster track",
      "answerCredit": "Busch Gardens / SeaWorld Parks via Undercover Tourist",
      "answerSource": "https://buschgardens.com/tampa/roller-coasters/iron-gwazi/"
    },
    {
      "id": "coasters-iron-rattler",
      "text": "Iron Rattler",
      "answer": "Roller coaster",
      "answerDetail": "A hybrid coaster at Six Flags Fiesta Texas in San Antonio.",
      "answerImage": "media/rounds/iron-rattler.jpg",
      "answerAlt": "Riders aboard Iron Rattler at Six Flags Fiesta Texas",
      "answerCredit": "Six Flags Fiesta Texas",
      "answerSource": "https://www.sixflags.com/fiestatexas/attractions/iron-rattler"
    }
  ]
};

// Refresh bundled artwork in older saves while retaining host-edited pictures,
// question text, timers, notes and deleted questions.
window.QuizMetalCoasters = {
  migrateArtwork(saved, bundled) {
    const q = saved.questions.find(q => q.id === 'coasters-dragon-khan');
    const next = bundled.questions.find(q => q.id === 'coasters-dragon-khan');
    if (!q || !next || q.answerImage !== 'media/rounds/dragon-khan.jpg') return false;
    q.answerImage = next.answerImage;
    if (q.answerAlt === 'The red looping track of Dragon Khan at PortAventura Park') q.answerAlt = next.answerAlt;
    if (q.answerCredit === 'PortAventura World') q.answerCredit = next.answerCredit;
    if (q.answerSource === 'https://www.portaventuraworld.com/en/rides/dragon-khan') q.answerSource = next.answerSource;
    return true;
  }
};

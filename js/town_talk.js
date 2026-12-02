/* My Pet Dumpling — what the townsfolk of Dumpling Town say.
   Each named dumpling has its own personality and lines; they also chat about where they're standing,
   swap puns and greetings, and now and then let slip a rare secret. */
(function (DG) {
  const FOLK = {
    sirwonton: { name: 'Sir Wonton', acc: 'viking', lines: [
      'Halt! Who goes there? Oh, it\'s you. Carry on, noble friend!',
      'I once fought a dragon. It was a slightly large pigeon.',
      'My sword is a chopstick, but my heart is a broadsword!',
      'Alas! I have dropped my sesame seed. A tragedy for the ages!',
      'Fear not! I shall defend this square from every crumb!',
      'Hark! A bench! I shall rest upon it... heroically.',
    ] },
    profbao: { name: 'Professor Bao', acc: 'glasses', lines: [
      'Fascinating! The fountain is wet. I\'ve been studying it for years.',
      'According to my research, the sky is up.',
      'I have three degrees. All of them are in napping.',
      'Did you know? Dumplings are one hundred percent dumpling. Probably.',
      'Hmm, yes, quite. I have no idea what you just said.',
      'I wrote a book about birds. It\'s mostly drawings of clouds.',
    ] },
    doughbert: { name: 'Doughbert', acc: 'beret', lines: [
      'Wait... is this the café?',
      'Have we met? I feel like we\'ve met. Have we met?',
      'I came out here for something. Was it you?',
      'Which way is up again?',
      'I\'ve lost my glasses. I can\'t see why I can\'t find them.',
      'Is it Tuesday? It feels a bit Tuesday.',
    ] },
    crumble: { name: 'Crumble', acc: 'cap', lines: [
      'Hmph. Fine. Hello. Don\'t make it a thing.',
      'I\'m not smiling. My face just does that.',
      'Go and get yourself a snack. You look peckish. Not that I care.',
      'Too many tappers in this town.',
      'I fixed the wobbly bench. Don\'t tell anyone it was me.',
      'If you\'re cold, the café\'s warm. Just saying. Whatever.',
    ] },
    butterball: { name: 'Butterball', acc: 'chef', lines: [
      'Do you think the fountain could run on butter?',
      'Butter makes everything better. Even me.',
      'I put butter on my butter this morning.',
      'Shh... I\'m listening to the butter.',
      'If I had a coin for every pat of butter... I\'d buy more butter.',
      'Salted or unsalted? Trick question. Both.',
    ] },
    snoozi: { name: 'Snoozi', acc: 'headphones', sleepy: true, lines: [
      'Mmh... five more minutes...',
      '*yawn* Oh, hello. Is it bedtime yet?',
      'I\'m not asleep. I\'m resting my eyes. Loudly.',
      'I took a nap earlier. It was so good I\'m having another.',
      'Zzz... huh? Who\'s there?',
      'This bench is my best friend.',
    ] },
    dumplington: { name: 'Dumplington', acc: 'crown', lines: [
      'Mind the pleats, darling. They\'re hand-folded.',
      'I\'ll have you know my filling is artisanal.',
      'One simply does not steam in public.',
      'My great-great-grandmother was served at a palace, you know.',
      'Charmed, I\'m sure.',
      'This crown? Oh, it\'s just my everyday crown.',
    ] },
    pickles: { name: 'Pickles', acc: 'shades', lines: [
      'The birds aren\'t real. Think about it.',
      'The clouds have been following me all day.',
      'Keep your voice down. The benches are listening.',
      'Ever notice the lanterns never go out? Exactly.',
      'I\'m wearing shades so they can\'t read my thoughts.',
    ] },
    cheddar: { name: 'Cheddar', acc: 'mustache', lines: [
      'Why don\'t dumplings tell secrets? They might spill the filling!',
      'What do you call a sleepy dumpling? A snooze-dle! ...No?',
      'Knock knock! Who\'s there? Bao. Bao who? Take a bao! Thank you, thank you.',
      'I told a joke about a dumpling once. It was a bit half-baked.',
      'I\'ve got a million of these. They\'re all this bad.',
      'Why did the dumpling cross the road? To get to the other wide!',
    ] },
    pip: { name: 'Pip', acc: 'party', lines: [
      'Oh my gosh, HI! Hi! Hi!',
      'Everything is AMAZING! Have you SEEN the fountain?!',
      'I just saw a bird! A real one! In the sky!',
      'Today is the best day ever! Again!',
      'Let\'s be friends! We\'re friends now! Yay!',
      'I love this town! I love that tree! I love you!',
    ] },
    mayorbao: { name: 'Mayor Bao', acc: 'tinyhat', home: 'hall', lines: [
      'As mayor, I declare this a very good square.',
      'We\'re holding an urgent meeting about the bench situation.',
      'Item one on today\'s agenda: snacks. Item two: also snacks.',
      'The fountain shall remain wet. It is the law.',
      'Vote Mayor Bao! I promise nothing, and I always deliver!',
      'I am not a potato. Whoever started that rumour is in big trouble.',
    ] },
    bob: { name: 'Bob', acc: null, lines: [
      'Hi. I\'m Bob.',
      'Bob.',
      'Just Bob. Nothing else.',
      'Nice day for being Bob.',
      'Yep. Still Bob.',
    ] },
  };

  const GENERAL = [
    'I\'m not lazy. I\'m just conserving filling.',
    'I\'m in pretty good shape. Round is a shape.',
    'I tried jogging yesterday. Never again.',
    'I\'d give you a hug, but I haven\'t got arms.',
    'I\'m not short. I\'m travel-sized.',
    'My doctor says I need to stop rolling downhill.',
    'I have absolutely no idea what I\'m doing, but I\'m enjoying it.',
    'I was going somewhere, but I forgot where.',
    'I\'m on a seafood diet. I see food, and I eat it.',
    'Don\'t tell anyone, but I\'m actually three peas in a dumpling costume.',
    'I\'ve been standing here all day. It\'s a surprisingly demanding job.',
    'Do you ever wonder what\'s inside us? Actually, don\'t answer that.',
    // puns
    'It\'s nice to meat you!',
    'I\'m under a lot of steam lately.',
    'That\'s how I roll!',
    'You\'re looking absolutely dumpling-tastic today!',
    'I\'m feeling a little steamed.',
    'Life is all about finding your inner peas.',
    'I\'m stuffed!',
    'No need to get salty.',
    'I\'ve got big dreams and a small wrapper.',
    'Pleats to meet you!',
    // greetings
    'Oh! A friend-shaped friend!',
    'Seeing you made my day a little warmer.',
    'I hope something lovely happens to you today.',
    'You look like someone who gives excellent hugs.',
    'Can we be best dumplings?',
    'The world needs more dumplings like you.',
    'I saved you a smile!',
    'Have you remembered to drink some water today?',
    'You\'re my favourite dumpling I\'ve met in the last five minutes.',
  ];

  const PLACE_LINES = {
    cafe: ['I ordered a double espresso. I can hear colours now.', 'Does coffee count as broth?', 'I\'m not addicted to coffee. We\'re just very good friends.'],
    bakers: ['Five stars. Excellent pillows. I ate one.', 'I\'m on holiday from doing absolutely nothing.', 'Breakfast is included. I\'ve asked for it four times.'],
    hall: ['I\'m running for mayor. My policies are mostly snacks.', 'I hereby declare today National Nap Day.', 'I\'m a very important dumpling. I have a clipboard.'],
    supplies: ['Measure twice, hammer once, nap immediately.', 'I built a shelf! It\'s only slightly diagonal.', 'I bought a hammer. Now everything looks like a nail.'],
    adoption: ['Family comes in all shapes and fillings.', 'My brother is a dumpling. What a coincidence!', 'When I grow up, I want to be enormous.'],
    square: ['That statue looks nothing like me. I\'m much more handsome.', 'I\'ve been waiting for that statue to move.'],
  };

  const RARE = [
    'Psst... I know we\'re in a video game.',
    'Why does everyone keep tapping me?',
    'Sometimes I feel like I\'m just a PNG.',
    'I\'ve heard rumours of a world beyond the edge of the screen.',
    'The developer forgot to give me a house.',
    'I\'ve been trying to unlock the secret dumpling ending.',
    'Between you and me, I think the mayor is a potato.',
    'I\'m actually the final boss. Don\'t tell anyone.',
    'I used to be an adventurer, but then I got steamed.',
  ];
  const TAPPED_OUT = 'You can stop tapping now. We\'ve established that we\'re friends.';

  /** The next thing a townsfolk dumpling says. n: { folk, place, said[], taps, lastTap } (kept on the NPC). */
  function line(n) {
    const now = performance.now();
    n.taps = now - (n.lastTap || 0) < 6000 ? (n.taps || 0) + 1 : 1; n.lastTap = now;
    if (n.taps >= 6) { n.taps = 0; return TAPPED_OUT; }
    const r = Math.random(), pool = r < 0.04 ? RARE : r < 0.6 ? FOLK[n.folk].lines : r < 0.8 && PLACE_LINES[n.place] ? PLACE_LINES[n.place] : GENERAL;
    n.said = n.said || [];
    const fresh = pool.filter((l) => !n.said.includes(l)), l = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
    n.said.push(l); if (n.said.length > 8) n.said.shift();
    return l;
  }

  DG.TOWN_TALK = { FOLK, line };
})(window.DG = window.DG || {});

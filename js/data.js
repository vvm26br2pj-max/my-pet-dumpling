/* My Pet Dumpling — static game data */
window.DG = window.DG || {};
(function (DG) {
  const H = 3600e3;
  DG.HOUR = H;
  DG.DAY = 24 * H;

  DG.STAGES = [
    { id: 'baby',   name: 'Baby',   at: 0,        scale: 0.62, cap: 40,
      unlocks: ['Basic care', 'Gentle (Easy) training', 'Friend battles'] },
    { id: 'small',  name: 'Small',  at: H / 12,    scale: 0.7,  cap: 50,
      unlocks: ['Dumpling Town and the park', 'Arena battles', 'The first two challengers'] },
    { id: 'medium', name: 'Medium', at: 24 * H,   scale: 0.8,  cap: 60,
      unlocks: ['Starter special move', 'Medium training', 'Two new challengers'] },
    { id: 'large',  name: 'Large',  at: 7 * 24 * H,  scale: 1.0,  cap: 80,
      unlocks: ['Advanced (Hard) training', 'A second battle move', 'A new look based on training', 'Three tough new challengers'] },
    { id: 'giant',  name: 'Giant',  at: 30 * 24 * H, scale: 1.32, cap: 100,
      unlocks: ['Ultimate move', 'Grand arena entrance', 'The Giant arena', 'The final challengers'] },
  ];

  DG.STAT_KEYS = ['strength', 'stamina', 'agility', 'defense', 'focus'];
  DG.STAT_INFO = {
    strength: { name: 'Strength', icon: '💪', color: '#ff8f7d', game: 'ricesack', what: 'Makes your basic attacks hit harder. Train it with Tug o\' Dumpling.' },
    stamina:  { name: 'Stamina',  icon: '🔋', color: '#ffc75a', game: 'jumprope', what: 'Gives you more health and more stamina in battle, and stamina refills faster. Train it with Dumpling Jump Rope.' },
    agility:  { name: 'Agility',  icon: '💨', color: '#6fd3b5', game: 'hurdles', what: 'Lets you attack more often, move faster and dodge for less stamina. It also gives you a tiny bit longer to dodge or block. Train it with Chopstick Hurdles.' },
    defense:  { name: 'Defense',  icon: '🛡️', color: '#7fb2ff', game: 'peadodge', what: 'Shrinks the damage from every hit you take and makes your blocks stronger. Train it with Pea Dodge.' },
    focus:    { name: 'Focus',    icon: '🎯', color: '#c49bff', game: 'balance', what: 'Charges your special meter faster and shortens special attack cooldowns. Your needs also go down a little slower. Train it with Steamer Balance.' },
  };

  DG.MOVES = {
    steampuff:   { name: 'Steam Puff',   desc: 'Releases a cloud that pushes opponents back.' },
    goldenfry:   { name: 'Fiery Breath', desc: 'Breathes a stream of searing flames at the opponent.' },
    brothbubble: { name: 'Broth Bubble', desc: 'Blocks over half the damage, then bursts on your rival.' },
    bunslam:     { name: 'Bun Slam',     desc: 'Hops high and lands with a squishy shockwave.' },
    brothsiphon: { name: 'Broth Siphon', desc: 'Slowly drains your rival and heals you for half.' },
    pleatflurry: { name: 'Pleat Flurry', desc: 'Slaps 3 to 8 times. Feeling lucky?' },
    ladlesplash: { name: 'Ladle Splash', desc: 'Sends a rolling wave of warm broth forward.' },
    peadeluge:   { name: 'Pea Deluge',   desc: 'Peas rain on everyone! You take 20% too.' },
    grandsteamer:{ name: 'Grand Steamer',     desc: 'ULTIMATE: a giant steam eruption that blasts the whole area.' },
    crispydash:  { name: 'Crispy Dash',       desc: 'ULTIMATE: laps the ring faster and hotter, then crashes in as a fire dragon.' },
    hotpot:      { name: 'Hot Pot Tsunami',   desc: 'ULTIMATE: pours out a giant pot of broth that floods the arena.' },
  };

  /* Tap-combat specials. Every dumpling equips two. Starters are free for their own species; the rest are bought
     with coins (price), may need a growth stage (minStage) and may be tied to one species (species).
     cost = charge-meter points per use, cd = seconds before the same move can be used again,
     power = damage multiplier on the fighter's base damage. Tune freely.
     This is also the order they're listed in (your own species' ultimate is moved ahead of the other two). */
  DG.TAP_MOVES = {
    steampuff:    { icon: '♨️', price: 60,  minStage: 1, species: null,   cost: 50, cd: 7,   power: 1.5, starter: 'bao' },
    goldenfry:    { icon: '🔥', price: 60,  minStage: 1, species: null,   cost: 50, cd: 7,   power: 1.6, starter: 'gyoza' },
    ladlesplash:  { icon: '🥣', price: 60,  minStage: 1, species: null,   cost: 50, cd: 7,   power: 1.6, starter: 'soup' },
    bunslam:      { icon: '💥', price: 60,  minStage: 1, species: null,   cost: 50, cd: 8,   power: 1.7, starter: 'bao' },
    brothsiphon:  { icon: '🌀', price: 120, minStage: 1, species: null,   cost: 60, cd: 10,  power: 1.4, heal: 0.5 }, // heal = share of the drained health you get back
    peadeluge:    { icon: '🫛', price: 120, minStage: 1, species: null,   cost: 50, cd: 12,  power: 2.1, recoil: 0.2 }, // recoil = share of the damage dealt that you take too
    pleatflurry:  { icon: '👏', price: 60,  minStage: 1, species: null,   cost: 50, cd: 8,   power: 1.6, starter: 'gyoza' },
    brothbubble:  { icon: '🫧', price: 60,  minStage: 1, species: null,   cost: 50, cd: 14,  power: 0.8, starter: 'soup' }, // power = the burst when the bubble runs out
    grandsteamer: { icon: '🌋', price: 150, minStage: 2, species: 'bao',   cost: 50, cd: 15,   power: 2.1 },
    crispydash:   { icon: '🐉', price: 150, minStage: 2, species: 'gyoza', cost: 50, cd: 15,   power: 2.1 },
    hotpot:       { icon: '🍲', price: 150, minStage: 2, species: 'soup',  cost: 50, cd: 15,   power: 2.1 },
  };
  /** The two specials each species starts with, in slot order. */
  DG.TAP_STARTERS = { bao: ['steampuff', 'bunslam'], gyoza: ['goldenfry', 'pleatflurry'], soup: ['brothbubble', 'ladlesplash'] };

  DG.STARTERS = {
    bao: {
      id: 'bao', name: 'Bao', kind: 'Steamed Bun',
      desc: 'A round steamed bun with a little swirl on top. Cheerful and cuddly.',
      strength: 'Balanced',
      base: { strength: 14, stamina: 14, agility: 10, defense: 10, focus: 10 },
      colors: { base: '#f3e6d2', light: '#ffffff', line: '#d6bf9e', hex: 0xfff4e6 },
      moves: { special: 'steampuff', move2: 'bunslam', ult: 'grandsteamer' },
    },
    gyoza: {
      id: 'gyoza', name: 'Gyoza', kind: 'Pan-Fried Dumpling',
      desc: 'A crescent-shaped dumpling with pleated edges. Energetic and mischievous.',
      strength: 'Speed and agility',
      base: { strength: 11, stamina: 10, agility: 18, defense: 9, focus: 10 },
      colors: { base: '#f2d199', light: '#fff4d8', line: '#c99a52', hex: 0xf7dba2 },
      moves: { special: 'goldenfry', move2: 'pleatflurry', ult: 'crispydash' },
    },
    soup: {
      id: 'soup', name: 'Shumai', kind: 'Open-Top Dumpling',
      desc: 'A frilly little cup of a dumpling with an open top. Sleepy and affectionate.',
      strength: 'Defense and recovery',
      base: { strength: 9, stamina: 12, agility: 8, defense: 18, focus: 11 },
      colors: { base: '#f1e3d3', light: '#fffdf8', line: '#cfb9a0', hex: 0xfbf0e2 },
      moves: { special: 'brothbubble', move2: 'ladlesplash', ult: 'hotpot' },
    },
  };

  /* ---------- Appearance choices (picked at adoption, changeable in the Closet) ---------- */
  DG.LOOK_COLORS = {
    classic:  { name: 'Classic',    swatch: null },
    pink:     { name: 'Strawberry', base: '#ffcfdc', light: '#fff1f5', line: '#e39ab0', hex: 0xffd3df },
    peach:    { name: 'Peach',      base: '#ffcbb0', light: '#fff0e6', line: '#e09a78', hex: 0xffd0b8 },
    mango:    { name: 'Mango',      base: '#ffdf85', light: '#fff7d6', line: '#d9ae3f', hex: 0xffe08a },
    matcha:   { name: 'Matcha',     base: '#cbe6b2', light: '#f1fae6', line: '#93bd74', hex: 0xcfe8b8 },
    mint:     { name: 'Mint',       base: '#bfeadb', light: '#effbf6', line: '#7fc6ad', hex: 0xc4ecdf },
    sky:      { name: 'Blueberry',  base: '#c9ddfa', light: '#f0f6ff', line: '#8eaee0', hex: 0xcfe3fb },
    taro:     { name: 'Taro',       base: '#dac8f2', light: '#f6f0ff', line: '#a88dd0', hex: 0xdccbf2 },
    choco:    { name: 'Chocolate',  base: '#d6aa84', light: '#f2dcc6', line: '#a3734c', hex: 0xd9b08c },
    sesame:   { name: 'Sesame',     base: '#a9a9b6', light: '#e1e1ea', line: '#73737f', hex: 0xb0b0bd },
    slate:    { name: 'Slate',      base: '#aab4c4', light: '#e6ebf2', line: '#76839a', hex: 0xb0bacb },
    ocean:    { name: 'Ocean',      base: '#9ec3ee', light: '#e3effd', line: '#5f8fc8', hex: 0xa6c8f0 },
    forest:   { name: 'Forest',     base: '#a9cf96', light: '#e6f4dc', line: '#6c9a58', hex: 0xb0d29e },
    chili:    { name: 'Chili',      base: '#f4a98e', light: '#fde4da', line: '#cf6e52', hex: 0xf5ae94 },
    toast:    { name: 'Toasty',     base: '#e6bd85', light: '#fbecd6', line: '#b48650', hex: 0xe8c08c },
  };
  DG.EYES = {
    round:   { name: 'Round' },
    sparkle: { name: 'Sparkly' },
    dot:     { name: 'Button' },
    lash:    { name: 'Lashes' },
    sleepy:  { name: 'Sleepy' },
    wide:    { name: 'Big Wide' },
    fierce:  { name: 'Determined' },
    cool:    { name: 'Cool' },
  };
  DG.CHEEKS = {
    blush:    { name: 'Rosy' },
    big:      { name: 'Extra Rosy' },
    hearts:   { name: 'Hearts' },
    freckles: { name: 'Freckles' },
    stars:    { name: 'Stars' },
    bandage:  { name: 'Bandage' },
    none:     { name: 'None' },
  };
  DG.lookColors = function (type, look) {
    const c = look && DG.LOOK_COLORS[look.color];
    return c && c.base ? c : DG.STARTERS[type].colors;
  };

  /* ---------- Home customization ---------- */
  DG.WALLS = {
    peach:    { name: 'Peach',     a: '#fde8d6', b: '#fbdcc6', trim: '#f2c3a6' },
    mint:     { name: 'Mint',      a: '#dff5ea', b: '#cfeedf', trim: '#a9d9c2' },
    sky:      { name: 'Sky',       a: '#e2efff', b: '#d2e5fd', trim: '#a9c6ec' },
    lavender: { name: 'Lavender',  a: '#efe6ff', b: '#e4d8fb', trim: '#c4b0e6' },
    lemon:    { name: 'Lemon',     a: '#fff6d2', b: '#fdefb8', trim: '#ecd486' },
    rose:     { name: 'Rose',      a: '#ffe4ec', b: '#fdd6e2', trim: '#efb0c3' },
    blush:    { name: 'Blush Pink', a: '#f8c6bd', b: '#f4b9af', trim: '#dc8a80' }, // goes with the Pink Gingham curtains
    cream:    { name: 'Cream',     a: '#fbf6ee', b: '#f3ebdf', trim: '#ddcdb6' },
    navy:     { name: 'Starry Navy', a: '#3a4278', b: '#343b6e', trim: '#252b55', dark: true },
    sage:     { name: 'Sage',      a: '#e3ecd9', b: '#d4e2c6', trim: '#a9bf94' },
    forest:   { name: 'Forest',    a: '#5f8a63', b: '#557d59', trim: '#3f6244', dark: true },
    ocean:    { name: 'Ocean',     a: '#cfe4f2', b: '#bcd7ea', trim: '#86afcd' },
    slate:    { name: 'Slate',     a: '#d9dee6', b: '#cbd2dc', trim: '#9aa6b6' },
    sand:     { name: 'Sand',      a: '#f1e2c8', b: '#e8d5b4', trim: '#c9ae84' },
    brick:    { name: 'Brick Red', a: '#c9715e', b: '#ba6452', trim: '#8f4638', dark: true },
    charcoal: { name: 'Charcoal',  a: '#4a4e58', b: '#42464f', trim: '#2e3138', dark: true },
    custom:   { name: 'Custom',    a: '#ffe9d6', b: '#fbdcc6', trim: '#e9bfa0', custom: true },
  };
  DG.PATTERNS = {
    stripes: { name: 'Stripes' },
    dots:    { name: 'Polka Dots' },
    hearts:  { name: 'Hearts' },
    stars:   { name: 'Stars' },
    plaid:   { name: 'Plaid' },
    brick:   { name: 'Bricks' },
    planks:  { name: 'Wood Panels' },
    zigzag:  { name: 'Zigzag' },
    diamonds:{ name: 'Diamonds' },
    clouds:  { name: 'Clouds' },
    rockets: { name: 'Rockets' },
    plain:   { name: 'Plain' },
  };
  DG.FLOORS = {
    wood:    { name: 'Teak',        a: '#eac9a0', b: '#ddb487', line: 'rgba(160,110,60,0.25)' },
    dark:    { name: 'Vinyl',        a: '#b98a62', b: '#a3764f', line: 'rgba(80,50,25,0.3)' },
    checker: { name: 'Checkers',    a: '#2a2a30', b: '#f6f2ec', line: null, checker: true, art: true },
    carpet:  { name: 'Fluffy Carpet', a: '#b07ccc', b: '#a26fbf', line: null, art: true },
  };

  /* Curtains for the window (your art). 'classic' is the window the room comes with. */
  DG.CURTAINS = {
    classic:  { name: 'Classic' },
    sprig:    { name: 'Leafy Sprigs' },
    gingham:  { name: 'Sunny Gingham' },
    starry:   { name: 'Starry Teal' },
    cabin:    { name: 'Cosy Stripes' },
    lavender: { name: 'Lavender Waves' },
    buffalo:  { name: 'Green Check' },
    navy:     { name: 'Navy Pinstripe' },
    tartan:   { name: 'Red Tartan' },
    tweed:    { name: 'Grey Tweed' },
    mustard:  { name: 'Mustard' },
    peaks:    { name: 'Mountain Peaks' },
    blossom:  { name: 'Lilac Blossom' },
    sage:     { name: 'Sage Floral' },
    lace:     { name: 'Cream Lace' },
    pinkcheck: { name: 'Pink Gingham' },
  };

  DG.FOODS = {
    rice:   { name: 'Rice Bowl',         icon: '🍚', price: 0,  free: true, full: 25, hap: 2,  en: 0,
              desc: 'Free everyday meal. Always available!' },
    veg:    { name: 'Vegetable Platter', icon: '🥦', price: 6,  full: 22, hap: 2, en: 8,
              desc: 'Fullness + a little energy.' },
    tofu:   { name: 'Tofu Bites',        icon: '🍢', price: 12, full: 18, hap: 3, en: 0,
              bonus: { type: 'strength', label: '+10% attack power' },
              desc: 'Fullness + small strength boost for the next battle.' },
    noodle: { name: 'Noodle Nest',       icon: '🍜', price: 12, full: 20, hap: 3, en: 0,
              bonus: { type: 'stamina', label: '+20% battle stamina' },
              desc: 'Fullness + small stamina boost for the next battle.' },
    broth:  { name: 'Warm Broth',        icon: '🥣', price: 8,  full: 12, hap: 3, en: 18,
              desc: 'Some fullness + extra energy.' },
    butter: { name: 'Stick of Butter', icon: '🧈', price: 20, full: 12, hap: 10, en: 0, freeze: 24,
              bonus: { type: 'charge', label: '+15% special charge' },
              desc: "Dumpling's love butter! Freezes needs for 24 hours." },
    peach:  { name: 'Peach Slices',      icon: '🍑', price: 8,  full: 6,  hap: 8, en: 7,
              desc: 'Refreshing! A little energy and happiness.' },
    cake:   { name: 'Celebration Cake',  icon: '🎂', price: 40, full: 10, hap: 35, en: 0, rare: true,
              desc: 'Rare treat: huge happiness and a party!' },
  };
  DG.FOOD_ORDER = ['rice', 'veg', 'broth', 'butter', 'peach', 'cake']; // tofu and noodle are retired (kept in FOODS for old saves)
  DG.FOOD_MENU = ['rice', 'veg', 'broth', 'butter', 'peach', 'cake']; // the feed menu's grid (2 rows of 3); garden produce sits below

  /* Outfits: clothes worn on the body (art in img/of_<id>_body.webp). hat: its own hat picture; acc: borrows an accessory as its hat. */
  DG.OUTFITS = {
    cape:     { name: 'Royal Cape',      icon: '👑', price: 60, desc: 'A red velvet cape with a golden bow.' },
    hoodie:   { name: 'Star Hoodie',     icon: '⭐', price: 45, desc: 'A cozy blue hoodie with a star.' },
    overalls: { name: 'Garden Overalls', icon: '🌱', price: 45, desc: 'Green overalls for little gardeners.' },
    sailor:   { name: 'Sailor Suit',     icon: '⚓', price: 55, hat: true, desc: 'Ahoy! A sailor collar and cap.' },
    chef:     { name: 'Chef Whites',     icon: '👨‍🍳', price: 55, acc: 'chef', desc: 'A chef coat, red scarf and tall hat.' },
    wizard:   { name: 'Wizard Robe',     icon: '🔮', price: 70, hat: true, desc: 'A starry robe and pointy hat.' },
    hawaii:   { name: 'Aloha Shirt',     icon: '🌺', price: 50, acc: 'shades', desc: 'A flowery shirt and cool shades.' },
  };
  /* Dumpling Coins for real money: App Store in-app purchases (product ids must match the ones set up in App Store Connect) */
  DG.COIN_PACKS = [
    { id: 'coins_100',  coins: 100,  price: '$0.99' },
    { id: 'coins_300',  coins: 300,  price: '$2.99' },
    { id: 'coins_500',  coins: 500,  price: '$4.99' },
    { id: 'coins_1000', coins: 1000, price: '$8.99', tag: 'Best value' },
  ];
  DG.SHOW_OUTFITS = false; // outfits are kept in the code but not offered in the Shop or Closet (and not drawn) for now
  DG.ACCESSORIES = {
    bow:      { name: 'Pink Bow',        icon: '🎀', price: 15, starter: true, tint: '#ff8fb4' },
    tinyhat:  { name: 'Tiny Top Hat',    icon: '🎩', price: 15, tint: '#7c7590' },
    headband: { name: 'Polka Headband',  icon: '💜', price: 15, tint: '#c9a8f5' },
    cap:      { name: 'Baseball Cap',    icon: '🧢', price: 15, starter: true, tint: '#5a95e6' },
    bowtie:   { name: 'Bow Tie',         icon: '👔', price: 15, tint: '#4a6bb0' },
    shades:   { name: 'Cool Shades',     icon: '🕶️', price: 25, tint: '#5d6375' },
    headphones: { name: 'Headphones',    icon: '🎧', price: 30, starter: true, tint: '#3fbf7a' },
    ninja:    { name: 'Ninja Headband',  icon: '🥷', price: 30, tint: '#5a6680' },
    viking:   { name: 'Viking Helmet',   icon: '⚔️', price: 45, starter: true, tint: '#b8875a' },
    mustache: { name: 'Mustache',        icon: '🥸', price: 20, tint: '#9a6a44' },
    chef:     { name: 'Chef Hat',        icon: '👨‍🍳', price: 30, tint: '#a9bccf' },
    party:    { name: 'Party Hat',       icon: '🥳', price: 25, tint: '#6fc3ff' },
    flower:   { name: 'Flower Crown',    icon: '🌼', price: 35, tint: '#ffcf5a' },
    beret:    { name: 'Artist Beret',    icon: '🎨', price: 30, tint: '#e0626f' },
    glasses:  { name: 'Round Glasses',   icon: '👓', price: 25, tint: '#8a78bd' },
    crown:    { name: 'Golden Crown',    icon: '👑', price: 120, tint: '#ffc93a' },
  };

  DG.TRAITS = {
    strength: { name: 'Power Headband', icon: '🔴', desc: 'Earned from strength training.' },
    agility:  { name: 'Sporty Scarf',   icon: '🧣', desc: 'Earned from agility training.' },
    defense:  { name: 'Padded Vest',    icon: '🦺', desc: 'Earned from defense training.' },
  };

  DG.TOYS = {
    ball:     { name: 'Bouncy Ball',      icon: '⚽', price: 0,  tip: 'Tap the floor to throw the ball!' },
    mushroom: { name: 'Squeaky Mushroom', icon: '🍄', price: 0,  tip: 'Tap the squeaky mushroom!' },
    hoop:     { name: 'Rolling Hoop',     icon: '⭕', price: 20, tip: 'Tap anywhere to roll the hoop!' },
    bubbles:  { name: 'Bubble Wand',      icon: '🫧', price: 15, tip: 'Tap to blow bubbles for it to pop!' },
    drum:     { name: 'Tiny Drum',        icon: '🥁', price: 20, tip: 'Tap the drum and dance to the beat!' },
    soccer:   { name: 'Soccer Ball',      icon: '⚽', price: 0, award: 'Beat Messy by 4+', tip: 'Keepie-ups! Tap as it drops to your feet.' }, // Messy's spare: won by beating his team by 4 goals or more, never sold
    blocks:   { name: 'Stacking Blocks',  icon: '🧱', price: 25, tip: 'Tap to stack blocks, then watch the crash!' },
    kite:     { name: 'Little Kite',      icon: '🪁', price: 30, tip: 'Tap to swoop the kite. Jump for it!' },
  };

  DG.DECOR = {
    rug:      { name: 'Cozy Rug',        icon: '🟣', price: 20 },
    plant:    { name: 'Potted Plant',    icon: '🪴', price: 20 },
    poster:   { name: 'Dumpling Poster', icon: '🖼️', price: 25 },
    lantern:  { name: 'Paper Lantern',   icon: '🏮', price: 30 },
    lights:   { name: 'Fairy Lights',    icon: '✨', price: 40 },
    clock:    { name: 'Wall Clock',      icon: '🕰️', price: 20 },
    painting: { name: 'Painting', icon: '🏞️', price: 25 },
    shelf:    { name: 'Bookshelf',       icon: '📚', price: 35 },
    fish:     { name: 'Fishbowl',        icon: '🐠', price: 35 },
    beanbag:  { name: 'Beanbag',         icon: '🛋️', price: 30 },
    teddy:    { name: 'Teddy Bear',      icon: '🧸', price: 25 },
    floorlamp:{ name: 'Star Lamp',       icon: '🏮', price: 30 },
    photo:    { name: 'My Photo', icon: '📷', price: 0, award: 'Take a photo with Lulu the photographer in Dumpling Town, then hang it up!' }, // not sold: your own photo
    trophy:   { name: 'Champion Trophy', icon: '🏆', price: 0, award: 'Beat the Grand Bao Champion in the Arena to win it!' }, // not sold: won in the Arena
  };

  DG.ARENAS = {
    classic: { name: 'Classic Bamboo',  icon: '🎋', price: 0,  sky: 0xffe9cf, floor: '#e8c48c', wall: '#c99b55', ground: 0xf1d6a8 },
    night:   { name: 'Night Market',    icon: '🏮', price: 60, sky: 0x1f2552, floor: '#b88c5c', wall: '#8e6a3d', ground: 0x2c2f5c },
    blossom: { name: 'Cherry Blossom',  icon: '🌸', price: 60, sky: 0xffdbe8, floor: '#f0c9a2', wall: '#d79b9b', ground: 0xffe6ef },
  };

  DG.STYLES = {
    charger: { name: 'Charger', icon: '🔥', tip: 'Rushes in and swings often. Dodge its wind-up, then counter!' },
    blocker: { name: 'Blocker', icon: '🛡️', tip: 'Guards a lot and counterattacks. Wait until its stamina is low, or use your special.' },
    dodger:  { name: 'Dodger',  icon: '💨', tip: 'Darts around and dodges. Attack right after it dodges.' },
    mixed:   { name: 'Champion', icon: '⭐', tip: 'Switches styles. Watch closely!' },
  };

  /* tier sets how strong and quick a rival is (in-between values are fine; its whole part + 1 = stars shown).
     moves = the specials it uses; without it, the two its species starts with. The Champion always stays last. */
  DG.OPPONENTS = [
    { id: 'chili',    name: 'Chili Wonton',      shape: 'gyoza', color: '#ffb08a', hex: 0xffb08a, style: 'charger', tier: 0, minStage: 1, acc: 'headband' },
    { id: 'shumai',   name: 'Sir Shumai',        shape: 'soup',  color: '#ffe08a', hex: 0xffe08a, style: 'blocker', tier: 1, minStage: 1, acc: 'tinyhat' },
    { id: 'hargow',   name: 'Zippy Har Gow',     shape: 'gyoza', color: '#ffd3df', hex: 0xffd3df, style: 'dodger',  tier: 2, minStage: 2, acc: 'bow' },
    { id: 'pierogi',  name: 'Big Pierogi',       shape: 'gyoza', color: '#f2d7a6', hex: 0xf2d7a6, style: 'charger', tier: 3, minStage: 2, acc: 'beret' },
    { id: 'momo',     name: 'Momo the Wall',     shape: 'soup',  color: '#d4ecc4', hex: 0xd4ecc4, style: 'blocker', tier: 4, minStage: 3, acc: 'chef' },
    { id: 'sweetpea', name: 'Sweet Pea',         shape: 'bao',   color: '#b0e270', hex: 0xb0e270, style: 'dodger',  tier: 4.35, minStage: 3, acc: null, pic: 2, moves: ['peadeluge'] },
    { id: 'dumplula', name: 'Count Dumplula',    shape: 'soup',  color: '#ceb2e8', hex: 0xceb2e8, style: 'charger', tier: 4.7, minStage: 3, acc: 'redbow', extra: 'fangs', cape: true, moves: ['brothsiphon'] },
    { id: 'mandu',    name: 'Mandu Flash',       shape: 'gyoza', color: '#c9dbf5', hex: 0xc9dbf5, style: 'dodger',  tier: 5, minStage: 4, acc: 'glasses' },
    { id: 'chasiu',   name: 'Captain Cha Siu',   shape: 'bao',   color: '#f4907a', hex: 0xf4806a, style: 'charger', tier: 5.5, minStage: 4, acc: 'viking', moves: ['hotpot', 'ladlesplash'] },
    { id: 'champion', name: 'Grand Bao Champion',shape: 'bao',   color: '#ffd76a', hex: 0xffd76a, style: 'mixed',   tier: 6, minStage: 4, acc: 'crown', hpBonus: 100, moves: ['brothbubble', 'bunslam'] },
  ];

  DG.ACHIEVEMENTS = {
    adopted:      { name: 'New Family',         icon: '🥟', desc: 'Adopt a baby dumpling.', coins: 5 },
    firstMeal:    { name: 'First Meal',         icon: '🍚', desc: 'Feed your dumpling.', coins: 5 },
    firstBath:    { name: 'First Bath',         icon: '🛁', desc: 'Give your dumpling a full bath.', coins: 10 },
    bestBuds:     { name: 'Best Buds',          icon: '💕', desc: 'Pet your dumpling 25 times.', coins: 10 },
    favorite:     { name: 'Favorite Food',      icon: '⭐', desc: 'Discover your dumpling\'s favorite food.', coins: 10 },
    party:        { name: 'Party Time',         icon: '🎂', desc: 'Share a Celebration Cake.', coins: 5 },
    firstTrain:   { name: 'Warm-Up',            icon: '🏋️', desc: 'Finish a training session.', coins: 5 },
    tenPerfect:   { name: 'Ten Perfect Jumps',  icon: '🪢', desc: 'Land 10 perfect jumps in Jump Rope.', coins: 15 },
    allButterflies: { name: 'Butterfly Master', icon: '🦋', desc: 'Catch every butterfly in Chopstick Hurdles on Hard.', coins: 25 },
    balanceButterflies: { name: 'Butterfly Balancer', icon: '🦋', desc: 'Catch every butterfly in Steamer Balance on Hard.', coins: 25 },
    ropeButterflies: { name: 'Butterfly Skipper', icon: '🦋', desc: 'Catch every butterfly in Dumpling Jump Rope on Hard.', coins: 25 },
    allTraining:  { name: 'Well-Rounded',       icon: '🌈', desc: 'Try all five training games.', coins: 15 },
    firstWin:     { name: 'First Arena Win',    icon: '🏆', desc: 'Win an arena battle.', coins: 20 },
    champion:     { name: 'Steamer Champion',   icon: '👑', desc: 'Defeat every arena opponent.', coins: 30 },
    grownMedium:  { name: 'Growing Up',         icon: '🌱', desc: 'Reach the Medium stage.', coins: 10 },
    grownLarge:   { name: 'Big Dumpling',       icon: '🌿', desc: 'Reach the Large stage.', coins: 20 },
    fullyGrown:   { name: 'Fully Grown',        icon: '🌳', desc: 'Reach the Giant stage.', coins: 50 },
    shopper:      { name: 'Treat Yourself',     icon: '🛍️', desc: 'Buy something from the shop.', coins: 5 },
    firstWalk:    { name: 'Fresh Air',          icon: '🌳', desc: 'Take your dumpling on a walk.', coins: 10 },
    decorator:    { name: 'Interior Designer',  icon: '🎨', desc: 'Change your home\'s wall or floor.', coins: 5 },
  };
})(window.DG);

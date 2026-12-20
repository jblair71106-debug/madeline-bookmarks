export const FAMILIES = [
  {
    id: 'maple',
    name: 'Maple Berry',
    short: 'Berry',
    color: '#C9385B',
    dark: '#7A1934',
    glow: '#FF7B9C',
    tassel: '#F5C656',
    charm: 'leaf',
    pattern: 'leaves',
    finish: 'velvet'
  },
  {
    id: 'moon',
    name: 'Moonlight Blue',
    short: 'Moon',
    color: '#3B78C4',
    dark: '#1E4073',
    glow: '#7EC4FF',
    tassel: '#F8E39A',
    charm: 'moon',
    pattern: 'moons',
    finish: 'glitter'
  },
  {
    id: 'sprout',
    name: 'Emerald Sprout',
    short: 'Sprout',
    color: '#2CA67A',
    dark: '#176148',
    glow: '#6BF2B9',
    tassel: '#F5C656',
    charm: 'star',
    pattern: 'stars',
    finish: 'velvet'
  },
  {
    id: 'potion',
    name: 'Witch Potion',
    short: 'Potion',
    color: '#8A56C8',
    dark: '#4B2878',
    glow: '#D0A4FF',
    tassel: '#FFBD59',
    charm: 'potion',
    pattern: 'runes',
    finish: 'glitter'
  }
];

export const FAMILY_MAP = Object.fromEntries(FAMILIES.map((f) => [f.id, f]));

export const WILD_CONFIG = {
  id: 'wild',
  name: 'Rainbow Star',
  short: 'Wild!',
  color: '#F2B830',
  dark: '#A66B0B',
  glow: '#FFF3A8',
  tassel: '#FFF5CC',
  charm: 'star',
  pattern: 'stars',
  finish: 'rainbow'
};

export const RIBBON_COLORS = [
  { id: 'berry', label: 'Maple Berry', hex: '#C9385B', dark: '#7A1934', glow: '#FF7B9C' },
  { id: 'moon', label: 'Moonlight Blue', hex: '#3B78C4', dark: '#1E4073', glow: '#7EC4FF' },
  { id: 'sprout', label: 'Emerald Sprout', hex: '#2CA67A', dark: '#176148', glow: '#6BF2B9' },
  { id: 'potion', label: 'Witch Potion', hex: '#8A56C8', dark: '#4B2878', glow: '#D0A4FF' },
  { id: 'teal', label: 'Starlight Teal', hex: '#2494A6', dark: '#135763', glow: '#78E8F5' },
  { id: 'amber', label: 'Honey Gold', hex: '#D98A2B', dark: '#8A500E', glow: '#FFD479' }
];

export const TASSEL_COLORS = [
  { id: 'gold', label: 'Lantern Gold', hex: '#F5C656' },
  { id: 'cream', label: 'Moon Cream', hex: '#FBF2DC' },
  { id: 'rose', label: 'Berry Rose', hex: '#F27295' },
  { id: 'mint', label: 'Potion Mint', hex: '#6BF2B9' },
  { id: 'lavender', label: 'Magic Lilac', hex: '#D0A4FF' }
];

export const PATTERNS = [
  { id: 'stars', label: 'Starlight' },
  { id: 'moons', label: 'Crescents' },
  { id: 'leaves', label: 'Maple Leaves' },
  { id: 'runes', label: 'Magic Runes' }
];

export const FINISHES = [
  {
    id: 'velvet',
    label: 'Soft Velvet',
    perkTitle: 'Soothing Velvet',
    perkDesc: 'Calms all active Hex timers by 35% on every match'
  },
  {
    id: 'glitter',
    label: 'Star Glitter',
    perkTitle: 'Moonlight Surge',
    perkDesc: 'Charges +3 Moonlight per match for faster 2x Fever'
  },
  {
    id: 'gold',
    label: 'Magic Gold',
    perkTitle: 'Seal Piercer',
    perkDesc: '+25 bonus points and pierces Crystal Shields in one throw'
  },
  {
    id: 'rainbow',
    label: 'Rainbow Foil',
    perkTitle: 'Dual-Element Foil',
    perkDesc: 'Matches BOTH your Ribbon Color family and Charm family'
  }
];

export const CHARMS = [
  { id: 'star', label: 'Star' },
  { id: 'moon', label: 'Moon' },
  { id: 'leaf', label: 'Maple Leaf' },
  { id: 'potion', label: 'Potion' },
  { id: 'hat', label: 'Witch Hat' },
  { id: 'heart', label: 'Magic Heart' }
];

export const REALMS = [
  {
    id: 'twilight',
    name: 'Twilight Tower',
    title: 'Twilight Tower',
    desc: 'Madeline\'s cozy candlelit tower with glowing brass lanterns and drifting autumn leaves.',
    unlockAt: 0,
    image: './assets/hero-library.jpg',
    alt: 'Enchanted twilight witch library tower with glowing lanterns and stained glass moon window'
  },
  {
    id: 'lanternwood',
    name: 'Lanternwood Grove',
    title: 'Lanternwood Grove',
    desc: 'A mossy woodland library shimmering with emerald fireflies and warm lantern bridges.',
    unlockAt: 150,
    image: './assets/realm-forest.jpg',
    alt: 'Cozy woodland witch village with glowing bridges under a crescent moon'
  },
  {
    id: 'observatory',
    name: 'Moon Observatory',
    title: 'Moon Observatory',
    desc: 'A soaring crystal star dome where glowing aurora ribbons dance beside a giant moon.',
    unlockAt: 350,
    image: './assets/realm-observatory.jpg',
    alt: 'High glass moon observatory dome filled with floating silk bookmarks and starlight'
  }
];

export const TROPHIES = [
  {
    id: 'first_catch',
    name: 'First Catch',
    goal: 'Match and calm your first color-locked 3D spellbook',
    icon: 'star',
    color: '#E8B54C'
  },
  {
    id: 'hex_buster',
    name: 'Hex Buster',
    goal: 'Calm 3 ticking hexed spellbooks before they zap',
    icon: 'potion',
    color: '#8A56C8'
  },
  {
    id: 'streak_wizard',
    name: 'Streak Wizard',
    goal: 'Hit 5 clean color matches in a row without a bounce',
    icon: 'leaf',
    color: '#C9385B'
  },
  {
    id: 'boss_tamer',
    name: 'Boss Tamer',
    goal: 'Match every color seal on a Chapter Boss Tome',
    icon: 'hat',
    color: '#D98A2B'
  },
  {
    id: 'moon_flyer',
    name: 'Moonlight Flyer',
    goal: 'Trigger Moonlight Flight Fever once',
    icon: 'moon',
    color: '#3B78C4'
  },
  {
    id: 'pet_friend',
    name: 'Library Bestie',
    goal: 'Trigger Pip or Clover\'s desk powers 3 times',
    icon: 'heart',
    color: '#2CA67A'
  },
  {
    id: 'forge_artist',
    name: 'Forge Artist',
    goal: 'Craft and equip a custom 3D bookmark with a perk',
    icon: 'star',
    color: '#2494A6'
  },
  {
    id: 'grand_witch',
    name: 'Grand Bookmark Witch',
    goal: 'Earn 500 lifetime magic points',
    icon: 'hat',
    color: '#F2B830'
  }
];

export const CREW = [
  {
    id: 'madeline',
    name: 'Madeline',
    role: 'Bookmark Witch',
    image: './assets/madeline-witch.jpg',
    alt: 'Madeline smiling in a berry hooded cloak holding a golden tassel bookmark',
    quotes: [
      'Match the ribbon color to the book! Wrong colors bounce right off and break your streak.',
      'Watch each ribbon\'s 3 silk spools. Charged Drag-Slingshots refund a spool on hit!',
      'Visit the 3D Forge to choose a Magic Finish perk, from Shield Piercing to Dual-Element Foil.'
    ]
  },
  {
    id: 'barnaby',
    name: 'Barnaby',
    role: 'Wise Grimoire',
    image: './assets/grimoire-barnaby.jpg',
    alt: 'Barnaby the open smiling leather spellbook wearing round brass spectacles',
    quotes: [
      'Follow my 3-Step Spell Recipe for +120 pts, a Wild Star, and a relit Lantern!',
      'Chapter 2 brings Crystal Shields and Boss Tomes with color-coded crystal seals. Match the seal color!',
      'Press Keys 1 to 4 to swap fast, or tap Spacebar to switch to the most urgent color!'
    ]
  },
  {
    id: 'pip',
    name: 'Pip',
    role: 'Bubbling Cauldron',
    image: './assets/cauldron-pip.jpg',
    alt: 'Pip the adorable bubbling bronze cauldron smiling with green star bubbles',
    quotes: [
      'Blub blub! Calm 4 matching books to fill my emerald brew ring, then tap me for a Wild Star!',
      'Hexed books have ticking rings! Purple turns amber then red before zapping a Lantern.',
      'Throw a Rainbow Wild Star to clear every hexed book and pierce any Crystal Shield at once!'
    ]
  },
  {
    id: 'clover',
    name: 'Clover',
    role: 'Starlight Kitten',
    image: './assets/cat-clover.jpg',
    alt: 'Clover the midnight indigo kitten with a star gem batting a gold silk ribbon',
    quotes: [
      'Purr! When my golden ring glows, tap me for 4s of Time-Purr Slow-Mo and full Silk Spools!',
      'Chapter 3 Swift Wings dodge quick taps! Catch them with a Drag-Slingshot or Time-Purr!',
      'Play Spell Quest with 3 Enchanted Lanterns, race 60s Rush, or warm up in Cozy mode.'
    ]
  }
];

// Duskline Lake: every tunable number lives here, so balance changes touch one file.
export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const WATER_TOP = 430; // y where the water starts
export const SHORE_TOP = 380; // y where the bank meets the water
export const DAY_CASTS = 10; // casts in one fishing day
export const BEST_KEY = 'duskline-lake-best-day';

// --- Screens (phases of one day) ---
export const PHASE_SELECT = 'select';
export const PHASE_CAST = 'cast';
export const PHASE_WAIT = 'wait';
export const PHASE_FIGHT = 'fight';
export const PHASE_CAUGHT = 'caught';
export const PHASE_LOST = 'lost';
export const PHASE_SHOP = 'shop';
export const PHASE_DAYEND = 'dayend';

// --- Spots: where you fish changes what lives there ---
export const SPOTS = [
  { id: 'pier', name: 'Old Pier', blurb: 'Calm water, easy bites. Small fish, kind to beginners.', depth: 0 },
  { id: 'lilies', name: 'Lily Bay', blurb: 'Bass hide under the pads. A golden rumour swims here.', depth: 1 },
  { id: 'deep', name: 'Deep Water', blurb: 'Cold and dark. Big fish, strong runs, long fights.', depth: 2 },
];

// --- Times of day: the lake fishes differently as the light changes ---
export const TIMES = [
  { id: 'dawn', name: 'Dawn', blurb: 'Trout rise in the cool air. Bites come quick.', biteBonus: 1.25, valueBonus: 1.0 },
  { id: 'noon', name: 'Noon', blurb: 'Slow and bright. Easy fish, modest prices.', biteBonus: 0.85, valueBonus: 0.9 },
  { id: 'dusk', name: 'Dusk', blurb: 'The big ones feed as the light dies. Best prices.', biteBonus: 1.1, valueBonus: 1.25 },
];

// --- The shop: gear that changes how a cast fishes ---
export const SHOP_ITEMS = [
  { id: 'worms', name: 'Worm Bait', cost: 6, blurb: 'Bites come 25% sooner.', max: 1 },
  { id: 'lure', name: 'Shiny Lure', cost: 14, blurb: 'Tempts bigger fish: +25% weight.', max: 1 },
  { id: 'rod2', name: 'Fibreglass Rod', cost: 25, blurb: 'Reels 30% harder, strains the line 15% less.', max: 1 },
  { id: 'rod3', name: 'Carbon Rod', cost: 60, blurb: 'Reels 60% harder, strains the line 30% less.', max: 1 },
  { id: 'line', name: 'Braided Line', cost: 20, blurb: 'Snaps at 120 tension instead of 100.', max: 1 },
];

// --- Fight tuning: the tension game ---
export const FIGHT = {
  snapBase: 100, // tension above this starts snapping the line
  snapTime: 0.5, // seconds over the limit before it snaps
  slackLow: 12, // tension below this starts letting the fish off
  slackTime: 1.8, // seconds of slack before the fish shakes free
  startDistance: 85, // how far out the fish is hooked, in metres of line
  reelBase: 12, // metres per second reeled in at full pull
  fishGain: 2.2, // metres per second the fish takes back when you rest
  tensionDecay: 26, // tension per second bled off while not reeling
  tensionReel: 15, // tension per second added while reeling
  runEvery: [3.2, 6.0], // seconds between a fish's runs
  runLength: [0.9, 1.9], // seconds a run lasts
  runTension: 20, // extra tension per second while the fish runs (scaled gently by strength)
  runGain: 3.2, // metres per second the fish gains while running
  biteWindow: 1.5, // seconds to strike after the bobber sinks
  nibbles: [1, 2], // false alarms before the real bite
};

// --- Sky palettes, one per time of day ---
export const SKIES = {
  dawn: { top: '#7d9cc9', mid: '#f2a56b', low: '#ffc98a', sun: '#fff3c4', sunX: 0.78, sunY: 0.30, water: ['#5d7ea6', '#33507a'], cloud: 'rgba(255,235,210,0.55)' },
  noon: { top: '#2f7fc4', mid: '#7ec3e8', low: '#cfeef7', sun: '#fffbe0', sunX: 0.5, sunY: 0.16, water: ['#3f8fc0', '#1f5f8f'], cloud: 'rgba(255,255,255,0.85)' },
  dusk: { top: '#2b2350', mid: '#b34a6e', low: '#f08a4b', sun: '#ffb36b', sunX: 0.22, sunY: 0.34, water: ['#4a3a72', '#241d45'], cloud: 'rgba(255,170,140,0.4)' },
};

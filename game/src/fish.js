// The lake's fish: what each species looks like, where and when it bites, and how hard it fights.
// weight is in kg, price in $ per kg; value = weight x price x time-of-day bonus.
import { FIGHT } from './config.js';
export const SPECIES = [
  {
    id: 'bluegill', name: 'Bluegill', minKg: 0.1, maxKg: 0.4, price: 9,
    strength: 0.7, body: '#7ba05b', belly: '#e8d98a', pattern: 'gill', size: 0.8,
    spots: ['pier', 'lilies', 'deep'], times: ['dawn', 'noon', 'dusk'], weight: 30,
    blurb: 'Small, bold and everywhere. A kind first catch.',
  },
  {
    id: 'perch', name: 'Yellow Perch', minKg: 0.2, maxKg: 0.9, price: 11,
    strength: 0.9, body: '#c9a227', belly: '#f5e6b8', pattern: 'bars', size: 1.0,
    spots: ['pier', 'lilies', 'deep'], times: ['dawn', 'noon', 'dusk'], weight: 24,
    blurb: 'Striped and schooling. Fights in short, sharp bursts.',
  },
  {
    id: 'trout', name: 'Rainbow Trout', minKg: 0.5, maxKg: 1.8, price: 16,
    strength: 1.25, body: '#8fa8a0', belly: '#e8e0d0', pattern: 'spots', size: 1.25,
    spots: ['pier', 'deep'], times: ['dawn', 'dusk'], weight: 18,
    blurb: 'A dawn riser. Spotted flanks, pink stripe, long runs.',
  },
  {
    id: 'bass', name: 'Largemouth Bass', minKg: 0.8, maxKg: 3.2, price: 14,
    strength: 1.6, body: '#4a6b3a', belly: '#d8e0c0', pattern: 'jaw', size: 1.6,
    spots: ['lilies', 'deep'], times: ['dawn', 'noon', 'dusk'], weight: 16,
    blurb: 'Ambushes from the lily pads. Jumps clear of the water.',
  },
  {
    id: 'catfish', name: 'Channel Catfish', minKg: 1.5, maxKg: 6.0, price: 12,
    strength: 2.1, body: '#5a5a6e', belly: '#c8c8d8', pattern: 'whiskers', size: 2.0,
    spots: ['deep'], times: ['dusk', 'noon'], weight: 10,
    blurb: 'A deep-water bulldog. Slow, heavy, and it does not tire.',
  },
  {
    id: 'koi', name: 'Golden Koi', minKg: 1.0, maxKg: 2.5, price: 55,
    strength: 1.4, body: '#e8a020', belly: '#fff0c0', pattern: 'patches', size: 1.4,
    spots: ['lilies'], times: ['dusk'], weight: 2,
    blurb: 'The lake\'s rumour: one gold flash at dusk, worth a fortune.',
  },
];

/** Pick a species for this spot and time, weighted so rare fish stay rare. */
export function pickSpecies(random, spotId, timeId) {
  const pool = SPECIES.filter((s) => s.spots.includes(spotId) && s.times.includes(timeId));
  let total = 0;
  for (const s of pool) total += s.weight;
  let roll = random.next() * total;
  for (const s of pool) {
    roll -= s.weight;
    if (roll <= 0) return s;
  }
  return pool[pool.length - 1];
}

/** Roll one fish of a species: weight, value and fight stats. `gear` is the owned-gear set. */
export function rollFish(random, species, timeBonus, gear) {
  let kg = random.range(species.minKg, species.maxKg);
  if (gear.lure) kg *= 1.25;
  kg = Math.round(kg * 100) / 100;
  const value = Math.max(1, Math.round(kg * species.price * timeBonus));
  return {
    species, kg, value,
    distance: FIGHT.startDistance,
    tension: 30,
    stamina: 1,
    runTimer: random.range(FIGHT.runEvery[0], FIGHT.runEvery[1]),
    running: 0,
    jumpTimer: random.range(3, 7),
    jumping: 0,
    snapTimer: 0,
    slackTimer: 0,
    depth: random.range(0.25, 0.6), // 0 = surface, 1 = lake bed, for drawing
    wiggle: random.range(0, Math.PI * 2),
  };
}

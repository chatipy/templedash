import { Mission } from "../types";

/**
 * Offline content helpers.
 *
 * This project intentionally ships with no AI dependency.
 * These functions keep the same API shape as before so the rest of the game
 * does not need to change.
 */

const MISSION_POOL: Mission[] = [
  { title: "Jungle Fever", description: "Score 5,000 or more in a single run.", reward: 500 },
  { title: "Coin Magnet", description: "Collect 50 coins in a single run.", reward: 250 },
  { title: "Agile Runner", description: "Jump over 12 obstacles in one run.", reward: 350 },
  { title: "Low Profile", description: "Slide under 10 hazards in one run.", reward: 350 },
  { title: "Lane Master", description: "Switch lanes 40 times in one run.", reward: 300 },
  { title: "Survivor", description: "Reach 10,000 score without crashing.", reward: 650 },
  { title: "Treasure Hunter", description: "Collect 25 coins without jumping.", reward: 300 },
  { title: "Stonebreaker", description: "As Temple Titan, smash 5 walls in one run.", reward: 450 },
  { title: "No Mercy", description: "Reach top speed and survive for 20 seconds.", reward: 500 },
];

const QUOTE_POOL: string[] = [
  "The jungle smiles… and closes its jaws.",
  "Your feet were fast. The ruins were faster.",
  "A brave run. A short one.",
  "Even legends take wrong turns.",
  "Rest now. The temple will wait.",
  "Next time, trust your instincts—and your thumbs.",
  "The guardian approves… of your effort.",
  "The curse resets. You don’t have to.",
  "Close call. Closer wall.",
];

function dailySeed(date = new Date()): number {
  // YYYYMMDD as a stable seed per day (local time).
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  return y * 10000 + m * 100 + d;
}

function pickUnique<T>(pool: T[], count: number, seed: number): T[] {
  const selected: T[] = [];
  const used = new Set<number>();
  let state = seed >>> 0;

  while (selected.length < Math.min(count, pool.length)) {
    // Simple LCG PRNG for repeatable daily selection.
    state = (1664525 * state + 1013904223) >>> 0;
    const idx = state % pool.length;
    if (used.has(idx)) continue;
    used.add(idx);
    selected.push(pool[idx]);
  }

  return selected;
}

export async function getDailyMissions(): Promise<Mission[]> {
  const seed = dailySeed();
  return pickUnique(MISSION_POOL, 3, seed);
}

export async function getDeathQuote(score: number): Promise<string> {
  const base = QUOTE_POOL[Math.abs(score) % QUOTE_POOL.length];
  return base;
}

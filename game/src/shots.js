// Lumen Tide — the staged scenes behind ?shot=start|play|end.
// One job: make the screenshots honest. Each scene plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (chase the nearest mote, keep clear of the gloom, burst
// when the lantern is full and the gloom crowds in), so the frame is what a
// short game really looks like — and the same seed always gives the same
// frame. The "end" pilot is reckless on purpose: it ignores the gloom, so
// it is caught out once the waves quicken, as a hurried player is.
import { FIELD, PLAYER, NOVA } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const TITLE_SECONDS = 9;
const PLAY_SECONDS = 34;
const END_LIMIT_SECONDS = 600;

/** Seconds ahead the autopilot looks when it tests a direction. */
const HORIZON_PLAY = 0.55;
const HORIZON_END = 0.12;

/** Steer toward the nearest mote, unless a gloom is close — then dodge. */
function autopilot(world, horizon, reckless, allowNova = true) {
  const p = world.player;
  let mote = null;
  for (const m of world.motes) {
    if (m.y < 0) continue;
    if (mote === null || m.y > mote.y) mote = m;
  }
  let ax = 0;
  let ay = 0;
  if (mote) {
    const dx = mote.x - p.x;
    const dy = mote.y - p.y;
    ax = dx > 14 ? 1 : dx < -14 ? -1 : 0;
    ay = dy > 14 ? 1 : dy < -14 ? -1 : 0;
  } else {
    ax = p.x < FIELD.width / 2 - 40 ? 1 : p.x > FIELD.width / 2 + 40 ? -1 : 0;
    ay = p.y < FIELD.height - 160 ? 1 : 0;
  }
  if (!reckless) {
    // A gloom closing in beats a mote: slide away from the nearest threat.
    let threat = null;
    let threatD = Infinity;
    for (const g of world.glooms) {
      const d = Math.hypot(g.x - p.x, g.y - p.y);
      if (d < threatD) {
        threatD = d;
        threat = g;
      }
    }
    if (threat && threatD < 150) {
      const away = p.x < threat.x ? -1 : 1;
      ax = away;
      if (threatD < 90) ay = p.y < threat.y ? -1 : 1;
    }
    void horizon;
  }
  const nova = allowNova && !reckless
    && world.charge >= NOVA.chargeMax
    && world.glooms.some((g) => Math.hypot(g.x - p.x, g.y - p.y) < NOVA.radius);
  return { ax, ay, pointer: { active: false, x: 0, y: 0 }, nova };
}

/**
 * Set `world` to the named scene (start, play, nova or end; any other name
 * is start) and return the screen to draw over it. `seed` picks the world
 * so two scenes with different seeds are different games.
 */
export function stageShot(name, world, seed) {
  world.reset(seed || 7);
  if (name === 'nova') {
    // Play forward until the lantern fills — the pilot holds its burst
    // (allowNova false) so the charge is still full when the scene fires.
    for (let i = 0; i < 45 / STEP; i += 1) {
      const events = world.step(STEP, autopilot(world, HORIZON_PLAY, false, false));
      if (events & EVENT_OVER) break;
      if (world.charge >= NOVA.chargeMax) break;
    }
    if (!world.over && world.charge >= NOVA.chargeMax) {
      // Walk the wisp toward the middle first, so the burst reads on
      // screen instead of half off an edge.
      const p = world.player;
      for (let i = 0; i < 1.5 / STEP; i += 1) {
        const dx = FIELD.width / 2 - p.x;
        const dy = (FIELD.height - 170) - p.y;
        if (Math.hypot(dx, dy) < 90) break;
        world.step(STEP, {
          ax: dx > 24 ? 1 : dx < -24 ? -1 : 0,
          ay: dy > 24 ? 1 : dy < -24 ? -1 : 0,
          pointer: { active: false, x: 0, y: 0 },
          nova: false,
        });
      }
      for (const [dx, dy] of [[-140, -90], [120, -60], [60, 110], [-90, 120]]) {
        world.glooms.push({
          x: p.x + dx, y: p.y + dy, vx: 0, vy: 60, kind: 'drifter',
          radius: 16, split: false, seed: 0, wobble: 1,
        });
      }
      world.step(STEP, { ax: 0, ay: 0, pointer: { active: false, x: 0, y: 0 }, nova: true });
      for (let i = 0; i < 0.3 / STEP; i += 1) {
        world.step(STEP, autopilot(world, HORIZON_PLAY, false));
      }
    }
    return world.over ? SCREEN_OVER : SCREEN_PLAY;
  }
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      world.step(STEP, { ax: 0, ay: 0, pointer: { active: false, x: 0, y: 0 }, nova: false });
    }
    return SCREEN_TITLE;
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const reckless = name === 'end';
  for (let i = 0; i < limit / STEP; i += 1) {
    const events = world.step(STEP, autopilot(world, reckless ? HORIZON_END : HORIZON_PLAY, reckless));
    if (events & EVENT_OVER) break;
  }
  return world.over ? SCREEN_OVER : SCREEN_PLAY;
}

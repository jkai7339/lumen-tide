// Lumen Tide — the game world: the wisp, the motes, the gloom, the waves.
// One job: the rules. It owns every entity and every number that changes
// while playing (score, combo, charge, lives, wave) and steps them forward
// in fixed time; it draws nothing and hears nothing — main.js wires the
// sounds, render.js draws the state.
import { FIELD, PLAYER, MOTE, GLOOM, NOVA, WAVES, LIVES_START, COMBO_STEP, COMBO_MAX_MULT } from './config.js';
import { mulberry32, range, chance } from './random.js';

export const EVENT_CAUGHT = 1;
export const EVENT_GOLDEN = 2;
export const EVENT_NOVA = 4;
export const EVENT_HURT = 8;
export const EVENT_WAVE = 16;
export const EVENT_OVER = 32;

const BEST_KEY = 'lumen-tide-best';

export class World {
  constructor() {
    this.rng = mulberry32(1);
    this.events = 0;
    this.reset(1);
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem(BEST_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem(BEST_KEY, String(this.best));
    } catch {
      // Best score is a nicety, never a failure.
    }
  }

  reset(seed) {
    this.rng = mulberry32(seed >>> 0 || 1);
    this.time = 0;
    this.score = 0;
    this.best = this.loadBest();
    this.lives = LIVES_START;
    this.wave = 1;
    this.combo = 0;
    this.bestMult = 1;
    this.charge = 0;
    this.caughtTotal = 0;
    this.caughtThisWave = 0;
    this.moteTimer = 0.4;
    this.gloomTimer = 2.2;
    this.wind = 0;
    this.shake = 0;
    this.flash = 0;
    this.over = false;
    this.causeOfDeath = '';
    this.banner = { text: 'WAVE 1', sub: 'Catch the falling light', t: WAVES.bannerSeconds };
    this.player = {
      x: FIELD.width / 2,
      y: FIELD.height - 110,
      vx: 0,
      vy: 0,
      invuln: 0,
      trail: [],
    };
    this.motes = [];
    this.glooms = [];
    this.particles = [];
    this.floaters = [];
    this.fireflies = [];
    for (let i = 0; i < 26; i += 1) {
      this.fireflies.push({
        x: this.rng() * FIELD.width,
        y: this.rng() * FIELD.height,
        phase: this.rng() * Math.PI * 2,
        speed: range(this.rng, 0.2, 0.7),
      });
    }
    this.events = EVENT_WAVE;
  }

  get mult() {
    return Math.min(1 + Math.floor(this.combo / COMBO_STEP), COMBO_MAX_MULT);
  }

  get waveQuota() {
    return WAVES.quotaBase + (this.wave - 1) * WAVES.quotaPerWave;
  }

  get moteInterval() {
    return Math.max(
      WAVES.spawnIntervalMin,
      WAVES.spawnIntervalStart - (this.wave - 1) * 0.11,
    );
  }

  get gloomInterval() {
    return Math.max(
      WAVES.gloomIntervalMin,
      WAVES.gloomIntervalStart - (this.wave - 1) * 0.22,
    );
  }

  _spawnMote() {
    const golden = chance(this.rng, MOTE.goldenChance);
    this.motes.push({
      x: range(this.rng, 30, FIELD.width - 30),
      y: -16,
      vx: 0,
      vy: MOTE.baseFall + (this.wave - 1) * MOTE.fallPerWave + range(this.rng, -14, 26),
      swayPhase: this.rng() * Math.PI * 2,
      swayAmp: range(this.rng, 8, MOTE.sway),
      golden,
      radius: golden ? 11 : MOTE.radius,
      spin: range(this.rng, -1.4, 1.4),
    });
  }

  _spawnGloom() {
    const roll = this.rng();
    let kind = 'drifter';
    if (this.wave >= WAVES.splitterFromWave && roll < 0.22) kind = 'splitter';
    else if (this.wave >= WAVES.darterFromWave && roll < 0.55) kind = 'darter';
    this.glooms.push({
      x: range(this.rng, 40, FIELD.width - 40),
      y: -20,
      vx: 0,
      vy: GLOOM.baseFall + (this.wave - 1) * GLOOM.fallPerWave + range(this.rng, -10, 30),
      kind,
      radius: kind === 'splitter' ? 20 : GLOOM.radius,
      split: false,
      seed: this.rng() * Math.PI * 2,
      wobble: range(this.rng, 0.6, 1.4),
    });
  }

  _burstParticles(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = this.rng() * Math.PI * 2;
      const s = range(this.rng, speed * 0.3, speed);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 30,
        life: range(this.rng, 0.35, 0.8),
        maxLife: 0.8,
        size: range(this.rng, 2, 5),
        color,
        kind: 'spark',
      });
    }
  }

  _floater(x, y, text, color, size) {
    this.floaters.push({ x, y, text, color, size: size || 15, life: 1.1, maxLife: 1.1 });
  }

  _catchMote(mote) {
    const golden = mote.golden;
    this.combo += 1;
    this.caughtTotal += 1;
    this.caughtThisWave += 1;
    const points = (golden ? MOTE.goldenValue : MOTE.value) * this.mult;
    this.score += points;
    this.bestMult = Math.max(this.bestMult, this.mult);
    this.charge = Math.min(NOVA.chargeMax, this.charge + (golden ? MOTE.goldenCharge : MOTE.chargePerCatch));
    this._burstParticles(mote.x, mote.y, golden ? '#ffe9a8' : '#ffd76a', golden ? 22 : 12, 170);
    this._floater(mote.x, mote.y - 14, `+${points}`, golden ? '#ffe9a8' : '#ffd76a', golden ? 19 : 15);
    this.events |= golden ? EVENT_GOLDEN : EVENT_CAUGHT;
    if (this.charge === NOVA.chargeMax) {
      this._floater(FIELD.width / 2, 128, 'NOVA READY — SPACE!', '#ffe9a8', 17);
    }
    if (this.caughtThisWave >= this.waveQuota) this._nextWave();
  }

  _nextWave() {
    this.wave += 1;
    this.caughtThisWave = 0;
    this.banner = {
      text: `WAVE ${this.wave}`,
      sub: this.wave >= WAVES.splitterFromWave
        ? 'Splitters divide — burst them early'
        : this.wave >= WAVES.darterFromWave
          ? 'Darters zigzag — watch the weave'
          : 'The tide quickens',
      t: WAVES.bannerSeconds,
    };
    this.events |= EVENT_WAVE;
  }

  _hurtGloom(gloom) {
    this.lives -= 1;
    this.combo = 0;
    this.player.invuln = PLAYER.invulnerableSeconds;
    this.shake = 0.45;
    this.flash = 0.5;
    this._burstParticles(this.player.x, this.player.y, '#ff5d73', 26, 260);
    this._floater(this.player.x, this.player.y - 30, 'THE GLOOM CAUGHT YOU', '#ff8fa3', 16);
    this.causeOfDeath = 'A gloom caught your wisp.';
    // Knock the wisp away from the blow so the next hit is the player's fault, not the game's.
    const dx = this.player.x - gloom.x;
    const dy = this.player.y - gloom.y;
    const len = Math.hypot(dx, dy) || 1;
    this.player.vx = (dx / len) * 380;
    this.player.vy = (dy / len) * 380 - 60;
    this.events |= EVENT_HURT;
    if (this.lives <= 0) {
      this.over = true;
      this.floaters = []; // a clean game-over screen, no stray callouts
      if (this.score > this.best) {
        this.best = this.score;
        this.saveBest();
      }
      this.events |= EVENT_OVER;
    }
  }

  _nova() {
    if (this.charge < NOVA.chargeMax) return;
    this.charge = 0;
    this.events |= EVENT_NOVA;
    this.shake = 0.3;
    this.particles.push({
      x: this.player.x, y: this.player.y, vx: 0, vy: 0,
      life: 0.55, maxLife: 0.55, size: NOVA.radius, color: '#ffe9a8', kind: 'ring',
    });
    let kills = 0;
    for (const gloom of this.glooms) {
      const d = Math.hypot(gloom.x - this.player.x, gloom.y - this.player.y);
      if (d <= NOVA.radius + gloom.radius) {
        gloom.dead = true;
        kills += 1;
        this.score += GLOOM.novaValue * this.mult;
        this._burstParticles(gloom.x, gloom.y, '#c9b8ff', 14, 200);
        this._floater(gloom.x, gloom.y - 10, `+${GLOOM.novaValue * this.mult}`, '#c9b8ff', 15);
      }
    }
    if (kills > 0) this._floater(this.player.x, this.player.y - 52, `NOVA! ${kills} GLOOM SHATTERED`, '#ffe9a8', 18);
  }

  /** Advance the world one step. `intent` is {ax, ay, pointer, nova}. Returns the event bitmask. */
  step(dt, intent) {
    this.events = 0;
    if (this.over) {
      this._stepCosmetics(dt);
      return this.events;
    }
    this.time += dt;
    this.wind = Math.sin(this.time * 0.32) * Math.min(26, 8 + this.wave * 3);

    // --- player steering: keys, or the pointer when it recently moved ---
    const p = this.player;
    let ax = intent.ax * PLAYER.accel;
    let ay = intent.ay * PLAYER.accel;
    if ((ax === 0 && ay === 0) && intent.pointer.active) {
      const dx = intent.pointer.x - p.x;
      const dy = intent.pointer.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 10) {
        ax = (dx / d) * PLAYER.accel;
        ay = (dy / d) * PLAYER.accel;
      }
    }
    p.vx += ax * dt;
    p.vy += ay * dt;
    const drag = Math.exp(-PLAYER.drag * dt);
    p.vx *= drag;
    p.vy *= drag;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > PLAYER.maxSpeed) {
      p.vx = (p.vx / speed) * PLAYER.maxSpeed;
      p.vy = (p.vy / speed) * PLAYER.maxSpeed;
    }
    p.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, p.x + p.vx * dt));
    p.y = Math.min(FIELD.height - PLAYER.radius, Math.max(PLAYER.radius + 46, p.y + p.vy * dt));
    p.invuln = Math.max(0, p.invuln - dt);
    p.trail.unshift({ x: p.x, y: p.y });
    if (p.trail.length > 14) p.trail.pop();

    if (intent.nova) this._nova();

    // --- spawns ---
    this.moteTimer -= dt;
    if (this.moteTimer <= 0) {
      this._spawnMote();
      this.moteTimer = this.moteInterval * (0.75 + this.rng() * 0.5);
    }
    this.gloomTimer -= dt;
    if (this.gloomTimer <= 0) {
      this._spawnGloom();
      this.gloomTimer = this.gloomInterval * (0.8 + this.rng() * 0.4);
    }

    // --- motes: fall, sway with the wind, get caught or fade on the ground ---
    for (const mote of this.motes) {
      mote.y += mote.vy * dt;
      mote.swayPhase += dt * 2;
      mote.x += (Math.sin(mote.swayPhase) * mote.swayAmp + this.wind) * dt;
      mote.x = Math.min(FIELD.width - 8, Math.max(8, mote.x));
      const d = Math.hypot(mote.x - p.x, mote.y - p.y);
      if (d < PLAYER.radius + mote.radius + MOTE.catchBonus) {
        mote.dead = true;
        this._catchMote(mote);
      } else if (mote.y > FIELD.height + 14) {
        mote.dead = true;
        if (this.combo > 0) {
          this._floater(mote.x, FIELD.height - 24, 'a light faded… combo lost', '#9aa3c7', 13);
        }
        this.combo = 0;
      }
    }
    this.motes = this.motes.filter((m) => !m.dead);

    // --- gloom: drift down, darters weave, splitters divide at mid-screen ---
    for (const gloom of this.glooms) {
      gloom.y += gloom.vy * dt;
      if (gloom.kind === 'darter') {
        gloom.x += Math.sin(this.time * 5 * gloom.wobble + gloom.seed) * 130 * dt + this.wind * 0.4 * dt;
      } else {
        gloom.x += this.wind * 0.3 * dt;
      }
      gloom.x = Math.min(FIELD.width - 10, Math.max(10, gloom.x));
      if (gloom.kind === 'splitter' && !gloom.split && gloom.y > FIELD.height * 0.5) {
        gloom.split = true;
        for (const side of [-1, 1]) {
          this.glooms.push({
            x: gloom.x + side * 26, y: gloom.y, vx: 0,
            vy: gloom.vy * 1.25, kind: 'drifter', radius: 11,
            split: true, seed: this.rng() * Math.PI * 2, wobble: 1,
          });
        }
        this._floater(gloom.x, gloom.y - 18, 'it splits!', '#ff8fa3', 13);
      }
      if (gloom.y > FIELD.height + 24) {
        gloom.dead = true;
        continue;
      }
      if (p.invuln <= 0) {
        const d = Math.hypot(gloom.x - p.x, gloom.y - p.y);
        if (d < PLAYER.radius + gloom.radius - 4) {
          gloom.dead = true;
          this._hurtGloom(gloom);
        }
      }
    }
    this.glooms = this.glooms.filter((g) => !g.dead);

    this._stepCosmetics(dt);
    return this.events;
  }

  _stepCosmetics(dt) {
    if (this.banner.t > 0) this.banner.t -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.4);
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 60 * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    for (const f of this.floaters) {
      f.y -= 34 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    for (const fly of this.fireflies) {
      fly.phase += dt * fly.speed;
      fly.x += Math.sin(fly.phase * 0.7) * 12 * dt;
      fly.y += Math.cos(fly.phase * 0.5) * 9 * dt;
    }
  }
}

// Lumen Tide — everything the eye sees.
// One job: paint the world on the canvas. It reads the world's state and the
// screen the game is on (title, play, game over) and draws the night sky, the
// aurora, the wisp, the motes, the gloom, the particles — and the HUD the
// rules demand: score at the top, lives in a corner, the wave number, and a
// game over that shows the final score.
import { FIELD, COLORS, NOVA, LIVES_START } from './config.js';
import { mulberry32, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.ox = 0;
    this.oy = 0;
    this.dpr = 1;
    const rng = mulberry32(99);
    this.stars = [];
    for (let i = 0; i < 110; i += 1) {
      this.stars.push({
        x: rng() * FIELD.width,
        y: rng() * FIELD.height * 0.62,
        r: range(rng, 0.6, 1.9),
        phase: rng() * Math.PI * 2,
        speed: range(rng, 0.4, 1.6),
      });
    }
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.scale = Math.min(w / FIELD.width, h / FIELD.height);
    this.ox = (w - FIELD.width * this.scale) / 2;
    this.oy = (h - FIELD.height * this.scale) / 2;
  }

  /** Window (CSS) pixels of the pointer into the field's own coordinates. */
  toField(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.ox) / this.scale,
      y: (clientY - rect.top - this.oy) / this.scale,
    };
  }

  draw(world, screen, time, paused) {
    const ctx = this.ctx;
    const W = this.canvas.width / this.dpr;
    const H = this.canvas.height / this.dpr;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(this.ox, this.oy);
    ctx.scale(this.scale, this.scale);
    if (world.shake > 0) {
      const s = world.shake * 14;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    this._drawSky(ctx, time);
    this._drawFireflies(ctx, world, time);
    this._drawMotes(ctx, world, time);
    this._drawGlooms(ctx, world, time);
    this._drawPlayer(ctx, world, time, screen);
    this._drawParticles(ctx, world);
    this._drawFloaters(ctx, world);
    if (screen === SCREEN_PLAY || screen === SCREEN_OVER) this._drawHud(ctx, world);
    if (world.banner.t > 0 && screen === SCREEN_PLAY) this._drawBanner(ctx, world);
    if (screen === SCREEN_TITLE) this._drawTitle(ctx, world, time);
    if (screen === SCREEN_OVER) this._drawGameOver(ctx, world, time);
    if (paused) this._drawPaused(ctx);
    ctx.restore();

    // Hurt flash: a red vignette over the whole field.
    if (world.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 90, ${world.flash * 0.22})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  _drawSky(ctx, time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, COLORS.skyTop);
    g.addColorStop(0.55, COLORS.skyMid);
    g.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);

    for (const s of this.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(time * s.speed + s.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Three slow aurora ribbons across the upper sky.
    const ribbons = [
      { y: 52, amp: 26, color: COLORS.auroraA, speed: 0.21, phase: 0 },
      { y: 96, amp: 34, color: COLORS.auroraB, speed: 0.14, phase: 2.1 },
      { y: 140, amp: 22, color: COLORS.auroraC, speed: 0.3, phase: 4.4 },
    ];
    for (const r of ribbons) {
      ctx.beginPath();
      ctx.moveTo(-20, r.y + Math.sin(time * r.speed + r.phase) * r.amp);
      for (let x = 0; x <= FIELD.width + 20; x += 48) {
        ctx.lineTo(x, r.y + Math.sin(x * 0.006 + time * r.speed + r.phase) * r.amp);
      }
      ctx.lineTo(FIELD.width + 20, r.y + 60);
      ctx.lineTo(-20, r.y + 60);
      ctx.closePath();
      ctx.fillStyle = r.color;
      ctx.fill();
    }

    // Distant hills, two silhouettes along the bottom.
    ctx.fillStyle = COLORS.hillFar;
    ctx.beginPath();
    ctx.moveTo(-20, FIELD.height);
    for (let x = -20; x <= FIELD.width + 20; x += 40) {
      ctx.lineTo(x, FIELD.height - 66 - Math.sin(x * 0.008 + 1.2) * 22);
    }
    ctx.lineTo(FIELD.width + 20, FIELD.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.hillNear;
    ctx.beginPath();
    ctx.moveTo(-20, FIELD.height);
    for (let x = -20; x <= FIELD.width + 20; x += 40) {
      ctx.lineTo(x, FIELD.height - 30 - Math.sin(x * 0.012 + 4.0) * 14);
    }
    ctx.lineTo(FIELD.width + 20, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }

  _drawFireflies(ctx, world, time) {
    for (const f of world.fireflies) {
      const a = 0.25 + 0.55 * Math.abs(Math.sin(f.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    void time;
  }

  _drawMotes(ctx, world, time) {
    for (const m of world.motes) {
      const pulse = 1 + Math.sin(time * 5 + m.swayPhase) * 0.12;
      const r = m.radius * pulse;
      const glow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, r * 3.2);
      glow.addColorStop(0, m.golden ? 'rgba(255, 233, 168, 0.55)' : 'rgba(255, 215, 106, 0.45)');
      glow.addColorStop(1, 'rgba(255, 215, 106, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(m.x, m.y, r * 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m.golden ? COLORS.golden : COLORS.mote;
      ctx.beginPath();
      ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.moteCore;
      ctx.beginPath();
      ctx.arc(m.x - r * 0.25, m.y - r * 0.25, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      if (m.golden) {
        ctx.strokeStyle = 'rgba(255, 233, 168, 0.9)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(m.x, m.y, r + 5 + Math.sin(time * 6) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  _drawGlooms(ctx, world, time) {
    for (const g of world.glooms) {
      const wob = 1 + Math.sin(time * 3 + g.seed) * 0.07;
      const r = g.radius * wob;
      const glow = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, r * 2.6);
      glow.addColorStop(0, 'rgba(120, 60, 160, 0.35)');
      glow.addColorStop(1, 'rgba(120, 60, 160, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(g.x, g.y, r * 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.gloom;
      ctx.beginPath();
      ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COLORS.gloomRim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
      ctx.stroke();
      if (g.kind === 'splitter') {
        ctx.strokeStyle = 'rgba(255, 143, 163, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(g.x - r * 0.5, g.y - r * 0.6);
        ctx.lineTo(g.x + r * 0.1, g.y);
        ctx.lineTo(g.x - r * 0.3, g.y + r * 0.6);
        ctx.stroke();
      }
      // Two eyes, always looking down at the wisp.
      ctx.fillStyle = COLORS.gloomEye;
      const look = Math.max(-3, Math.min(3, (world.player.x - g.x) * 0.02));
      ctx.beginPath();
      ctx.arc(g.x - r * 0.36 + look, g.y - r * 0.12, r * 0.16, 0, Math.PI * 2);
      ctx.arc(g.x + r * 0.36 + look, g.y - r * 0.12, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawPlayer(ctx, world, time, screen) {
    const p = world.player;
    if (screen === SCREEN_OVER) return;
    const blink = p.invuln > 0 && Math.floor(time * 14) % 2 === 0;
    if (blink) return;

    // Trail of fading light.
    for (let i = p.trail.length - 1; i >= 0; i -= 1) {
      const t = p.trail[i];
      const a = (1 - i / p.trail.length) * 0.28;
      ctx.globalAlpha = a;
      ctx.fillStyle = COLORS.playerGlow;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 9 * (1 - i / p.trail.length) + 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Warm halo.
    const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 64);
    halo.addColorStop(0, 'rgba(255, 179, 71, 0.5)');
    halo.addColorStop(0.5, 'rgba(255, 179, 71, 0.14)');
    halo.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 64, 0, Math.PI * 2);
    ctx.fill();

    // Lantern body.
    ctx.fillStyle = '#3a2a18';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 17, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4a22';
    ctx.fillRect(p.x - 17, p.y - 6, 34, 4);
    ctx.fillRect(p.x - 17, p.y + 8, 34, 4);
    // The flame inside, flickering.
    const flick = 1 + Math.sin(time * 11) * 0.12 + Math.sin(time * 23) * 0.06;
    const flame = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 13 * flick);
    flame.addColorStop(0, COLORS.playerCore);
    flame.addColorStop(0.6, COLORS.flame);
    flame.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13 * flick, 0, Math.PI * 2);
    ctx.fill();
    // Little handle on top.
    ctx.strokeStyle = '#c9a35a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 20, 7, Math.PI, 0);
    ctx.stroke();
  }

  _drawParticles(ctx, world) {
    for (const pt of world.particles) {
      if (pt.kind === 'ring') {
        const a = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = a;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 5 * a + 1;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1 - a * 0.55), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawFloaters(ctx, world) {
    ctx.textAlign = 'center';
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life / (f.maxLife * 0.6)));
      ctx.font = `bold ${f.size}px system-ui, sans-serif`;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  _drawFlame(ctx, x, y, lit, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (!lit) {
      ctx.strokeStyle = COLORS.flameLost;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.quadraticCurveTo(-7, 0, 0, -9);
      ctx.quadraticCurveTo(7, 0, 0, 8);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 11);
    g.addColorStop(0, '#fff3c4');
    g.addColorStop(0.6, COLORS.flame);
    g.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.quadraticCurveTo(-8, 1, -3, -6);
    ctx.quadraticCurveTo(0, -12, 3, -6);
    ctx.quadraticCurveTo(8, 1, 0, 9);
    ctx.fill();
    ctx.restore();
  }

  _drawHud(ctx, world) {
    ctx.textBaseline = 'alphabetic';
    // Lives: lantern flames, top left.
    ctx.textAlign = 'left';
    for (let i = 0; i < LIVES_START; i += 1) {
      this._drawFlame(ctx, 30 + i * 30, 30, i < world.lives, 1);
    }
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('LIVES', 22, 56);

    // Score: big, top centre.
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('SCORE', FIELD.width / 2, 24);
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hud;
    ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 56);
    if (world.mult > 1) {
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillStyle = COLORS.mote;
      ctx.fillText(`×${world.mult} COMBO  ·  ${world.combo} IN A ROW`, FIELD.width / 2, 78);
    } else if (world.combo > 0) {
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillStyle = COLORS.hudDim;
      ctx.fillText(`${world.combo} IN A ROW`, FIELD.width / 2, 78);
    }

    // Nova charge bar, under the score.
    const barW = 150;
    const barX = FIELD.width / 2 - barW / 2;
    const barY = 88;
    const ready = world.charge >= NOVA.chargeMax;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(barX, barY, barW, 8);
    ctx.fillStyle = ready ? COLORS.nova : '#c9a35a';
    ctx.fillRect(barX, barY, barW * (world.charge / NOVA.chargeMax), 8);
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = ready ? COLORS.nova : COLORS.hudDim;
    ctx.fillText(ready ? 'NOVA READY — PRESS SPACE' : `NOVA ${world.charge}/${NOVA.chargeMax}`, FIELD.width / 2, barY + 22);

    // Wave: top right.
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('WAVE', FIELD.width - 22, 24);
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hud;
    ctx.fillText(String(world.wave), FIELD.width - 22, 54);
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(`${world.caughtThisWave}/${world.waveQuota} LIGHTS`, FIELD.width - 22, 76);
  }

  _drawBanner(ctx, world) {
    const a = Math.min(1, world.banner.t / 0.5, (2.4 - world.banner.t) / 0.3 + 0.2);
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hud;
    ctx.shadowColor = 'rgba(255, 215, 106, 0.8)';
    ctx.shadowBlur = 24;
    ctx.fillText(world.banner.text, FIELD.width / 2, FIELD.height / 2 - 60);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(world.banner.sub, FIELD.width / 2, FIELD.height / 2 - 30);
    ctx.globalAlpha = 1;
  }

  _drawTitle(ctx, world, time) {
    ctx.fillStyle = 'rgba(5, 7, 15, 0.45)';
    ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
    ctx.textAlign = 'center';
    const bob = Math.sin(time * 1.4) * 5;
    ctx.font = 'bold 74px system-ui, sans-serif';
    ctx.fillStyle = '#fff3c4';
    ctx.shadowColor = 'rgba(255, 179, 71, 0.9)';
    ctx.shadowBlur = 34;
    ctx.fillText('LUMEN TIDE', FIELD.width / 2, 196 + bob);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hud;
    ctx.fillText('Catch the falling light. Outrun the gloom.', FIELD.width / 2, 238 + bob);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('Every light you catch feeds your lantern. Fill it, then press SPACE', FIELD.width / 2, 268 + bob);
    ctx.fillText('to burst the gloom apart — but a spent lantern leaves you bare.', FIELD.width / 2, 290 + bob);

    const pulse = 0.65 + Math.sin(time * 3.2) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = COLORS.mote;
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY', FIELD.width / 2, 352 + bob);
    ctx.globalAlpha = 1;

    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('WASD / ARROWS or MOUSE to fly  ·  SPACE nova  ·  P pause  ·  M mute', FIELD.width / 2, 402 + bob);
    if (world.best > 0) {
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillStyle = COLORS.hud;
      ctx.fillText(`BEST  ${world.best.toLocaleString('en-US')}`, FIELD.width / 2, 440 + bob);
    }
  }

  _drawGameOver(ctx, world, time) {
    ctx.fillStyle = 'rgba(5, 7, 15, 0.62)';
    ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillStyle = '#ff8fa3';
    ctx.shadowColor = 'rgba(255, 77, 109, 0.7)';
    ctx.shadowBlur = 26;
    ctx.fillText('THE LIGHT FADES', FIELD.width / 2, 168);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(world.causeOfDeath || 'The tide went dark.', FIELD.width / 2, 200);

    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 252);
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hud;
    ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 316);
    const isBest = world.score > 0 && world.score >= world.best;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillStyle = isBest ? COLORS.mote : COLORS.hudDim;
    ctx.fillText(isBest ? '★ NEW BEST ★' : `BEST  ${world.best.toLocaleString('en-US')}`, FIELD.width / 2, 350);

    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText(`Reached wave ${world.wave}  ·  best combo ×${world.bestMult || 1}  ·  ${world.caughtTotal} lights caught`, FIELD.width / 2, 392);

    const pulse = 0.65 + Math.sin(time * 3.2) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillStyle = COLORS.mote;
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', FIELD.width / 2, 452);
    ctx.globalAlpha = 1;
  }

  _drawPaused(ctx) {
    ctx.fillStyle = 'rgba(5, 7, 15, 0.55)';
    ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hud;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 8);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = COLORS.hudDim;
    ctx.fillText('Press P to carry on', FIELD.width / 2, FIELD.height / 2 + 24);
  }
}

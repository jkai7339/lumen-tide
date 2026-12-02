// Lumen Tide — boot, the frame loop and the screen state machine.
// One job: glue. It owns the canvas, the input, the sounds and the world,
// moves between title / play / game-over, and hands each frame to the
// renderer. The rules live in world.js, the pictures in render.js.
import { FIELD } from './config.js';
import { World, EVENT_CAUGHT, EVENT_GOLDEN, EVENT_NOVA, EVENT_HURT, EVENT_WAVE, EVENT_OVER } from './world.js';
import { Renderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sounds = new SoundBank();
const world = new World();

let screen = SCREEN_TITLE;
let paused = false;
let lastTime = performance.now();
let accumulator = 0;
let seed = (Math.random() * 0xffffffff) >>> 0;

// A staged screenshot scene (?shot=start|play|end&seed=N) plays the real
// world forward once, then holds the frame still for the camera.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
let shotMode = false;
if (shotName) {
  shotMode = true;
  const seedParam = Number(params.get('seed'));
  if (Number.isFinite(seedParam)) seed = seedParam >>> 0;
  screen = stageShot(shotName, world, seed);
  // The staged world already ran; freeze it so the screenshot is stable.
  window.__shotReady = true;
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  sounds.unlock();
  sounds.startPad();
  world.reset((seed = (seed + 1) >>> 0));
  screen = SCREEN_PLAY;
  paused = false;
  setStatus('Playing Lumen Tide. Catch the falling light, dodge the gloom.');
}

function backToTitle() {
  world.reset(seed);
  screen = SCREEN_TITLE;
  setStatus('Lumen Tide. Press Enter or click to play.');
}

function handleEvents(events) {
  if (events & EVENT_CAUGHT) sounds.catch(world.combo);
  if (events & EVENT_GOLDEN) sounds.golden();
  if (events & EVENT_NOVA) sounds.nova();
  if (events & EVENT_HURT) sounds.hurt();
  if (events & EVENT_WAVE) sounds.waveStart();
  if (events & EVENT_OVER) {
    sounds.gameOver();
    screen = SCREEN_OVER;
    setStatus(`Game over. Final score ${world.score}. Press R to play again.`);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  if (dt > 0.25) dt = 0.25;

  // --- one-shot keys, whatever the screen ---
  if (input.wasPressed('KeyM')) {
    const muted = sounds.toggleMute();
    setStatus(muted ? 'Sound muted.' : 'Sound on.');
  }

  if (!shotMode) {
    if (screen === SCREEN_TITLE) {
      if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasPressed('PointerDown')) {
        startGame();
      }
    } else if (screen === SCREEN_OVER) {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasPressed('PointerDown')) {
        startGame();
      } else if (input.wasPressed('Escape')) {
        backToTitle();
      }
    } else if (screen === SCREEN_PLAY) {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
        paused = !paused;
        setStatus(paused ? 'Paused. Press P to carry on.' : 'Playing Lumen Tide.');
      }
      if (input.wasPressed('KeyR')) startGame();
    }
    if (input.wasPressed('Space') || input.wasPressed('KeyM')) sounds.unlock();
    if (input.wasPressed('PointerDown')) sounds.unlock();
  }

  if (screen === SCREEN_PLAY && !paused && !shotMode) {
    const axis = input.axis();
    let pointer = { active: false, x: 0, y: 0 };
    if (input.pointerActive()) {
      const field = renderer.toField(input.pointer.x, input.pointer.y);
      pointer = { active: true, x: field.x, y: field.y };
    }
    accumulator += dt;
    let guard = 0;
    while (accumulator >= STEP && guard < 5) {
      const events = world.step(STEP, {
        ax: axis.x,
        ay: axis.y,
        pointer,
        nova: input.wasPressed('Space'),
      });
      handleEvents(events);
      accumulator -= STEP;
      guard += 1;
    }
    if (guard >= 5) accumulator = 0;
  } else if (screen === SCREEN_TITLE && !shotMode) {
    // Attract mode: the world drifts gently behind the title. The wisp
    // cannot be hurt here — it is scenery until the player starts.
    world.player.invuln = 2;
    accumulator += dt;
    let guard = 0;
    while (accumulator >= STEP && guard < 5) {
      world.step(STEP, { ax: 0, ay: 0, pointer: { active: false, x: 0, y: 0 }, nova: false });
      accumulator -= STEP;
      guard += 1;
    }
    if (guard >= 5) accumulator = 0;
  }

  renderer.draw(world, screen, now / 1000, paused);
  input.consume();
}

window.addEventListener('resize', () => renderer.resize());
setStatus('Lumen Tide. Press Enter or click to play.');

// A small handle for play-testing: the state a test reads, nothing more.
window.__lumen = {
  get screen() {
    return screen;
  },
  get paused() {
    return paused;
  },
  world,
  startGame,
  backToTitle,
};

requestAnimationFrame(frame);
void FIELD;

// Boot for LUMEN DRIFT: read the URL, build the engine, start the loop.
// Normal play: `game/index.html` (optionally `?seed=123`).
// Screenshots: `?shot=start|play|end&seed=1` renders one frozen frame.

import { Engine } from './engine.js';
import { SHOT_SEED } from './config.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = params.get('seed') ?? String(SHOT_SEED);

const engine = new Engine(canvas, shot ? `shot-${shot}-${seed}` : seed);

if (shot === 'start' || shot === 'play' || shot === 'end') {
  engine.takeShot(shot);
}
engine.start();
// The title screen is also the first frame: paint it at once so the page
// never flashes blank while the first frame is scheduled.
engine.renderer.draw(engine.ctx, engine.world, engine.phase, engine.ui);

// Expose the engine for debugging from the console; the game never needs it.
window.__lumen = engine;

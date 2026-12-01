// LANTERNFALL — main.js
// Bootstrap: wires the canvas, the input, the game, the renderer and the
// HUD together and runs the frame loop. It also carries the screenshot
// modes the maker uses to photograph the game: ?shot=menu, ?shot=play
// and ?shot=gameover stage a real scene out of the game's own state and
// let the loop run, so every screenshot is a true render of this code.

import { VIEW } from './config.js';
import { Game, STATE } from './game.js';
import { InputManager } from './input.js';
import { Renderer } from './render.js';
import { Hud } from './hud.js';
import { makeEnemy, makeEmber, makePowerUp } from './entities.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new InputManager(canvas);
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261201);
const game = new Game(input, seed);
const renderer = new Renderer(canvas);
const hud = new Hud();

function stageMenuShot() {
  game.state = STATE.MENU;
  game.best = 12450;
}

function stagePlayShot() {
  const wave = Number(params.get('wave') || 3);
  game.startGame();
  game.wave = wave;
  game.score = Number(params.get('score') || 4870);
  game.best = 12450;
  game.combo = 6;
  game.comboTimer = 3.2;
  game.state = STATE.PLAYING;
  game.director.wave = wave;
  // A busy mid-wave tableau, staged from the game's own factories.
  const kinds = ['cinderling', 'wisp', 'ashmoth', 'gloombat', 'cinderling', 'wisp', 'magmabrute', 'ashmoth', 'cinderling', 'gloombat'];
  kinds.forEach((kind, i) => {
    const enemy = makeEnemy(kind, 110 + (i % 5) * 180 + (i % 2) * 40, 90 + Math.floor(i / 5) * 130 + (i % 3) * 30, wave, game.rng);
    game.enemies.push(enemy);
  });
  game.embers.push(makeEmber(300, 300, game.rng));
  game.embers.push(makeEmber(620, 260, game.rng));
  game.embers.push(makeEmber(480, 360, game.rng));
  // Slow the staged embers down: the screenshot is taken a moment after
  // load, and a fast ember reaching the ground would break the combo
  // (and print COMBO LOST) before the photo is taken.
  for (const ember of game.embers) ember.vy = 55;
  game.powerUps.push(makePowerUp('triple', 700, 300));
  game.player.x = 430;
  game.player.aimAngle = -Math.PI / 2 + 0.35;
  // A few bullets already in flight, staged low so they are still on
  // screen when the photo is taken a fraction of a second after load.
  game.bullets.push({ x: 470, y: 570, vx: 180, vy: -700, radius: 5, age: 0 });
  game.bullets.push({ x: 500, y: 590, vx: 320, vy: -640, radius: 5, age: 0 });
  game.bullets.push({ x: 440, y: 560, vx: -60, vy: -720, radius: 5, age: 0 });
  // Enemies keep falling while the screenshot is taken.
  game.director.queue = [];
  game.director.active = false;
}

function stageGameOverShot() {
  game.startGame();
  game.score = Number(params.get('score') || 18420);
  game.wave = Number(params.get('wave') || 7);
  game.kills = 86;
  game.embersCaught = 41;
  game.lives = 0;
  game._gameOver('The ember creatures overran the lantern.');
  game.enemies = [];
  game.embers = [];
}

const shot = params.get('shot');
if (shot === 'menu') stageMenuShot();
else if (shot === 'play') stagePlayShot();
else if (shot === 'gameover') stageGameOverShot();

// A handle for automated play-testing: the tests drive this object and
// read its state back. It is part of the shipped game, harmless in play.
window.__lanternfall = game;

// The frame loop: fixed-dt updates, capped so a backgrounded tab never
// jumps the simulation forward in one huge step.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  game.update(dt);
  renderer.render(game);
  hud.draw(game, ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Keep the canvas crisp on high-density displays.
function fitCanvas() {
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW.width * scale;
  canvas.height = VIEW.height * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}
fitCanvas();

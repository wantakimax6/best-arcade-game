// LANTERNFALL — waves.js
// The wave director: it decides what each wave throws at the keeper and
// when. Waves escalate in count, speed and mix, and each wave has a
// signature pattern so the player can read what is coming: a scattered
// rain, a marching line, a swooping arc, a wisp swarm, a brute escort.
// The director only produces spawn orders; the game turns them into
// enemies, so spawning and gameplay stay separate.

import { ARENA, WAVES } from './config.js';
import { makeRng } from './config.js';

const PATTERNS = ['rain', 'line', 'arc', 'swarm', 'escort', 'spiral'];

export class WaveDirector {
  constructor(seed) {
    this.rng = makeRng(seed || 20261201);
    this.wave = 0;
    this.queue = [];
    this.spawnTimer = 0;
    this.active = false;
  }

  patternForWave(wave) {
    if (wave === 1) return 'rain';
    if (wave === 2) return 'line';
    if (wave === 3) return 'arc';
    if (wave === 4) return 'swarm';
    if (wave === 5) return 'escort';
    return PATTERNS[(wave - 1) % PATTERNS.length];
  }

  patternName(pattern) {
    switch (pattern) {
      case 'rain': return 'EMBER RAIN';
      case 'line': return 'THE MARCHING LINE';
      case 'arc': return 'THE CRESCENT SWOOP';
      case 'swarm': return 'THE WISP SWARM';
      case 'escort': return 'BRUTE ESCORT';
      case 'spiral': return 'THE SPIRAL DESCENT';
      default: return 'THE STORM GATHERS';
    }
  }

  startWave(wave) {
    this.wave = wave;
    const pattern = this.patternForWave(wave);
    const count = WAVES.baseCount + (wave - 1) * WAVES.perWave;
    const queue = [];
    const rng = this.rng;
    const xInArena = () => ARENA.leftWall + 30 + rng() * (ARENA.rightWall - ARENA.leftWall - 60);

    const pushKind = (kind, x, y) => queue.push({ kind, x, y: y ?? -30 });

    if (pattern === 'line') {
      const n = Math.min(count, 10);
      for (let i = 0; i < n; i++) pushKind(i % 3 === 0 ? 'ashmoth' : 'cinderling', 120 + i * 80, -30 - (i % 2) * 20);
      for (let i = n; i < count; i++) pushKind('cinderling', xInArena(), -30);
    } else if (pattern === 'arc') {
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        pushKind(i % 4 === 0 ? 'gloombat' : 'ashmoth', 90 + t * 780, -30 - Math.sin(t * Math.PI) * 90);
      }
    } else if (pattern === 'swarm') {
      for (let i = 0; i < count; i++) pushKind('wisp', xInArena(), -30 - (i % 5) * 26);
      if (wave >= 4) for (let i = 0; i < 2; i++) pushKind('ashmoth', xInArena(), -90);
    } else if (pattern === 'escort') {
      pushKind('magmabrute', 480, -50);
      for (let i = 0; i < count; i++) pushKind(i % 2 === 0 ? 'cinderling' : 'wisp', xInArena(), -30 - (i % 4) * 30);
      if (wave >= 8) pushKind('magmabrute', 240, -140);
    } else if (pattern === 'spiral') {
      for (let i = 0; i < count; i++) {
        const t = i / count;
        pushKind(i % 5 === 0 ? 'gloombat' : 'cinderling', 480 + Math.sin(t * Math.PI * 4) * 320, -30 - t * 160);
      }
    } else {
      // rain: scattered fall, the opening wave and the fallback.
      for (let i = 0; i < count; i++) {
        let kind = 'cinderling';
        const roll = rng();
        if (wave >= 3 && roll > 0.82) kind = 'ashmoth';
        else if (wave >= 2 && roll > 0.66) kind = 'wisp';
        pushKind(kind, xInArena(), -30);
      }
    }

    // Later waves smuggle brutes into any pattern.
    if (wave >= 7 && pattern !== 'escort') {
      queue.splice(Math.floor(queue.length / 2), 0, { kind: 'magmabrute', x: 480, y: -60 });
    }
    this.queue = queue;
    this.spawnTimer = 0.4;
    this.active = true;
    return { pattern, name: this.patternName(pattern), count: queue.length };
  }

  // Returns the next spawn order when its timer fires, else null.
  update(dt) {
    if (!this.active || this.queue.length === 0) return null;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return null;
    this.spawnTimer = WAVES.spawnGap;
    return this.queue.shift();
  }

  get done() {
    return this.active && this.queue.length === 0;
  }
}

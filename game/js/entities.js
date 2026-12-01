// LANTERNFALL — entities.js
// Factories for everything that moves: the keeper's turret, the five
// ember-creature kinds, bullets, falling embers, power-ups and particles.
// Each factory returns a plain object; the game loop owns their motion and
// the renderer owns their look. Nothing here touches the canvas.

import { ARENA, ENEMY_KINDS, PLAYER, POWERUPS } from './config.js';

export function makePlayer() {
  return {
    x: 480,
    y: ARENA.railY,
    radius: PLAYER.radius,
    aimAngle: -Math.PI / 2,
    fireCooldown: 0,
    tripleUntil: 0,
    rapidUntil: 0,
    shieldUntil: 0,
    muzzleFlash: 0,
    alive: true,
  };
}

export function makeEnemy(kind, x, y, wave, rng) {
  const def = ENEMY_KINDS[kind];
  const speedScale = 1 + (wave - 1) * 0.055;
  const hpBonus = kind === 'cinderling' && wave >= 6 ? 1 : 0;
  return {
    kind,
    x,
    y,
    vx: 0,
    vy: def.speed * speedScale * (0.9 + rng() * 0.2),
    radius: def.radius,
    hp: def.hp + hpBonus,
    maxHp: def.hp + hpBonus,
    score: def.score,
    color: def.color,
    emberChance: def.emberChance,
    seed: rng() * Math.PI * 2,
    age: 0,
    diveTimer: kind === 'gloombat' ? 1.2 + rng() * 1.2 : 0,
    diving: false,
    flash: 0,
  };
}

export function makeBullet(x, y, angle, speed) {
  return {
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 5,
    age: 0,
  };
}

export function makeEmber(x, y, rng) {
  return {
    x, y,
    vy: 95 + rng() * 40,
    sway: rng() * Math.PI * 2,
    radius: 11,
    age: 0,
    value: 25,
  };
}

export function makePowerUp(kind, x, y) {
  return {
    kind,
    x, y,
    vy: 70,
    radius: 16,
    age: 0,
    label: POWERUPS[kind].label,
    color: POWERUPS[kind].color,
  };
}

export function makeParticle(x, y, color, count, speed, life, size) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    parts.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      color,
      life: life * (0.6 + Math.random() * 0.4),
      age: 0,
      size: size * (0.6 + Math.random() * 0.8),
    });
  }
  return parts;
}

export function makeFloatText(x, y, text, color) {
  return { x, y, text, color, age: 0, life: 1.1 };
}

export function makeStarfield(count, rng) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * 960,
      y: rng() * 620,
      depth: 0.2 + rng() * 0.8,
      size: 0.6 + rng() * 1.6,
      twinkle: rng() * Math.PI * 2,
    });
  }
  return stars;
}

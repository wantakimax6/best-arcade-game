// LANTERNFALL — game.js
// The state machine and the update loop: menu, playing, wave banners,
// paused, game over. It owns the score, the combo, the lives, the
// collisions and every rule the player feels. It never draws anything;
// the renderer reads this state each frame.

import { ARENA, PLAYER, SCORING, WAVES, ENEMY_KINDS, POWERUPS } from './config.js';
import {
  makePlayer, makeEnemy, makeBullet, makeEmber, makePowerUp,
  makeParticle, makeFloatText, makeStarfield,
} from './entities.js';
import { WaveDirector } from './waves.js';
import { SoundEngine } from './audio.js';
import { makeRng } from './config.js';

export const STATE = { MENU: 'menu', PLAYING: 'playing', BANNER: 'banner', PAUSED: 'paused', GAMEOVER: 'gameover' };

export class Game {
  constructor(input, seed) {
    this.input = input;
    this.rng = makeRng(seed || 20261201);
    this.sound = new SoundEngine();
    this.stars = makeStarfield(110, this.rng);
    this.director = new WaveDirector(seed || 20261201);
    this.reset();
  }

  reset() {
    this.state = STATE.MENU;
    this.player = makePlayer();
    this.enemies = [];
    this.bullets = [];
    this.embers = [];
    this.powerUps = [];
    this.particles = [];
    this.floatTexts = [];
    this.score = 0;
    this.best = this.best || 0;
    this.lives = PLAYER.maxLives;
    this.wave = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.wavesCleared = 0;
    this.shake = 0;
    this.flash = 0;
    this.bannerText = '';
    this.bannerSub = '';
    this.bannerTimer = 0;
    this.intermissionTimer = 0;
    this.time = 0;
    this.elapsed = 0;
    this.gameOverReason = '';
    this.finalScore = 0;
    this.finalWave = 0;
    this.shieldAbsorbed = 0;
    this.embersCaught = 0;
    this.embersMissed = 0;
    this.muted = false;
  }

  startGame() {
    const best = this.best;
    this.reset();
    this.best = best;
    this.state = STATE.BANNER;
    this.wave = 1;
    const info = this.director.startWave(1);
    this.bannerText = 'WAVE 1';
    this.bannerSub = info.name;
    this.bannerTimer = 2.2;
    this.sound.waveStart();
  }

  update(dt) {
    this.time += dt;
    this.sound.updateMusic(dt, this.state === STATE.PLAYING);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.player.muzzleFlash > 0) this.player.muzzleFlash -= dt;
    this._updateParticles(dt);
    this._updateFloatTexts(dt);

    if (this.input.consumeMute()) {
      this.muted = this.sound.toggleMute();
    }

    // A click during play is a shot, not a start press: discard any start
    // edge latched while playing, or it would instantly un-pause the game
    // the next time the player pauses.
    if (this.state === STATE.PLAYING || this.state === STATE.BANNER) {
      this.input.consumeStart();
    }

    switch (this.state) {
      case STATE.MENU:
        this._updateMenu(dt);
        break;
      case STATE.BANNER:
        this._updateBanner(dt);
        break;
      case STATE.PLAYING:
        this._updatePlaying(dt);
        break;
      case STATE.PAUSED:
        if (this.input.consumePause() || this.input.consumeStart()) this.state = STATE.PLAYING;
        break;
      case STATE.GAMEOVER:
        this._updateGameOver(dt);
        break;
      default:
        break;
    }
  }

  _updateMenu(dt) {
    // The menu sky is alive: a few embers drift for atmosphere.
    if (Math.random() < dt * 2.2) {
      const ember = makeEmber(60 + Math.random() * 840, -20, this.rng);
      ember.vy = 30 + Math.random() * 30;
      this.embers.push(ember);
    }
    for (const ember of this.embers) {
      ember.age += dt;
      ember.y += ember.vy * dt;
      ember.x += Math.sin(ember.age * 2 + ember.sway) * 12 * dt;
    }
    this.embers = this.embers.filter((e) => e.y < ARENA.groundY + 40);
    if (this.input.consumeStart() || this.input.firing) {
      this.input.firing = false;
      this.sound.unlock();
      this.startGame();
    }
  }

  _updateBanner(dt) {
    this.bannerTimer -= dt;
    this._updateEnemies(dt, true);
    if (this.bannerTimer <= 0) this.state = STATE.PLAYING;
  }

  _updateGameOver(dt) {
    this._updateEnemies(dt, false);
    if (this.input.consumeRestart() || this.input.consumeStart()) {
      this.startGame();
    }
  }

  _updatePlaying(dt) {
    this.elapsed += dt;
    if (this.input.consumePause()) {
      this.state = STATE.PAUSED;
      return;
    }
    const player = this.player;

    // Movement: keys slide the keeper along the rail; touch drags it.
    if (this.input.left) player.x -= PLAYER.speed * dt;
    if (this.input.right) player.x += PLAYER.speed * dt;
    if (this.input.touchX !== null) {
      const target = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, this.input.touchX));
      player.x += (target - player.x) * Math.min(1, dt * 14);
    }
    player.x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, player.x));

    // Aim: the barrel follows the mouse, clamped to the upper half so the
    // keeper never shoots its own lantern.
    const dx = this.input.mouseX - player.x;
    const dy = this.input.mouseY - player.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      let angle = Math.atan2(dy, dx);
      angle = Math.max(-Math.PI + 0.15, Math.min(-0.15, angle));
      player.aimAngle = angle;
    }

    // Firing.
    player.fireCooldown -= dt;
    if (this.input.firing && player.fireCooldown <= 0) {
      this._fire();
    }

    // Combo decay: an uncaught ember breaks the chain after the window.
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    // Power-up timers are absolute times on the play clock (see _fire and
    // _checkPowerUpGrabs); they need no per-frame decrement here.

    // Spawning.
    const order = this.director.update(dt);
    if (order) {
      this.enemies.push(makeEnemy(order.kind, order.x, order.y, this.director.wave, this.rng));
    }

    this._updateEnemies(dt, true);
    this._updateBullets(dt);
    this._updateEmbers(dt);
    this._updatePowerUps(dt);
    this._checkBulletHits();
    this._checkLanternHits();
    // A lantern hit can end the game; never clear a wave after game over.
    if (this.state !== STATE.PLAYING) return;
    this._checkEmberCatches();
    this._checkPowerUpGrabs();

    // Wave cleared: no enemies left and the queue is empty.
    if (this.director.done && this.enemies.length === 0) {
      const bonus = SCORING.waveClearBonus + this.wave * SCORING.waveBonusPerWave;
      this.score += bonus;
      this.wavesCleared++;
      this.floatTexts.push(makeFloatText(480, 300, `WAVE CLEAR  +${bonus}`, '#ffd166'));
      this.sound.waveClear();
      this.intermissionTimer = WAVES.intermission;
      this.state = STATE.BANNER;
      this.wave++;
      const info = this.director.startWave(this.wave);
      this.bannerText = `WAVE ${this.wave}`;
      this.bannerSub = info.name;
      this.bannerTimer = WAVES.intermission;
    }
  }

  _fire() {
    const player = this.player;
    const interval = this._now() < player.rapidUntil ? PLAYER.rapidFireInterval : PLAYER.fireInterval;
    player.fireCooldown = interval;
    player.muzzleFlash = 0.06;
    const angles = this._now() < player.tripleUntil
      ? [player.aimAngle - 0.16, player.aimAngle, player.aimAngle + 0.16]
      : [player.aimAngle];
    for (const angle of angles) {
      const bx = player.x + Math.cos(angle) * 34;
      const by = player.y + Math.sin(angle) * 34;
      this.bullets.push(makeBullet(bx, by, angle, PLAYER.bulletSpeed));
    }
    this.particles.push(...makeParticle(
      player.x + Math.cos(player.aimAngle) * 36,
      player.y + Math.sin(player.aimAngle) * 36,
      '#aef7ff', 3, 120, 0.18, 2.5,
    ));
    this.sound.shoot();
  }

  _now() {
    return this.elapsed;
  }

  _updateEnemies(dt, move) {
    for (const enemy of this.enemies) {
      enemy.age += dt;
      if (enemy.flash > 0) enemy.flash -= dt;
      if (!move) continue;
      switch (enemy.kind) {
        case 'cinderling':
          enemy.y += enemy.vy * dt;
          enemy.x += Math.sin(enemy.age * 2.4 + enemy.seed) * 26 * dt;
          break;
        case 'wisp':
          enemy.y += enemy.vy * dt;
          enemy.x += Math.sin(enemy.age * 6 + enemy.seed) * 90 * dt;
          break;
        case 'ashmoth':
          enemy.y += enemy.vy * dt;
          enemy.x += Math.sin(enemy.age * 3.2 + enemy.seed) * 55 * dt;
          break;
        case 'gloombat': {
          enemy.diveTimer -= dt;
          if (enemy.diveTimer <= 0 && !enemy.diving) {
            enemy.diving = true;
            const dx = this.player.x - enemy.x;
            const dy = ARENA.groundY - enemy.y;
            const len = Math.hypot(dx, dy) || 1;
            enemy.vx = (dx / len) * 260;
            enemy.vy = (dy / len) * 260;
          }
          if (enemy.diving) {
            enemy.x += enemy.vx * dt;
            enemy.y += enemy.vy * dt;
          } else {
            enemy.y += enemy.vy * dt;
            enemy.x += Math.sin(enemy.age * 4 + enemy.seed) * 40 * dt;
          }
          break;
        }
        case 'magmabrute':
          enemy.y += enemy.vy * dt;
          enemy.x += Math.sin(enemy.age * 1.1 + enemy.seed) * 18 * dt;
          break;
        default:
          enemy.y += enemy.vy * dt;
          break;
      }
      enemy.x = Math.max(14, Math.min(946, enemy.x));
    }
  }

  _updateBullets(dt) {
    for (const bullet of this.bullets) {
      bullet.age += dt;
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
    }
    this.bullets = this.bullets.filter((b) => b.x > -20 && b.x < 980 && b.y > -20 && b.y < 740);
  }

  _updateEmbers(dt) {
    for (const ember of this.embers) {
      ember.age += dt;
      ember.y += ember.vy * dt;
      ember.x += Math.sin(ember.age * 3 + ember.sway) * 24 * dt;
    }
    // An ember that reaches the ground uncaught breaks the combo.
    const missed = this.embers.filter((e) => e.y >= ARENA.groundY + 6);
    if (missed.length > 0 && this.state === STATE.PLAYING) {
      this.embersMissed += missed.length;
      if (this.combo > 0) {
        this.combo = 0;
        this.floatTexts.push(makeFloatText(480, 560, 'COMBO LOST', '#ff5964'));
      }
    }
    this.embers = this.embers.filter((e) => e.y < ARENA.groundY + 6);
  }

  _updatePowerUps(dt) {
    for (const power of this.powerUps) {
      power.age += dt;
      power.y += power.vy * dt;
      power.x += Math.sin(power.age * 2.5) * 20 * dt;
    }
    this.powerUps = this.powerUps.filter((p) => p.y < ARENA.groundY + 20);
  }

  _updateParticles(dt) {
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
  }

  _updateFloatTexts(dt) {
    for (const t of this.floatTexts) {
      t.age += dt;
      t.y -= 34 * dt;
    }
    this.floatTexts = this.floatTexts.filter((t) => t.age < t.life);
  }

  _checkBulletHits() {
    for (const bullet of this.bullets) {
      for (const enemy of this.enemies) {
        const dx = bullet.x - enemy.x;
        const dy = bullet.y - enemy.y;
        const hitR = bullet.radius + enemy.radius;
        if (dx * dx + dy * dy > hitR * hitR) continue;
        bullet.age = 99;
        enemy.hp -= 1;
        enemy.flash = 0.09;
        this.particles.push(...makeParticle(bullet.x, bullet.y, enemy.color, 4, 160, 0.25, 2.5));
        if (enemy.hp <= 0) this._killEnemy(enemy);
        else this.sound.hit();
        break;
      }
    }
    this.bullets = this.bullets.filter((b) => b.age < 90);
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  _killEnemy(enemy) {
    this.kills++;
    const multiplier = 1 + Math.min(this.combo, SCORING.comboCap) * SCORING.comboStep;
    const gained = Math.round(enemy.score * multiplier);
    this.score += gained;
    this.floatTexts.push(makeFloatText(enemy.x, enemy.y, `+${gained}`, '#ffd166'));
    this.particles.push(...makeParticle(enemy.x, enemy.y, enemy.color, enemy.kind === 'magmabrute' ? 26 : 12, 240, 0.55, 3.5));
    if (enemy.kind === 'magmabrute') {
      this.sound.explodeBig();
      this.shake = Math.max(this.shake, 7);
      // A brute bursts into two cinderlings.
      for (const side of [-1, 1]) {
        const child = makeEnemy('cinderling', enemy.x + side * 26, enemy.y, this.director.wave, this.rng);
        child.vy *= 0.8;
        this.enemies.push(child);
      }
    } else {
      this.sound.hit();
    }
    // Embers and power-ups drop from the wreck.
    if (this.rng() < enemy.emberChance) {
      this.embers.push(makeEmber(enemy.x, enemy.y, this.rng));
    }
    const roll = this.rng();
    if (roll < POWERUPS.triple.chance) this.powerUps.push(makePowerUp('triple', enemy.x, enemy.y));
    else if (roll < POWERUPS.triple.chance + POWERUPS.rapid.chance) this.powerUps.push(makePowerUp('rapid', enemy.x, enemy.y));
    else if (roll < POWERUPS.triple.chance + POWERUPS.rapid.chance + POWERUPS.shield.chance) this.powerUps.push(makePowerUp('shield', enemy.x, enemy.y));
  }

  _checkLanternHits() {
    for (const enemy of this.enemies) {
      if (enemy.y + enemy.radius < ARENA.groundY) continue;
      enemy.hp = 0;
      this.particles.push(...makeParticle(enemy.x, ARENA.groundY, enemy.color, 18, 260, 0.6, 4));
      if (this._now() < this.player.shieldUntil) {
        // The shield burns itself out instead of a lantern flame.
        this.player.shieldUntil = 0;
        this.shieldAbsorbed++;
        this.floatTexts.push(makeFloatText(enemy.x, ARENA.groundY - 40, 'SHIELD HELD!', '#7bd389'));
        this.sound.powerUp();
      } else {
        this.lives -= 1;
        this.combo = 0;
        this.shake = 12;
        this.flash = 0.7;
        this.sound.lanternHit();
        this.floatTexts.push(makeFloatText(enemy.x, ARENA.groundY - 40, 'THE LANTERN DIMS!', '#ff5964'));
        if (this.lives <= 0) {
          this._gameOver('The ember creatures overran the lantern.');
          return;
        }
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  _checkEmberCatches() {
    const player = this.player;
    for (const ember of this.embers) {
      const dx = ember.x - player.x;
      const dy = ember.y - player.y;
      const catchR = player.radius + ember.radius + 6;
      if (dx * dx + dy * dy > catchR * catchR) continue;
      ember.y = 99999; // consumed
      this.embersCaught++;
      this.combo += 1;
      this.comboTimer = SCORING.comboWindow;
      const gained = Math.round(SCORING.emberValue * (1 + Math.min(this.combo, SCORING.comboCap) * SCORING.comboStep));
      this.score += gained;
      this.floatTexts.push(makeFloatText(ember.x, ember.y - 14, `+${gained}  x${this.combo}`, '#4de3ff'));
      this.particles.push(...makeParticle(ember.x, ember.y, '#ffd166', 6, 140, 0.35, 3));
      this.sound.emberCatch(this.combo);
    }
    this.embers = this.embers.filter((e) => e.y < 90000);
  }

  _checkPowerUpGrabs() {
    const player = this.player;
    for (const power of this.powerUps) {
      const dx = power.x - player.x;
      const dy = power.y - player.y;
      const grabR = player.radius + power.radius + 6;
      if (dx * dx + dy * dy > grabR * grabR) continue;
      power.y = 99999;
      if (power.kind === 'triple') player.tripleUntil = this._now() + PLAYER.tripleDuration;
      if (power.kind === 'rapid') player.rapidUntil = this._now() + PLAYER.rapidDuration;
      if (power.kind === 'shield') player.shieldUntil = this._now() + PLAYER.shieldDuration;
      this.floatTexts.push(makeFloatText(power.x, power.y - 18, power.label, power.color));
      this.sound.powerUp();
    }
    this.powerUps = this.powerUps.filter((p) => p.y < 90000);
  }

  _gameOver(reason) {
    this.state = STATE.GAMEOVER;
    this.gameOverReason = reason;
    this.finalScore = this.score;
    this.finalWave = this.wave;
    if (this.score > this.best) this.best = this.score;
    this.shake = 14;
    this.flash = 0.9;
    this.sound.gameOver();
  }
}

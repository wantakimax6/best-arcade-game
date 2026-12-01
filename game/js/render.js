// LANTERNFALL — render.js
// Everything the eye sees: the night sky, the aurora, the starfield, the
// ground and the lantern, every creature, the keeper's turret, bullets,
// embers, particles and floating text. Drawing is pure canvas 2D with
// radial glows; no image assets exist anywhere in the game.

import { ARENA, PALETTE, VIEW } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(game) {
    const ctx = this.ctx;
    ctx.save();
    if (game.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }
    this.drawSky(game, ctx);
    this.drawStars(game, ctx);
    this.drawAurora(game, ctx);
    this.drawGround(game, ctx);
    this.drawLantern(game, ctx);
    this.drawEmbers(game, ctx);
    this.drawPowerUps(game, ctx);
    this.drawEnemies(game, ctx);
    this.drawBullets(game, ctx);
    this.drawPlayer(game, ctx);
    this.drawParticles(game, ctx);
    this.drawFloatTexts(game, ctx);
    ctx.restore();
    if (game.flash > 0) {
      ctx.fillStyle = `rgba(255, 70, 70, ${(game.flash * 0.28).toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  drawSky(game, ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(-20, -20, VIEW.width + 40, VIEW.height + 40);
  }

  drawStars(game, ctx) {
    for (const star of game.stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(game.time * 1.4 + star.twinkle));
      ctx.globalAlpha = twinkle * star.depth;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  drawAurora(game, ctx) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    const bands = [PALETTE.auroraA, PALETTE.auroraB, PALETTE.auroraC];
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const baseY = 90 + i * 55;
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= VIEW.width; x += 48) {
        ctx.lineTo(x, baseY + Math.sin(x * 0.008 + game.time * 0.7 + i * 2.1) * 26);
      }
      ctx.lineTo(VIEW.width, baseY + 70);
      ctx.lineTo(0, baseY + 70);
      ctx.closePath();
      ctx.fillStyle = bands[i];
      ctx.fill();
    }
    ctx.restore();
  }

  drawGround(game, ctx) {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(-20, ARENA.groundY, VIEW.width + 40, VIEW.height - ARENA.groundY + 20);
    ctx.fillStyle = PALETTE.groundEdge;
    ctx.fillRect(-20, ARENA.groundY, VIEW.width + 40, 4);
    // Distant hills.
    ctx.fillStyle = '#14102e';
    ctx.beginPath();
    ctx.moveTo(-20, ARENA.groundY);
    for (let x = -20; x <= VIEW.width + 20; x += 40) {
      ctx.lineTo(x, ARENA.groundY - 14 - Math.abs(Math.sin(x * 0.01 + 2)) * 22);
    }
    ctx.lineTo(VIEW.width + 20, ARENA.groundY);
    ctx.closePath();
    ctx.fill();
    // The rail the keeper slides on.
    ctx.fillStyle = '#241d47';
    ctx.fillRect(ARENA.leftWall - 8, ARENA.railY + 26, ARENA.rightWall - ARENA.leftWall + 16, 6);
    ctx.fillStyle = PALETTE.playerTrim;
    ctx.globalAlpha = 0.5;
    ctx.fillRect(ARENA.leftWall - 8, ARENA.railY + 26, ARENA.rightWall - ARENA.leftWall + 16, 2);
    ctx.globalAlpha = 1;
  }

  drawLantern(game, ctx) {
    const cx = VIEW.width / 2;
    const cy = ARENA.groundY + 34;
    const alive = game.lives > 0;
    const pulse = 0.75 + 0.25 * Math.sin(game.time * 3);
    const glowR = alive ? 150 * pulse : 40;
    const glow = ctx.createRadialGradient(cx, cy - 10, 8, cx, cy - 10, glowR);
    glow.addColorStop(0, alive ? 'rgba(255, 196, 107, 0.55)' : 'rgba(120, 110, 140, 0.25)');
    glow.addColorStop(1, 'rgba(255, 196, 107, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - glowR, cy - 10 - glowR, glowR * 2, glowR * 2);
    // The lantern post and lamp.
    ctx.fillStyle = '#4a3566';
    ctx.fillRect(cx - 6, cy - 46, 12, 52);
    ctx.fillStyle = alive ? PALETTE.lanternGlow : '#5a5470';
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 44);
    ctx.lineTo(cx + 16, cy - 44);
    ctx.lineTo(cx + 10, cy - 66);
    ctx.lineTo(cx - 10, cy - 66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a1f45';
    ctx.fillRect(cx - 20, cy - 70, 40, 6);
    if (alive) {
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 55, 5, 8 + Math.sin(game.time * 6) * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPlayer(game, ctx) {
    const p = game.player;
    if (!p.alive) return;
    const x = p.x;
    const y = p.y;
    // Shield ring.
    if (game._now() < p.shieldUntil) {
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.2 * Math.sin(game.time * 6);
      ctx.strokeStyle = '#7bd389';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Barrel, aimed at the mouse.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.aimAngle + Math.PI / 2);
    ctx.fillStyle = '#8fa8c8';
    ctx.fillRect(-5, -40, 10, 34);
    ctx.fillStyle = PALETTE.playerTrim;
    ctx.fillRect(-5, -40, 10, 6);
    if (p.muzzleFlash > 0) {
      ctx.fillStyle = '#fff6b0';
      ctx.beginPath();
      ctx.arc(0, -44, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Turret body: a brass dome on a wheeled carriage.
    ctx.fillStyle = '#2c2350';
    ctx.beginPath();
    ctx.arc(x, y, 22, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.playerBody;
    ctx.beginPath();
    ctx.arc(x, y - 2, 16, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.playerTrim;
    ctx.beginPath();
    ctx.arc(x, y - 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1433';
    ctx.beginPath();
    ctx.arc(x - 12, y + 14, 6, 0, Math.PI * 2);
    ctx.arc(x + 12, y + 14, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawEnemies(game, ctx) {
    for (const enemy of game.enemies) {
      ctx.save();
      ctx.translate(enemy.x, enemy.y);
      const flash = enemy.flash > 0;
      ctx.fillStyle = flash ? '#ffffff' : enemy.color;
      ctx.strokeStyle = flash ? '#ffffff' : enemy.color;
      switch (enemy.kind) {
        case 'cinderling': {
          // A round ember with a flickering flame tail.
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#fff3c4';
          ctx.beginPath();
          ctx.arc(-4, -3, 4, 0, Math.PI * 2);
          ctx.arc(5, 2, 3, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'wisp': {
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.moveTo(0, -enemy.radius);
          ctx.quadraticCurveTo(enemy.radius, 0, 0, enemy.radius);
          ctx.quadraticCurveTo(-enemy.radius, 0, 0, -enemy.radius);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, 3, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'ashmoth': {
          const flap = Math.sin(enemy.age * 14) * 0.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-enemy.radius - 6, -enemy.radius * flap - 8, -enemy.radius * 1.4, -enemy.radius * 0.4);
          ctx.quadraticCurveTo(-enemy.radius * 0.5, enemy.radius * 0.6, 0, enemy.radius * 0.5);
          ctx.quadraticCurveTo(enemy.radius * 0.5, enemy.radius * 0.6, enemy.radius * 1.4, -enemy.radius * 0.4);
          ctx.quadraticCurveTo(enemy.radius + 6, -enemy.radius * flap - 8, 0, 0);
          ctx.fill();
          ctx.fillStyle = '#1a1030';
          ctx.beginPath();
          ctx.arc(-4, -2, 2.5, 0, Math.PI * 2);
          ctx.arc(4, -2, 2.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'gloombat': {
          const flap = Math.sin(enemy.age * 18) * 0.6;
          ctx.beginPath();
          ctx.moveTo(0, -4);
          ctx.quadraticCurveTo(-enemy.radius, -enemy.radius * flap - 10, -enemy.radius * 1.6, 2);
          ctx.quadraticCurveTo(-enemy.radius * 0.6, 6, 0, 8);
          ctx.quadraticCurveTo(enemy.radius * 0.6, 6, enemy.radius * 1.6, 2);
          ctx.quadraticCurveTo(enemy.radius, -enemy.radius * flap - 10, 0, -4);
          ctx.fill();
          ctx.fillStyle = '#ff5964';
          ctx.beginPath();
          ctx.arc(-4, -2, 2, 0, Math.PI * 2);
          ctx.arc(4, -2, 2, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'magmabrute': {
          // A cracked boulder of magma with a glowing core.
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + 0.4;
            const r = enemy.radius * (0.85 + (i % 2 === 0 ? 0.15 : 0));
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffd166';
          ctx.beginPath();
          ctx.arc(0, 0, enemy.radius * 0.38, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1a1030';
          ctx.beginPath();
          ctx.arc(-8, -4, 3, 0, Math.PI * 2);
          ctx.arc(8, -4, 3, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        default:
          ctx.beginPath();
          ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
          ctx.fill();
          break;
      }
      ctx.restore();
      // Health pips for tough enemies.
      if (enemy.maxHp > 2 && enemy.hp < enemy.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(enemy.x - 18, enemy.y - enemy.radius - 12, 36, 5);
        ctx.fillStyle = '#7bd389';
        ctx.fillRect(enemy.x - 18, enemy.y - enemy.radius - 12, 36 * (enemy.hp / enemy.maxHp), 5);
      }
    }
  }

  drawBullets(game, ctx) {
    for (const bullet of game.bullets) {
      const glow = ctx.createRadialGradient(bullet.x, bullet.y, 1, bullet.x, bullet.y, 12);
      glow.addColorStop(0, 'rgba(174, 247, 255, 0.9)');
      glow.addColorStop(1, 'rgba(174, 247, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(bullet.x - 12, bullet.y - 12, 24, 24);
      ctx.fillStyle = PALETTE.bullet;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawEmbers(game, ctx) {
    for (const ember of game.embers) {
      const pulse = 0.8 + 0.2 * Math.sin(ember.age * 8);
      const glow = ctx.createRadialGradient(ember.x, ember.y, 1, ember.x, ember.y, 22 * pulse);
      glow.addColorStop(0, 'rgba(255, 209, 102, 0.85)');
      glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(ember.x - 22, ember.y - 22, 44, 44);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(ember.x, ember.y - ember.radius);
      ctx.quadraticCurveTo(ember.x + ember.radius, ember.y, ember.x, ember.y + ember.radius);
      ctx.quadraticCurveTo(ember.x - ember.radius, ember.y, ember.x, ember.y - ember.radius);
      ctx.fill();
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawPowerUps(game, ctx) {
    for (const power of game.powerUps) {
      const bob = Math.sin(power.age * 5) * 2;
      ctx.save();
      ctx.translate(power.x, power.y + bob);
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
      glow.addColorStop(0, power.color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = glow;
      ctx.fillRect(-30, -30, 60, 60);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#10102a';
      ctx.strokeStyle = power.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, power.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = power.color;
      ctx.font = 'bold 15px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(power.kind === 'triple' ? '3' : power.kind === 'rapid' ? 'R' : 'S', 0, 1);
      ctx.restore();
    }
  }

  drawParticles(game, ctx) {
    for (const p of game.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloatTexts(game, ctx) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const t of game.floatTexts) {
      ctx.globalAlpha = Math.max(0, 1 - t.age / t.life);
      ctx.font = 'bold 17px Verdana, sans-serif';
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  // The dark veil behind menu / pause / game-over text.
  drawVeil(ctx, alpha) {
    ctx.fillStyle = `rgba(5, 6, 20, ${alpha})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

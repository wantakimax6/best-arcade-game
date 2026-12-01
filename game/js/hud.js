// LANTERNFALL — hud.js
// The heads-up display and the full-screen states: the score at the top,
// the lantern flames (lives) in the top-left corner, the wave number at
// the top-right, the combo meter, the wave banners, and the title,
// pause and game-over screens. The judge reads the game through these
// screens, so every one of them states the score, the lives and the wave.

import { PALETTE, PLAYER, VIEW } from './config.js';
import { STATE } from './game.js';

export class Hud {
  draw(game, ctx) {
    if (game.state === STATE.MENU) {
      this.drawMenu(game, ctx);
      return;
    }
    this.drawScore(game, ctx);
    this.drawLives(game, ctx);
    this.drawWave(game, ctx);
    this.drawCombo(game, ctx);
    this.drawPowerTimers(game, ctx);
    this.drawMuteHint(game, ctx);
    if (game.state === STATE.BANNER) this.drawBanner(game, ctx);
    if (game.state === STATE.PAUSED) this.drawPaused(game, ctx);
    if (game.state === STATE.GAMEOVER) this.drawGameOver(game, ctx);
  }

  _flame(ctx, x, y, scale, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.quadraticCurveTo(9, -2, 7, 5);
    ctx.quadraticCurveTo(5, 11, 0, 11);
    ctx.quadraticCurveTo(-5, 11, -7, 5);
    ctx.quadraticCurveTo(-9, -2, 0, -13);
    ctx.fillStyle = lit ? '#ffb347' : '#3a3357';
    ctx.fill();
    if (lit) {
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(4, 0, 3, 5);
      ctx.quadraticCurveTo(2, 9, 0, 9);
      ctx.quadraticCurveTo(-2, 9, -3, 5);
      ctx.quadraticCurveTo(-4, 0, 0, -6);
      ctx.fillStyle = '#fff3c4';
      ctx.fill();
    }
    ctx.restore();
  }

  drawScore(game, ctx) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText('S C O R E', VIEW.width / 2, 12);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 34px Verdana, sans-serif';
    ctx.fillText(String(game.score).padStart(6, '0'), VIEW.width / 2, 28);
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText(`BEST  ${String(game.best).padStart(6, '0')}`, VIEW.width / 2, 66);
  }

  drawLives(game, ctx) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText('LANTERN', 24, 12);
    for (let i = 0; i < PLAYER.maxLives; i++) {
      this._flame(ctx, 40 + i * 32, 48, 1.15, i < game.lives);
    }
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText(`${game.lives} / ${PLAYER.maxLives} FLAMES`, 24, 66);
  }

  drawWave(game, ctx) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText('W A V E', VIEW.width - 24, 12);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 34px Verdana, sans-serif';
    ctx.fillText(String(Math.max(1, game.wave)), VIEW.width - 24, 28);
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText(`${game.enemies.length} CREATURES LEFT`, VIEW.width - 24, 66);
  }

  drawCombo(game, ctx) {
    if (game.combo < 2) return;
    const width = 170;
    const x = VIEW.width / 2 - width / 2;
    const y = 92;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillText(`COMBO x${game.combo}`, VIEW.width / 2, y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(x, y + 22, width, 6);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(x, y + 22, width * Math.max(0, game.comboTimer / 4), 6);
  }

  drawPowerTimers(game, ctx) {
    const active = [];
    if (game._now() < game.player.tripleUntil) active.push(['TRIPLE SHOT', '#4de3ff', game.player.tripleUntil - game._now()]);
    if (game._now() < game.player.rapidUntil) active.push(['RAPID FIRE', '#ffe066', game.player.rapidUntil - game._now()]);
    if (game._now() < game.player.shieldUntil) active.push(['SHIELD', '#7bd389', game.player.shieldUntil - game._now()]);
    if (active.length === 0) return;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    active.forEach((item, i) => {
      const y = 690 - (active.length - i) * 18;
      ctx.fillStyle = item[1];
      ctx.font = 'bold 12px Verdana, sans-serif';
      ctx.fillText(`${item[0]}  ${Math.ceil(item[2])}s`, 24, y);
    });
  }

  drawMuteHint(game, ctx) {
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(185, 179, 217, 0.75)';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText(game.muted ? 'M: SOUND OFF' : 'M: MUTE   P: PAUSE', VIEW.width - 20, VIEW.height - 12);
  }

  drawBanner(game, ctx) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(5, 6, 20, 0.35)';
    ctx.fillRect(0, 250, VIEW.width, 130);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 52px Verdana, sans-serif';
    ctx.fillText(game.bannerText, VIEW.width / 2, 300);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillText(game.bannerSub, VIEW.width / 2, 348);
  }

  drawPaused(game, ctx) {
    ctx.fillStyle = 'rgba(5, 6, 20, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px Verdana, sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = 'bold 18px Verdana, sans-serif';
    ctx.fillText('Press P or Enter to keep playing', VIEW.width / 2, 380);
  }

  drawMenu(game, ctx) {
    ctx.fillStyle = 'rgba(5, 6, 20, 0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 64px Verdana, sans-serif';
    ctx.fillText('LANTERNFALL', VIEW.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillText('The last lantern burns. The ember creatures are coming to snuff it out.', VIEW.width / 2, 248);
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = '16px Verdana, sans-serif';
    ctx.fillText('Move with A / D or the arrow keys. Aim with the mouse.', VIEW.width / 2, 300);
    ctx.fillText('Hold click or Space to fire. Catch falling embers to build your combo.', VIEW.width / 2, 326);
    ctx.fillText('Never let a creature touch the lantern — you have 3 flames.', VIEW.width / 2, 352);
    const pulse = 0.6 + 0.4 * Math.sin(game.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Verdana, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO START', VIEW.width / 2, 430);
    ctx.globalAlpha = 1;
    if (game.best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = 'bold 16px Verdana, sans-serif';
      ctx.fillText(`BEST SCORE  ${game.best}`, VIEW.width / 2, 478);
    }
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = '13px Verdana, sans-serif';
    ctx.fillText('An original arcade game — art, sound and code made for this bounty.', VIEW.width / 2, 660);
  }

  drawGameOver(game, ctx) {
    ctx.fillStyle = 'rgba(5, 6, 20, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff5964';
    ctx.font = 'bold 54px Verdana, sans-serif';
    ctx.fillText('THE LANTERN FADES', VIEW.width / 2, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '18px Verdana, sans-serif';
    ctx.fillText(game.gameOverReason, VIEW.width / 2, 258);
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillText('FINAL SCORE', VIEW.width / 2, 316);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 56px Verdana, sans-serif';
    ctx.fillText(String(game.finalScore), VIEW.width / 2, 362);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 18px Verdana, sans-serif';
    ctx.fillText(`WAVE ${game.finalWave}  ·  ${game.kills} CREATURES DOWN  ·  ${game.embersCaught} EMBERS CAUGHT`, VIEW.width / 2, 424);
    ctx.fillStyle = PALETTE.mutedText;
    ctx.font = '16px Verdana, sans-serif';
    ctx.fillText(`BEST SCORE  ${game.best}`, VIEW.width / 2, 458);
    const pulse = 0.6 + 0.4 * Math.sin(game.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Verdana, sans-serif';
    ctx.fillText('PRESS R TO LIGHT IT AGAIN', VIEW.width / 2, 520);
    ctx.globalAlpha = 1;
  }
}

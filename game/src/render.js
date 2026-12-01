// Render: everything the player sees, drawn on one 2D canvas — the
// nebula backdrop, the moth, orbs and shards, floating score popups, the
// HUD (score top-centre, lives top-left, wave top-right), and the title,
// pause and game-over screens.
import { mulberry32 } from './rng.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

function buildStarfield(rng, width, height) {
  const layers = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const stars = [];
    const count = [70, 50, 34][layer];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: rng() * width,
        y: rng() * height,
        size: [1, 1.6, 2.4][layer] + rng() * 0.8,
        twinkle: rng() * Math.PI * 2,
        speed: [0.25, 0.55, 1][layer],
      });
    }
    layers.push(stars);
  }
  const nebulae = [];
  const nebulaColors = ['rgba(88, 60, 180, 0.20)', 'rgba(24, 120, 140, 0.16)', 'rgba(180, 60, 120, 0.13)'];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: rng() * width,
      y: rng() * height,
      radius: 130 + rng() * 190,
      color: nebulaColors[i % nebulaColors.length],
    });
  }
  return { layers, nebulae };
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.starfield = buildStarfield(mulberry32(20261201), VIEW_WIDTH, VIEW_HEIGHT);
  }

  drawBackground(time) {
    const { ctx } = this;
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    gradient.addColorStop(0, '#0a0618');
    gradient.addColorStop(0.55, '#120a2e');
    gradient.addColorStop(1, '#070312');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    for (const nebula of this.starfield.nebulae) {
      const glow = ctx.createRadialGradient(
        nebula.x, nebula.y, 0, nebula.x, nebula.y, nebula.radius,
      );
      glow.addColorStop(0, nebula.color);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(nebula.x - nebula.radius, nebula.y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
    }
    for (const layer of this.starfield.layers) {
      for (const star of layer) {
        const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * star.speed + star.twinkle));
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }
    }
  }

  drawOrb(orb, time) {
    const { ctx } = this;
    const pulse = 1 + 0.18 * Math.sin(time * 3 + orb.phase);
    const radius = orb.radius * pulse;
    const glow = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, radius * 2.6);
    glow.addColorStop(0, 'rgba(255, 214, 106, 0.55)');
    glow.addColorStop(1, 'rgba(255, 214, 106, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius * 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = orb.color;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(orb.x - radius * 0.3, orb.y - radius * 0.3, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSurge(surge, time) {
    const { ctx } = this;
    const pulse = 1 + 0.22 * Math.sin(time * 5 + surge.phase);
    const radius = surge.radius * pulse;
    const glow = ctx.createRadialGradient(surge.x, surge.y, 0, surge.x, surge.y, radius * 3);
    glow.addColorStop(0, 'rgba(77, 232, 255, 0.6)');
    glow.addColorStop(1, 'rgba(77, 232, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(surge.x, surge.y, radius * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4de8ff';
    ctx.lineWidth = 2.5;
    ctx.save();
    ctx.translate(surge.x, surge.y);
    ctx.rotate(time * 1.2);
    ctx.beginPath();
    for (let i = 0; i < 4; i += 1) {
      const angle = (i * Math.PI) / 2;
      ctx.moveTo(Math.cos(angle) * radius * 0.45, Math.sin(angle) * radius * 0.45);
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#d9fbff';
    ctx.beginPath();
    ctx.arc(surge.x, surge.y, radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  drawShard(shard) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.rotation);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, shard.radius * 2.2);
    glow.addColorStop(0, 'rgba(255, 77, 109, 0.4)');
    glow.addColorStop(1, 'rgba(255, 77, 109, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, shard.radius * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < shard.spikes; i += 1) {
      const angle = (i / shard.spikes) * Math.PI * 2;
      const outer = i % 2 === 0 ? shard.radius : shard.radius * 0.55;
      const x = Math.cos(angle) * outer;
      const y = Math.sin(angle) * outer;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = shard.color;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(-shard.radius * 0.25, -shard.radius * 0.25, shard.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // The moth: a glowing body with two wings that flap as it flies.
  drawPlayer(player, time) {
    const { ctx } = this;
    const facing = player.facing;
    const flap = Math.sin(time * 14) * 0.5;
    ctx.save();
    ctx.translate(player.x, player.y);
    if (player.invulnerableTimer > 0 && Math.floor(time * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 56);
    glow.addColorStop(0, 'rgba(255, 240, 180, 0.55)');
    glow.addColorStop(1, 'rgba(255, 240, 180, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(facing);
    const wingSpread = 0.9 + flap * 0.35;
    ctx.fillStyle = '#c9a7ff';
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-16, -30 * wingSpread, -35, -23 * wingSpread);
      ctx.quadraticCurveTo(-39, -4, -9, -2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d2f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(14, -3);
    ctx.quadraticCurveTo(24, -10, 28, -14);
    ctx.moveTo(14, 3);
    ctx.quadraticCurveTo(24, 10, 28, 14);
    ctx.stroke();
    ctx.fillStyle = '#20140a';
    ctx.beginPath();
    ctx.arc(10, -3, 2.2, 0, Math.PI * 2);
    ctx.arc(10, 3, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (player.dashCooldown > 0) {
      const fraction = 1 - player.dashCooldown / player.dashCooldownMax;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, 26, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2);
      ctx.stroke();
    }
  }

  drawParticles(particles) {
    const { ctx } = this;
    for (const particle of particles) {
      const alpha = Math.max(0, 1 - particle.age / particle.life);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(popups) {
    const { ctx } = this;
    ctx.textAlign = 'center';
    for (const popup of popups) {
      const alpha = Math.max(0, 1 - popup.age / popup.life);
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${popup.size}px "Trebuchet MS", Verdana, sans-serif`;
      ctx.fillStyle = popup.color;
      ctx.fillText(popup.text, popup.x, popup.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHeart(x, y, size, filled) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 16, size / 16);
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
    ctx.bezierCurveTo(6, -12, 11, -4, 0, 5);
    ctx.closePath();
    ctx.fillStyle = filled ? '#ff5d73' : 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    ctx.restore();
  }

  drawHud(game) {
    const { ctx } = this;
    ctx.textBaseline = 'alphabetic';
    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`SCORE ${String(game.score).padStart(6, '0')}`, VIEW_WIDTH / 2, 44);
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = game.comboMultiplier > 1 ? '#ffd76a' : 'rgba(255, 255, 255, 0.55)';
    ctx.fillText(
      game.comboMultiplier > 1 ? `COMBO x${game.comboMultiplier}  ·  ${game.comboStreak} IN A ROW` : 'CHAIN ORBS TO BUILD YOUR COMBO',
      VIEW_WIDTH / 2,
      68,
    );
    if (game.comboMultiplier > 1) {
      const barWidth = 150;
      const fraction = Math.max(0, game.comboTimer / game.comboWindow);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.fillRect(VIEW_WIDTH / 2 - barWidth / 2, 76, barWidth, 5);
      ctx.fillStyle = '#ffd76a';
      ctx.fillRect(VIEW_WIDTH / 2 - barWidth / 2, 76, barWidth * fraction, 5);
    }
    // Lives, top left.
    ctx.textAlign = 'left';
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fillText('LIVES', 24, 40);
    for (let i = 0; i < game.maxLives; i += 1) {
      this.drawHeart(100 + i * 30, 32, 20, i < game.lives);
    }
    // Wave, top right — with the quota progress under it.
    ctx.textAlign = 'right';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`WAVE ${game.wave}`, VIEW_WIDTH - 24, 44);
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillText(
      `${game.director.collectedThisWave}/${game.directorQuota()} ORBS TO CLEAR`,
      VIEW_WIDTH - 24,
      68,
    );
    // Surge timer, bottom centre.
    if (game.surgeTimer > 0) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#4de8ff';
      ctx.fillText(`SURGE x2  ·  ${game.surgeTimer.toFixed(1)}s`, VIEW_WIDTH / 2, VIEW_HEIGHT - 20);
    }
    // Dash hint, bottom left.
    ctx.textAlign = 'left';
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillText(
      game.player.dashCooldown <= 0 ? 'CLICK / SPACE — DASH' : 'DASH RECHARGING…',
      24,
      VIEW_HEIGHT - 20,
    );
  }

  drawWaveBanner(text, alpha) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(text, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 60);
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('COLLECT THE ORBS — DODGE THE SHARDS', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 24);
    ctx.restore();
  }

  drawTitle(game) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(5, 2, 16, 0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 92px "Trebuchet MS", Verdana, sans-serif';
    const titleGradient = ctx.createLinearGradient(0, 180, 0, 300);
    titleGradient.addColorStop(0, '#fff3b0');
    titleGradient.addColorStop(1, '#ffb347');
    ctx.fillStyle = titleGradient;
    ctx.fillText('LUMEN DRIFT', VIEW_WIDTH / 2, 268);
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#e8ddff';
    ctx.fillText('a moth, a nebula, and a thousand sparks', VIEW_WIDTH / 2, 312);
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText('WASD / ARROWS or MOUSE — steer the moth', VIEW_WIDTH / 2, 396);
    ctx.fillText('CLICK or SPACE — dash through danger', VIEW_WIDTH / 2, 428);
    ctx.fillText('Gold orbs score · chain them fast for up to x8 · graze a shard for +5', VIEW_WIDTH / 2, 460);
    ctx.fillText('Cyan surge cells: magnet + double points · 3 lives · clear the orb quota to advance', VIEW_WIDTH / 2, 492);
    const blink = 0.6 + 0.4 * Math.sin(game.time * 4);
    ctx.globalAlpha = blink;
    ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('CLICK OR PRESS ENTER TO FLY', VIEW_WIDTH / 2, 580);
    ctx.globalAlpha = 1;
    if (game.bestScore > 0) {
      ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fillText(`BEST SCORE ${game.bestScore}`, VIEW_WIDTH / 2, 624);
    }
  }

  drawGameOver(game) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(8, 2, 14, 0.72)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 76px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ff5d73';
    ctx.fillText('GAME OVER', VIEW_WIDTH / 2, 240);
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`FINAL SCORE ${game.score}`, VIEW_WIDTH / 2, 330);
    ctx.font = '24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText(`WAVE REACHED ${game.wave}   ·   ORBS COLLECTED ${game.orbsCollected}`, VIEW_WIDTH / 2, 384);
    ctx.fillText(`BEST COMBO x${game.bestComboMultiplier}   ·   GRAZES ${game.grazes}`, VIEW_WIDTH / 2, 420);
    if (game.score > 0 && game.score >= game.bestScore) {
      ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText('★ NEW BEST SCORE ★', VIEW_WIDTH / 2, 466);
    }
    const blink = 0.6 + 0.4 * Math.sin(game.time * 4);
    ctx.globalAlpha = blink;
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW_WIDTH / 2, 540);
    ctx.globalAlpha = 1;
  }

  drawPaused() {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(5, 2, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 10);
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillText('Press P to resume · M to mute', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 32);
  }
}

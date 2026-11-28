// Gobble Dash — main: the game loop, the four screens (title, playing,
// caught, escaped), collisions, scoring and the HUD. The turkey is running
// from Thanksgiving dinner: the farmer chases, the oven and the carving
// knife wait in the kitchen, and the forest at 1000 metres is freedom.
import { CONFIG, STAGES } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);

class Game {
  constructor() {
    this.renderer = new Renderer(canvas);
    this.input = new Input(canvas);
    this.sounds = new SoundBank();
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World();
    this.state = 'title';
    this.score = 0;
    this.lives = CONFIG.startLives;
    this.cornStreak = 0;
    this.time = 0;
    this.scrollPx = 0;
    this.paused = false;
    this.shotMode = false;
    this.lastAnnounce = '';
    this.endReason = '';
    this.buttons = {};
    this.flash = 0;
    this.gobbleTimer = 6;
  }

  resetRun() {
    this.turkey.reset();
    this.farmer.reset();
    this.world.reset();
    this.score = 0;
    this.lives = CONFIG.startLives;
    this.cornStreak = 0;
    this.paused = false;
    this.flash = 0;
    this.input.clearQueues();
    this.state = 'playing';
    this.announce('Run, gobble, run!');
  }

  announce(text) {
    this.lastAnnounce = text;
    if (statusLine) statusLine.textContent = text;
  }

  start() {
    this.sounds.unlock();
    this.sounds.gobble();
    this.resetRun();
  }

  // ---------- updates ----------

  update(dt) {
    this.time += dt;
    if (this.flash > 0) this.flash -= dt;

    if (this.input.consumeMute()) {
      const muted = this.sounds.toggleMute();
      this.announce(muted ? 'Sound off' : 'Sound on');
    }

    if (this.state === 'title') {
      this.scrollPx += 40 * dt;
      if (this.input.consumeStart() || this.clickedButton('start')) {
        this.sounds.click();
        this.start();
      }
      return;
    }

    if (this.state === 'caught' || this.state === 'escaped') {
      if (this.input.consumeRestart() || this.input.consumeStart() || this.clickedButton('again')) {
        this.sounds.click();
        this.start();
      }
      return;
    }

    // Playing.
    if (this.input.consumePause()) {
      this.paused = !this.paused;
      this.announce(this.paused ? 'Paused — press P to run again' : 'Running!');
    }
    if (this.paused) return;

    const speed = this.world.speed;
    this.scrollPx += speed * dt;

    if (this.input.consumeJump()) this.turkey.jump(this.sounds);
    if (this.input.consumeDash()) this.turkey.dash(this.sounds);
    this.turkey.update(dt, this.input.duckHeld);
    this.farmer.update(dt, speed);
    this.farmer.gainGround(dt);
    this.world.update(dt, speed);

    // The turkey gobbles as it runs, louder when the farmer is close.
    this.gobbleTimer -= dt;
    if (this.gobbleTimer <= 0) {
      this.gobbleTimer = this.farmer.closeness > 0.6 ? 3.5 : 7;
      if (!this.shotMode) this.sounds.gobble();
    }

    if (this.world.checkStage()) {
      this.score += CONFIG.stageClearBonus;
      this.announce(`Stage ${this.world.stageIndex + 1}: ${this.world.stage.name}!`);
      if (!this.shotMode) this.sounds.spotted();
    }

    // Corn: eat it, score it, push the farmer back a step.
    const box = this.turkey.hitbox;
    for (const corn of this.world.corns) {
      if (corn.taken) continue;
      if (Math.abs(corn.x - this.turkey.x) < 42 && Math.abs(corn.y - (box.y + box.h / 2)) < 48) {
        corn.taken = true;
        this.cornStreak += 1;
        this.score += CONFIG.cornScore + this.cornStreak * CONFIG.cornStreakBonus;
        this.farmer.cornEaten();
        if (!this.shotMode) this.sounds.corn();
      }
    }

    // Obstacles cleared cleanly are worth a little too.
    this.score += this.world.clearedCount(this.turkey.right) * 25;

    // Distance is the backbone of the score.
    this.score += speed * dt * 0.6;

    // Hits: lose a heart, the farmer lunges closer, brief mercy invulnerability.
    if (this.turkey.invulnerable <= 0) {
      for (const ob of this.world.obstacles) {
        if (World.overlaps(box, this.world.obstacleHitbox(ob))) {
          this.lives -= 1;
          this.cornStreak = 0;
          this.farmer.stumble();
          this.turkey.invulnerable = CONFIG.invulnerableSeconds;
          this.flash = 0.35;
          if (!this.shotMode) this.sounds.thud();
          this.announce(this.lives > 0 ? 'Ouch! The farmer is closing in!' : 'Caught!');
          break;
        }
      }
    }

    if (this.lives <= 0 || this.farmer.caught) {
      this.endRun('caught', 'The farmer caught you — dinner is served. Almost.');
      return;
    }
    if (this.world.escaped) {
      this.endRun('escaped', 'You made it to the forest!');
    }
  }

  endRun(kind, reason) {
    this.state = kind;
    this.endReason = reason;
    this.score = Math.floor(this.score);
    if (kind === 'caught') {
      if (!this.shotMode) this.sounds.caught();
      this.announce('Caught! Press R to run again.');
    } else {
      this.score += 1000;
      if (!this.shotMode) this.sounds.fanfare();
      this.announce('Escaped! Press R to run again.');
    }
  }

  // ---------- drawing ----------

  draw() {
    const ctx = this.renderer.ctx;
    const W = CONFIG.viewWidth;
    const H = CONFIG.viewHeight;
    ctx.save();
    ctx.scale(this.renderer.canvas.width / W, this.renderer.canvas.height / H);

    this.renderer.drawBackground(ctx, this.world.stageIndex, this.scrollPx, this.time);
    for (const corn of this.world.corns) this.renderer.drawCorn(ctx, corn, this.time);
    for (const ob of this.world.obstacles) this.renderer.drawObstacle(ctx, ob, this.time);
    this.renderer.drawFarmer(ctx, this.farmer, this.time);
    this.renderer.drawTurkey(ctx, this.turkey, this.time);

    if (this.state === 'playing' || this.paused) {
      this.renderer.drawHud(ctx, {
        score: Math.floor(this.score),
        distance: this.world.distanceMeters,
        lives: this.lives,
        stageName: this.world.stage.name,
        farmerCloseness: this.farmer.closeness,
        progress: Math.min(1, this.world.distanceMeters / CONFIG.escapeDistanceMeters),
      });
      if (this.world.stageAnnounce > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.world.stageAnnounce);
        ctx.fillStyle = '#fff3d6';
        ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.world.stageAnnounceText, W / 2, 150);
        ctx.font = '17px system-ui, sans-serif';
        ctx.fillText(
          this.world.stageIndex === 2 ? 'Dodge the oven and the carving knife!' : 'Keep running!',
          W / 2,
          182,
        );
        ctx.restore();
      }
      if (this.paused) {
        this.renderer.panel(ctx, 'Paused', ['Take a breath. The farmer waits for no turkey.', 'Press P to keep running.'], '#5da24a');
      }
    }

    if (this.state === 'title') this.drawTitle(ctx);
    if (this.state === 'caught') this.drawEnd(ctx, false);
    if (this.state === 'escaped') this.drawEnd(ctx, true);

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255, 40, 30, ${this.flash * 0.9})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  drawTitle(ctx) {
    const W = CONFIG.viewWidth;
    ctx.save();
    ctx.fillStyle = 'rgba(20, 12, 6, 0.35)';
    ctx.fillRect(0, 0, W, CONFIG.viewHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText('GOBBLE DASH', W / 2, 128);
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('The Great Turkey Escape', W / 2, 166);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillText('Thanksgiving is tomorrow. The farmer is coming.', W / 2, 214);
    ctx.fillText('Outrun him through the farmyard, the barn and the kitchen —', W / 2, 242);
    ctx.fillText('dodge fences, hay bales and the carving knife, leap the oven,', W / 2, 270);
    ctx.fillText('and reach the forest 1000 metres away.', W / 2, 298);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('SPACE / ↑ / CLICK — jump      ↓ — duck      SHIFT — dash', W / 2, 340);
    ctx.fillText('Grab corn to slow the farmer down. P pauses, M mutes.', W / 2, 366);
    this.buttons.start = this.renderer.button(ctx, W / 2 - 130, 398, 260, 54, '▶  START THE ESCAPE', '#c94f3d');
    ctx.restore();
  }

  drawEnd(ctx, escaped) {
    const score = Math.floor(this.score);
    if (escaped) {
      this.renderer.panel(
        ctx,
        'ESCAPED!',
        [
          'You burst through the trees and into the forest.',
          'No oven, no carving knife — just freedom and corn.',
          `Distance: ${this.world.distanceMeters}m   •   Score: ${score}`,
          'The farmer is still looking. He will be for a while.',
        ],
        '#5da24a',
      );
    } else {
      this.renderer.panel(
        ctx,
        'CAUGHT!',
        [
          this.endReason,
          `You ran ${this.world.distanceMeters}m of ${CONFIG.escapeDistanceMeters}m — so close.`,
          `Score: ${score}`,
          'The farmer is already sharpening the knife. Run again?',
        ],
        '#c94f3d',
      );
    }
    this.buttons.again = this.renderer.button(
      ctx,
      CONFIG.viewWidth / 2 - 130,
      384,
      260,
      54,
      '↻  RUN AGAIN  (R)',
      escaped ? '#5da24a' : '#c94f3d',
    );
  }

  clickedButton(name) {
    const click = this.input.consumeClick();
    if (!click) return false;
    const b = this.buttons[name];
    if (!b) return false;
    return click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h;
  }

  // ---------- loop ----------

  frame(now) {
    const dt = Math.min(0.05, (now - this._last) / 1000 || 0.016);
    this._last = now;
    this.update(dt);
    this.draw();
    requestAnimationFrame((t) => this.frame(t));
  }

  boot() {
    this.shotMode = applyShot(this, params);
    if (this.shotMode) {
      // Screenshot scenes render frozen: no input, no sound, no timer drift.
      this.renderer.resize();
      window.addEventListener('resize', () => this.renderer.resize());
      this._last = performance.now();
      this.draw();
      return;
    }
    this.renderer.resize();
    window.addEventListener('resize', () => this.renderer.resize());
    this._last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }
}

const game = new Game();
window.__gobbleDash = game;
game.boot();

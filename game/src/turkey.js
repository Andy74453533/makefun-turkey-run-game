// Gobble Dash — the turkey: run, jump, duck and dash. The bird stays at a
// fixed screen x; the world scrolls under it. All motion is in seconds so
// the feel is the same at any frame rate.
import { CONFIG } from './config.js';

export class Turkey {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = CONFIG.turkeyX;
    this.y = CONFIG.groundY - CONFIG.turkeyHeight;
    this.vy = 0;
    this.width = CONFIG.turkeyWidth;
    this.height = CONFIG.turkeyHeight;
    this.onGround = true;
    this.ducking = false;
    this.dashing = false;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.invulnerable = 0;
    this.runCycle = 0;
    this.squash = 0;
  }

  get top() {
    return this.y;
  }

  get bottom() {
    return this.y + this.height;
  }

  get left() {
    return this.x - this.width / 2 + 6;
  }

  get right() {
    return this.x + this.width / 2 - 6;
  }

  // The collision box is a little smaller than the drawing so near misses
  // feel fair.
  get hitbox() {
    return {
      x: this.left,
      y: this.top + 6,
      w: this.width - 12,
      h: this.height - 8,
    };
  }

  jump(sounds) {
    if (!this.onGround || this.dashing) return false;
    this.vy = CONFIG.jumpVelocity;
    this.onGround = false;
    this.ducking = false;
    this.squash = 0.12;
    sounds.jump();
    return true;
  }

  dash(sounds) {
    if (this.dashCooldown > 0 || this.dashing) return false;
    this.dashing = true;
    this.dashTime = 0.22;
    this.dashCooldown = 1.6;
    sounds.dash();
    return true;
  }

  update(dt, duckHeld) {
    this.runCycle += dt * (this.onGround ? 11 : 4);
    if (this.squash > 0) this.squash -= dt;
    if (this.invulnerable > 0) this.invulnerable -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.dashing) {
      this.dashTime -= dt;
      if (this.dashTime <= 0) this.dashing = false;
    }

    // Ducking only matters on the ground; landing from a jump cancels it.
    this.ducking = duckHeld && this.onGround;
    this.height = this.ducking ? CONFIG.turkeyDuckHeight : CONFIG.turkeyHeight;

    // Gravity and landing.
    this.vy += CONFIG.gravity * dt;
    this.y += this.vy * dt;
    const floor = CONFIG.groundY - this.height;
    if (this.y >= floor) {
      if (!this.onGround && this.vy > 500) this.squash = 0.14;
      this.y = floor;
      this.vy = 0;
      this.onGround = true;
    } else if (this.y < floor) {
      this.onGround = false;
    }
  }
}

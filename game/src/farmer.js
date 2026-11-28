// Gobble Dash — the farmer: he never stops coming. His gap behind the
// turkey is the real health bar of the run: every stumble lets him close
// in, every clean stretch and every cob of corn buys a little room. When
// the gap closes, the run is over.
import { CONFIG } from './config.js';

export class Farmer {
  constructor() {
    this.reset();
  }

  reset() {
    this.gap = CONFIG.farmerStartGap;
    this.runCycle = 0;
    this.angry = 0;
    this.reach = 0;
  }

  // Screen x of the farmer's centre. He is off the left edge while the gap
  // is wide and slides into view as he closes in.
  get x() {
    return CONFIG.turkeyX - this.gap;
  }

  get visible() {
    return this.x > -90;
  }

  // Called every frame while playing: the farmer gains ground slowly, so
  // standing still is never an option.
  gainGround(dt) {
    this.gap = Math.max(0, this.gap - CONFIG.farmerGainPerSecond * dt);
  }

  stumble() {
    this.gap = Math.max(0, this.gap - CONFIG.hitGapPenalty);
    this.angry = 1;
    this.reach = 0.35;
  }

  cornEaten() {
    this.gap = Math.min(CONFIG.farmerMaxGap, this.gap + CONFIG.cornGapBonus);
  }

  get caught() {
    return this.gap <= CONFIG.farmerCatchGap;
  }

  // How close he is, 0 (far away) to 1 (on the turkey's tail feathers).
  get closeness() {
    return 1 - this.gap / CONFIG.farmerMaxGap;
  }

  update(dt, speed) {
    this.runCycle += dt * (6 + speed / 60);
    if (this.angry > 0) this.angry -= dt * 1.4;
    if (this.reach > 0) this.reach -= dt;
  }
}

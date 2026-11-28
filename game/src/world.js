// Gobble Dash — the world: stages, obstacle spawning, corn, and the
// collision tests. The run is 1000 metres from the farmyard, through the
// barn, into the kitchen; each stage brings its own dangers.
import { CONFIG, STAGES, makeRng } from './config.js';

// Every obstacle kind: its size, how it hurts, and how the turkey beats it.
export const OBSTACLE_KINDS = {
  fence: { w: 34, h: 74, hint: 'jump' },
  haybale: { w: 58, h: 52, hint: 'jump' },
  branch: { w: 46, h: 30, hint: 'duck', floats: true },
  knife: { w: 26, h: 64, hint: 'dodge', falls: true },
  oven: { w: 128, h: 92, hint: 'jump' },
};

export class World {
  constructor(seed = 20261128) {
    this.rng = makeRng(seed);
    this.reset();
  }

  reset() {
    this.distancePx = 0;
    this.obstacles = [];
    this.corns = [];
    this.spawnTimer = 1.1;
    this.stageIndex = 0;
    this.stageAnnounce = 0;
    this.stageAnnounceText = STAGES[0].name;
  }

  get distanceMeters() {
    return Math.floor(this.distancePx * CONFIG.metersPerPixel);
  }

  get stage() {
    return STAGES[this.stageIndex];
  }

  get speed() {
    const target =
      CONFIG.baseSpeed + this.stageIndex * CONFIG.speedPerStage +
      Math.min(60, this.distanceMeters / 25);
    return Math.min(CONFIG.maxSpeed, target);
  }

  get escaped() {
    return this.distanceMeters >= CONFIG.escapeDistanceMeters;
  }

  // A new stage begins: announce it and hand out the stage-clear bonus.
  checkStage() {
    const meters = this.distanceMeters;
    let index = 0;
    for (let i = 0; i < STAGES.length; i++) {
      if (meters >= STAGES[i].untilMeters) index = Math.min(STAGES.length - 1, i + 1);
    }
    if (index !== this.stageIndex) {
      this.stageIndex = index;
      this.stageAnnounce = 2.2;
      this.stageAnnounceText = STAGES[index].name;
      return true;
    }
    return false;
  }

  spawnObstacle() {
    const stage = this.stage;
    const pool = stage.obstacles.filter((k) => k !== 'corn');
    const kind = pool[Math.floor(this.rng() * pool.length)];
    const def = OBSTACLE_KINDS[kind];
    const x = CONFIG.viewWidth + 60 + this.rng() * 120;
    const obstacle = {
      kind,
      x,
      y: def.floats ? CONFIG.groundY - 108 : CONFIG.groundY - def.h,
      w: def.w,
      h: def.h,
      vy: 0,
      falling: false,
      swing: this.rng() * Math.PI * 2,
      passed: false,
    };
    // A falling knife starts high and drops when it is over the turkey's lane.
    if (def.falls) {
      obstacle.y = -def.h;
      obstacle.falling = false;
      obstacle.vy = 0;
    }
    this.obstacles.push(obstacle);
    // Corn often rides the jump arc over a low obstacle.
    if (this.rng() < 0.6) this.spawnCornArc(x + def.w / 2);
  }

  spawnCornArc(centreX) {
    const count = 3 + Math.floor(this.rng() * 3);
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      this.corns.push({
        x: centreX - 70 + t * 140,
        y: CONFIG.groundY - 150 + Math.sin(t * Math.PI) * -46,
        taken: false,
        bob: this.rng() * Math.PI * 2,
      });
    }
  }

  spawnCornLine() {
    const y = CONFIG.groundY - 90 - this.rng() * 70;
    const x = CONFIG.viewWidth + 80;
    for (let i = 0; i < 4; i++) {
      this.corns.push({ x: x + i * 34, y, taken: false, bob: this.rng() * Math.PI * 2 });
    }
  }

  update(dt, speed) {
    this.distancePx += speed * dt;
    if (this.stageAnnounce > 0) this.stageAnnounce -= dt;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const roll = this.rng();
      if (roll < 0.16) {
        this.spawnCornLine();
      } else {
        this.spawnObstacle();
      }
      const tightness = 1 - Math.min(0.45, this.distanceMeters / 2200);
      this.spawnTimer =
        (CONFIG.spawnMinGap + this.rng() * (CONFIG.spawnMaxGap - CONFIG.spawnMinGap)) * tightness;
    }

    for (const ob of this.obstacles) {
      ob.x -= speed * dt;
      ob.swing += dt * 3;
      if (ob.kind === 'knife' && !ob.falling) {
        // The knife drops once it is above the turkey's lane.
        if (ob.x < CONFIG.turkeyX + 260 && ob.x > CONFIG.turkeyX - 40) {
          ob.falling = true;
          ob.vy = 60;
        }
      }
      if (ob.falling) {
        ob.vy += 2600 * dt;
        ob.y += ob.vy * dt;
        if (ob.y > CONFIG.groundY - ob.h) {
          ob.y = CONFIG.groundY - ob.h;
          ob.falling = false;
        }
      }
    }
    this.obstacles = this.obstacles.filter((ob) => ob.x + ob.w > -80);

    for (const corn of this.corns) {
      corn.x -= speed * dt;
      corn.bob += dt * 4;
    }
    this.corns = this.corns.filter((c) => !c.taken && c.x > -40);
  }

  // Axis-aligned overlap, with a small forgiveness margin on each side.
  static overlaps(a, b, margin = 4) {
    return (
      a.x + margin < b.x + b.w &&
      a.x + a.w - margin > b.x &&
      a.y + margin < b.y + b.h &&
      a.y + a.h - margin > b.y
    );
  }

  obstacleHitbox(ob) {
    // A swinging knife's blade is what hurts, not its handle.
    if (ob.kind === 'knife') {
      return { x: ob.x + 4, y: ob.y + 18, w: ob.w - 8, h: ob.h - 18 };
    }
    // The branch hangs overhead: only its low-hanging part can hit.
    if (ob.kind === 'branch') {
      return { x: ob.x + 2, y: ob.y + ob.h - 22, w: ob.w - 4, h: 22 };
    }
    return { x: ob.x + 3, y: ob.y + 3, w: ob.w - 6, h: ob.h - 3 };
  }

  // Score for obstacles the turkey has just cleared.
  clearedCount(turkeyRight) {
    let n = 0;
    for (const ob of this.obstacles) {
      if (!ob.passed && ob.x + ob.w < turkeyRight) {
        ob.passed = true;
        n++;
      }
    }
    return n;
  }
}

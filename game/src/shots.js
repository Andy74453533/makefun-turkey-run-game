// Gobble Dash — screenshot scenes: a ?shot= URL parameter stages a fixed,
// deterministic scene of the game's own code, so the screenshots are real
// renders of the game and repeatable. Normal play ignores it entirely.
//
//   ?shot=title&seed=7     the title screen
//   ?shot=play&seed=7      mid-run in The Barn, turkey mid-jump, farmer close
//   ?shot=caught&seed=7    the caught end screen
//   ?shot=escaped&seed=7   the escaped end screen
import { CONFIG, makeRng } from './config.js';
import { OBSTACLE_KINDS } from './world.js';

function placeObstacle(world, kind, x) {
  const def = OBSTACLE_KINDS[kind];
  const ob = {
    kind,
    x,
    y: def.floats ? CONFIG.groundY - 108 : CONFIG.groundY - def.h,
    w: def.w,
    h: def.h,
    vy: 0,
    falling: false,
    swing: 0.7,
    passed: false,
  };
  if (def.falls) {
    ob.y = CONFIG.groundY - def.h - 120;
    ob.falling = true;
    ob.vy = 200;
  }
  world.obstacles.push(ob);
  return ob;
}

export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') ?? 7) || 7;
  game.rng = makeRng(seed);

  if (shot === 'title') {
    game.state = 'title';
    game.world.reset();
    // A quiet farmyard behind the title panel.
    placeObstacle(game.world, 'fence', 700);
    placeObstacle(game.world, 'haybale', 820);
    game.world.corns.push({ x: 560, y: CONFIG.groundY - 120, taken: false, bob: 0 });
    game.world.corns.push({ x: 600, y: CONFIG.groundY - 150, taken: false, bob: 1 });
    return true;
  }

  if (shot === 'play') {
    game.state = 'playing';
    game.world.reset();
    // Mid-run: 320 metres in, inside The Barn, score already ticking.
    game.world.distancePx = 320 / CONFIG.metersPerPixel;
    game.world.stageIndex = 1;
    game.score = 2450;
    game.lives = 3;
    game.farmer.gap = 150;
    // Turkey mid-jump over a fence, farmer closing in behind.
    game.turkey.y = CONFIG.groundY - CONFIG.turkeyHeight - 78;
    game.turkey.vy = 180;
    game.turkey.onGround = false;
    game.turkey.runCycle = 2.4;
    placeObstacle(game.world, 'fence', 330);
    placeObstacle(game.world, 'haybale', 560);
    const knife = placeObstacle(game.world, 'knife', 760);
    knife.y = 90;
    placeObstacle(game.world, 'branch', 880);
    game.world.corns.push({ x: 430, y: CONFIG.groundY - 150, taken: false, bob: 0 });
    game.world.corns.push({ x: 470, y: CONFIG.groundY - 170, taken: false, bob: 1 });
    game.world.corns.push({ x: 510, y: CONFIG.groundY - 150, taken: false, bob: 2 });
    game.world.spawnTimer = 99;
    return true;
  }

  if (shot === 'caught') {
    game.state = 'caught';
    game.world.reset();
    game.world.distancePx = 512 / CONFIG.metersPerPixel;
    game.world.stageIndex = 1;
    game.score = 5120;
    game.lives = 0;
    game.endReason = 'The farmer caught you — dinner is served. Almost.';
    game.farmer.gap = 24;
    game.turkey.y = CONFIG.groundY - CONFIG.turkeyHeight;
    game.turkey.onGround = true;
    placeObstacle(game.world, 'fence', 700);
    return true;
  }

  if (shot === 'escaped') {
    game.state = 'escaped';
    game.world.reset();
    game.world.distancePx = 1000 / CONFIG.metersPerPixel;
    game.world.stageIndex = 2;
    game.score = 12840;
    game.lives = 2;
    game.farmer.gap = 250;
    game.turkey.y = CONFIG.groundY - CONFIG.turkeyHeight;
    game.turkey.onGround = true;
    game.world.corns.push({ x: 640, y: CONFIG.groundY - 120, taken: false, bob: 0 });
    return true;
  }

  return false;
}

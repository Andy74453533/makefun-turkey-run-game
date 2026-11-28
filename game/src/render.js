// Gobble Dash — render: every picture in the game is drawn here with plain
// canvas shapes in one autumn palette. No image files, no copied art.
import { CONFIG, STAGES } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hills = [];
    for (let i = 0; i < 14; i++) {
      this.hills.push({ x: i * 140, r: 90 + ((i * 53) % 70) });
    }
    this.clouds = [];
    for (let i = 0; i < 6; i++) {
      this.clouds.push({ x: i * 190 + 40, y: 50 + ((i * 37) % 70), s: 0.7 + ((i * 29) % 40) / 100 });
    }
  }

  resize() {
    const scale = Math.min(window.innerWidth / CONFIG.viewWidth, window.innerHeight / CONFIG.viewHeight);
    this.canvas.width = Math.floor(CONFIG.viewWidth * scale);
    this.canvas.height = Math.floor(CONFIG.viewHeight * scale);
    this.canvas.style.width = `${this.canvas.width}px`;
    this.canvas.style.height = `${this.canvas.height}px`;
  }

  // ---------- background ----------

  drawBackground(ctx, stageIndex, scrollPx, time) {
    const stage = STAGES[stageIndex];
    const grad = ctx.createLinearGradient(0, 0, 0, CONFIG.viewHeight);
    grad.addColorStop(0, stage.sky[0]);
    grad.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);

    // Low autumn sun.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(820, 84, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(820, 84, 52, 0, Math.PI * 2);
    ctx.fill();

    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
    for (const cloud of this.clouds) {
      const cx = (((cloud.x - scrollPx * 0.08 - time * 6) % 1100) + 1100) % 1100 - 80;
      ctx.beginPath();
      ctx.ellipse(cx, cloud.y, 42 * cloud.s, 15 * cloud.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 26 * cloud.s, cloud.y + 5, 30 * cloud.s, 12 * cloud.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 28 * cloud.s, cloud.y + 6, 26 * cloud.s, 11 * cloud.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rolling hills, two parallax layers.
    for (const [color, factor, baseY] of [
      [CONFIG.palette.hillFar, 0.25, 400],
      [CONFIG.palette.hillNear, 0.5, 430],
    ]) {
      ctx.fillStyle = color;
      for (const hill of this.hills) {
        const hx = (((hill.x - scrollPx * factor) % 1120) + 1120) % 1120 - 80;
        ctx.beginPath();
        ctx.arc(hx, baseY + 60, hill.r, Math.PI, 0);
        ctx.fill();
      }
    }

    // Kitchen stage: a brick wall and a window instead of open fields.
    if (stageIndex === 2) {
      ctx.fillStyle = '#b56a42';
      ctx.fillRect(0, 120, CONFIG.viewWidth, 200);
      ctx.strokeStyle = 'rgba(90, 40, 20, 0.5)';
      ctx.lineWidth = 2;
      for (let y = 140; y < 320; y += 26) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CONFIG.viewWidth, y);
        ctx.stroke();
      }
      for (let y = 140; y < 320; y += 26) {
        for (let x = (y % 52 === 0 ? 0 : 30); x < CONFIG.viewWidth; x += 60) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + 26);
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#ffd9a0';
      roundRect(ctx, 70, 60, 150, 90, 8);
      ctx.fill();
      ctx.fillStyle = '#7a3b1e';
      ctx.fillRect(138, 60, 10, 90);
      ctx.fillRect(70, 100, 150, 10);
    }

    // Ground.
    ctx.fillStyle = CONFIG.palette.ground;
    ctx.fillRect(0, CONFIG.groundY, CONFIG.viewWidth, CONFIG.viewHeight - CONFIG.groundY);
    ctx.fillStyle = CONFIG.palette.groundTop;
    ctx.fillRect(0, CONFIG.groundY, CONFIG.viewWidth, 10);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let x = -((scrollPx * 1) % 46); x < CONFIG.viewWidth; x += 46) {
      ctx.fillRect(x, CONFIG.groundY + 26, 22, 4);
      ctx.fillRect(x + 12, CONFIG.groundY + 52, 18, 4);
    }
  }

  // ---------- actors ----------

  drawTurkey(ctx, turkey, time) {
    const legSwing = Math.sin(turkey.runCycle * 2) * (turkey.onGround ? 9 : 3);
    const bob = turkey.onGround ? Math.abs(Math.sin(turkey.runCycle * 2)) * 2 : 0;
    const squashY = turkey.squash > 0 ? 1 + turkey.squash * 1.4 : 1;
    const squashX = turkey.squash > 0 ? 1 - turkey.squash : 1;
    const cx = turkey.x;
    const bottom = turkey.bottom;
    const top = turkey.top + bob;

    ctx.save();
    if (turkey.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.translate(cx, bottom);
    ctx.scale(squashX, squashY);

    // Legs.
    ctx.strokeStyle = '#e8862e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -14);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();

    // Tail feathers, fanned behind.
    const featherColors = ['#8a4b2d', '#a85c33', '#c97a3e', '#7c3f26', '#b56a42'];
    for (let i = 0; i < 5; i++) {
      const angle = -0.9 + i * 0.45;
      ctx.save();
      ctx.translate(-22, -34);
      ctx.rotate(angle);
      ctx.fillStyle = featherColors[i];
      ctx.beginPath();
      ctx.ellipse(-14, 0, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Body.
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(0, -30, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a30';
    ctx.beginPath();
    ctx.ellipse(2, -26, 24, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wing.
    ctx.fillStyle = '#5d3a1e';
    ctx.beginPath();
    ctx.ellipse(-2 + Math.sin(turkey.runCycle * 2) * 2, -28, 16, 11, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Neck and head.
    ctx.fillStyle = '#c98d5f';
    ctx.beginPath();
    ctx.ellipse(20, -56, 9, 18, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b48a';
    ctx.beginPath();
    ctx.arc(26, -72, 12, 0, Math.PI * 2);
    ctx.fill();

    // Beak, wattle and eye.
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(36, -74);
    ctx.lineTo(50, -70);
    ctx.lineTo(36, -66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d43d2a';
    ctx.beginPath();
    ctx.ellipse(33, -62, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(29, -75, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // The turkey's brave little head feather.
    ctx.strokeStyle = '#5d3a1e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(26, -84);
    ctx.quadraticCurveTo(30, -94, 24, -98);
    ctx.stroke();
    void top;
    ctx.restore();
  }

  drawFarmer(ctx, farmer, time) {
    if (!farmer.visible) return;
    const legSwing = Math.sin(farmer.runCycle * 2) * 11;
    const cx = farmer.x;
    const bottom = CONFIG.groundY;
    ctx.save();
    ctx.translate(cx, bottom);

    // Legs and boots.
    ctx.strokeStyle = '#3a2c1e';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -52);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    ctx.fillStyle = '#2c2115';
    ctx.fillRect(-14 + legSwing, -6, 16, 7);
    ctx.fillRect(-2 - legSwing, -6, 16, 7);

    // Overalls.
    ctx.fillStyle = '#3f6fb5';
    roundRect(ctx, -16, -92, 32, 44, 6);
    ctx.fill();
    ctx.fillStyle = '#355e9c';
    ctx.fillRect(-16, -92, 7, 44);
    ctx.fillRect(9, -92, 7, 44);

    // Shirt and arms reaching forward.
    ctx.fillStyle = '#c94f3d';
    roundRect(ctx, -18, -122, 36, 36, 8);
    ctx.fill();
    const reach = farmer.reach > 0 ? 10 : 0;
    ctx.strokeStyle = '#c94f3d';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(12, -112);
    ctx.lineTo(34 + reach, -104 + Math.sin(time * 9) * 3);
    ctx.moveTo(12, -100);
    ctx.lineTo(32 + reach, -90);
    ctx.stroke();

    // Head, beard, angry brows.
    ctx.fillStyle = '#e8b48a';
    ctx.beginPath();
    ctx.arc(0, -136, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e4d8';
    ctx.beginPath();
    ctx.ellipse(2, -124, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1d';
    ctx.beginPath();
    ctx.arc(6, -139, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1d1d1d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(1, -146);
    ctx.lineTo(11, -142);
    ctx.stroke();

    // Straw hat.
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(0, -148, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9b84f';
    ctx.beginPath();
    ctx.ellipse(0, -152, 13, 8, 0, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  }

  // ---------- obstacles and pickups ----------

  drawObstacle(ctx, ob, time) {
    const { x, y, w, h } = ob;
    if (ob.kind === 'fence') {
      ctx.fillStyle = '#7a4a22';
      ctx.fillRect(x, y, 6, h);
      ctx.fillRect(x + w - 6, y, 6, h);
      ctx.fillStyle = '#9c6234';
      ctx.fillRect(x - 4, y + 12, w + 8, 9);
      ctx.fillRect(x - 4, y + 38, w + 8, 9);
      ctx.fillStyle = '#b5773a';
      ctx.fillRect(x - 4, y + 12, w + 8, 3);
    } else if (ob.kind === 'haybale') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b57f22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, w / 2 - 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, w / 2 - 15, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ob.kind === 'branch') {
      const sway = Math.sin(ob.swing) * 3;
      ctx.strokeStyle = '#5d3a1e';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 8, y + 4);
      ctx.quadraticCurveTo(x + w / 2, y - 8, x + w + 8, y + 6);
      ctx.stroke();
      ctx.fillStyle = '#c96a2e';
      for (let i = 0; i < 5; i++) {
        const lx = x + 4 + i * 9 + sway;
        ctx.beginPath();
        ctx.ellipse(lx, y + h - 8, 8, 5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ob.kind === 'knife') {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(ob.falling ? 0.12 : Math.sin(ob.swing) * 0.18);
      // Blade.
      ctx.fillStyle = '#dfe6ea';
      ctx.beginPath();
      ctx.moveTo(-6, -h / 2);
      ctx.lineTo(6, -h / 2);
      ctx.lineTo(0, h / 2 - 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9aa7ad';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -h / 2 + 4);
      ctx.lineTo(0, h / 2 - 14);
      ctx.stroke();
      // Handle.
      ctx.fillStyle = '#3a2c1e';
      roundRect(ctx, -6, h / 2 - 14, 12, 16, 3);
      ctx.fill();
      ctx.restore();
      if (!ob.falling && ob.y < 0) {
        // Telegraph: a glint where the knife will land.
        ctx.fillStyle = 'rgba(255, 60, 40, 0.5)';
        ctx.beginPath();
        ctx.moveTo(x + w / 2 - 12, CONFIG.groundY - 6);
        ctx.lineTo(x + w / 2 + 12, CONFIG.groundY - 6);
        ctx.lineTo(x + w / 2, CONFIG.groundY + 12);
        ctx.closePath();
        ctx.fill();
      }
    } else if (ob.kind === 'oven') {
      // The dreaded oven, door open, fire inside.
      ctx.fillStyle = '#4a4a52';
      roundRect(ctx, x, y, w, h, 8);
      ctx.fill();
      ctx.fillStyle = '#2c2c33';
      roundRect(ctx, x + 10, y + 14, w - 20, h - 26, 6);
      ctx.fill();
      const flicker = Math.sin(time * 14) * 4;
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(x + 22, y + h - 16);
      ctx.quadraticCurveTo(x + w / 2, y + 30 + flicker, x + w - 22, y + h - 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd23d';
      ctx.beginPath();
      ctx.moveTo(x + 34, y + h - 16);
      ctx.quadraticCurveTo(x + w / 2, y + 52 + flicker, x + w - 34, y + h - 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8a8a94';
      ctx.fillRect(x + 16, y - 6, w - 32, 8);
      ctx.fillStyle = '#ff5a3c';
      ctx.beginPath();
      ctx.arc(x + w / 2, y - 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCorn(ctx, corn, time) {
    const bobY = Math.sin(corn.bob + time * 2) * 3;
    ctx.save();
    ctx.translate(corn.x, corn.y + bobY);
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 13, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a41f';
    for (let i = -1; i <= 1; i++) {
      ctx.fillRect(i * 5 - 1, -9, 2, 18);
    }
    ctx.fillStyle = '#5da24a';
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.quadraticCurveTo(-14, -18, -6, -20);
    ctx.quadraticCurveTo(-4, -12, -2, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---------- HUD and screens ----------

  drawHud(ctx, state) {
    ctx.save();
    // Top bar.
    ctx.fillStyle = 'rgba(30, 18, 8, 0.72)';
    roundRect(ctx, 12, 10, CONFIG.viewWidth - 24, 52, 12);
    ctx.fill();

    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${state.score}`, 26, 37);

    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(`${state.distance}m`, 250, 37);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText(`of ${CONFIG.escapeDistanceMeters}m to freedom`, 330, 38);

    // Stage name.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(state.stageName, 640, 30);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('Thanksgiving is coming… run!', 640, 48);

    // Hearts: two lobes and a point, drawn small but unmistakable.
    ctx.textAlign = 'right';
    for (let i = 0; i < CONFIG.startLives; i++) {
      const hx = 922 - i * 32;
      const hy = 36;
      ctx.fillStyle = i < state.lives ? '#ff5a6e' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(hx - 6, hy - 2, 6.5, 0, Math.PI * 2);
      ctx.arc(hx + 6, hy - 2, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx - 12, hy - 1);
      ctx.lineTo(hx + 12, hy - 1);
      ctx.lineTo(hx, hy + 12);
      ctx.closePath();
      ctx.fill();
    }

    // Farmer proximity: a red bar that fills as he closes in.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 12, 70, 220, 10, 5);
    ctx.fill();
    ctx.fillStyle = state.farmerCloseness > 0.75 ? '#ff3b30' : '#ffb13d';
    roundRect(ctx, 12, 70, 220 * state.farmerCloseness, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(state.farmerCloseness > 0.75 ? 'THE FARMER IS RIGHT BEHIND YOU!' : 'Farmer', 238, 76);

    // Distance progress to the forest.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 12, 512, CONFIG.viewWidth - 24, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#5da24a';
    roundRect(ctx, 12, 512, (CONFIG.viewWidth - 24) * state.progress, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('🌲 THE FOREST', 948, 506);
    ctx.restore();
  }

  panel(ctx, title, lines, accent) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
    ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
    ctx.fillStyle = '#fff6e0';
    roundRect(ctx, 190, 96, 580, 348, 18);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    roundRect(ctx, 190, 96, 580, 348, 18);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5d3a1e';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(title, 480, 160);
    ctx.fillStyle = '#7a4a22';
    ctx.font = '19px system-ui, sans-serif';
    let y = 208;
    for (const line of lines) {
      ctx.fillText(line, 480, y);
      y += 32;
    }
    ctx.restore();
  }

  button(ctx, x, y, w, h, label, accent) {
    ctx.save();
    ctx.fillStyle = accent;
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
    ctx.restore();
    return { x, y, w, h };
  }
}

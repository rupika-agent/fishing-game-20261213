// Every pixel of Duskline Lake, drawn with Canvas 2D: sky and water per time of day, the bank
// and the angler, the rod and its line, the bobber, each species drawn to look like itself,
// and the interface (HUD, tension meter, catch log, cards and shop) kept off the open water.
import {
  FIGHT, PHASE_CAST, PHASE_CAUGHT, PHASE_DAYEND, PHASE_FIGHT, PHASE_LOST, PHASE_SELECT, PHASE_SHOP,
  PHASE_WAIT, SHOP_ITEMS, SKIES, SPOTS, TIMES, VIEW, WATER_TOP,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const ROD_TIP = { x: 218, y: 268 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');

  function drawSky(state) {
    const sky = SKIES[TIMES[state.time].id];
    const g = ctx.createLinearGradient(0, 0, 0, WATER_TOP);
    g.addColorStop(0, sky.top);
    g.addColorStop(0.55, sky.mid);
    g.addColorStop(1, sky.low);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.width, WATER_TOP);
    // Sun (or low dusk sun) with a soft halo.
    const sx = sky.sunX * VIEW.width;
    const sy = sky.sunY * WATER_TOP;
    const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 120);
    halo.addColorStop(0, sky.sun);
    halo.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sx - 130, sy - 130, 260, 260);
    ctx.fillStyle = sky.sun;
    ctx.beginPath();
    ctx.arc(sx, sy, 30, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = sky.cloud;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + state.elapsed * (6 + i * 2)) % 1500) - 110;
      const cy = 60 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 90, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 55, cy + 8, 60, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (TIMES[state.time].id === 'dusk') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 24; i += 1) {
        const px = (i * 197.3) % VIEW.width;
        const py = (i * 89.7) % 150;
        ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(state.elapsed * 0.8 + i));
        ctx.fillRect(px, py, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawTreeline() {
    ctx.fillStyle = '#1d2b22';
    ctx.beginPath();
    ctx.moveTo(0, WATER_TOP);
    for (let x = 0; x <= VIEW.width; x += 40) {
      const h = 34 + 22 * Math.sin(x * 0.021) + 12 * Math.sin(x * 0.053 + 2);
      ctx.lineTo(x, WATER_TOP - h);
    }
    ctx.lineTo(VIEW.width, WATER_TOP);
    ctx.closePath();
    ctx.fill();
    // A few pine silhouettes.
    ctx.fillStyle = '#16241c';
    for (let i = 0; i < 9; i += 1) {
      const x = 60 + i * 140 + (i % 3) * 22;
      const h = 52 + (i % 4) * 12;
      ctx.beginPath();
      ctx.moveTo(x, WATER_TOP - 30);
      ctx.lineTo(x - 16, WATER_TOP - 30 + h * 0.55);
      ctx.lineTo(x - 8, WATER_TOP - 30 + h * 0.55);
      ctx.lineTo(x - 20, WATER_TOP - 30 + h);
      ctx.lineTo(x + 20, WATER_TOP - 30 + h);
      ctx.lineTo(x + 8, WATER_TOP - 30 + h * 0.55);
      ctx.lineTo(x + 16, WATER_TOP - 30 + h * 0.55);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawBank(state) {
    // Grassy bank the angler stands on, sloping into the water.
    const g = ctx.createLinearGradient(0, 330, 0, WATER_TOP + 10);
    g.addColorStop(0, '#4a7a3d');
    g.addColorStop(1, '#2c4a26');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 356);
    ctx.quadraticCurveTo(180, 330, 330, 372);
    ctx.lineTo(330, WATER_TOP + 6);
    ctx.lineTo(0, WATER_TOP + 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, WATER_TOP + 4);
    ctx.quadraticCurveTo(180, WATER_TOP - 8, 330, WATER_TOP + 2);
    ctx.stroke();
    // Reeds at the water's edge.
    ctx.strokeStyle = '#3d6b34';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i += 1) {
      const x = 300 + i * 14 + Math.sin(i * 2.4) * 6;
      ctx.beginPath();
      ctx.moveTo(x, WATER_TOP + 2);
      ctx.quadraticCurveTo(x + 6, WATER_TOP - 26, x + 2, WATER_TOP - 44 - (i % 3) * 8);
      ctx.stroke();
    }
  }

  function drawWater(state) {
    const sky = SKIES[TIMES[state.time].id];
    const g = ctx.createLinearGradient(0, WATER_TOP, 0, VIEW.height);
    g.addColorStop(0, sky.water[0]);
    g.addColorStop(1, sky.water[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, WATER_TOP, VIEW.width, VIEW.height - WATER_TOP);
    // Sun glitter on the water.
    const sx = sky.sunX * VIEW.width;
    ctx.fillStyle = 'rgba(255,220,150,0.20)';
    for (let i = 0; i < 26; i += 1) {
      const w = 30 + ((i * 37) % 90);
      const y = WATER_TOP + 12 + i * 10;
      const x = sx + Math.sin(state.elapsed * 0.9 + i * 1.7) * (10 + i * 3) - w / 2;
      ctx.fillRect(x, y, w, 2.5);
    }
    // Moving wave strokes.
    ctx.strokeStyle = 'rgba(255,255,255,0.13)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 7; row += 1) {
      const y = WATER_TOP + 26 + row * 36;
      ctx.beginPath();
      for (let x = 0; x <= VIEW.width; x += 16) {
        const yy = y + Math.sin(x * 0.02 + state.elapsed * 1.4 + row * 1.3) * 3;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Lily pads at Lily Bay (and a couple drifting anywhere).
    const pads = SPOTS[state.spot].id === 'lilies'
      ? [[980, 560, 46], [1060, 610, 38], [900, 640, 34], [1140, 540, 30], [760, 660, 26]]
      : [[1120, 640, 26], [420, 660, 20]];
    for (const [px, py, pr] of pads) {
      ctx.fillStyle = '#2f6b2f';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0.3, Math.PI * 2 - 0.3);
      ctx.lineTo(px, py);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(px - pr * 0.3, py - pr * 0.3, pr * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // The old pier's posts when that spot is picked.
    if (SPOTS[state.spot].id === 'pier') {
      ctx.fillStyle = '#5a4632';
      for (const px of [560, 640, 720]) {
        ctx.fillRect(px, WATER_TOP - 6, 14, 60);
        ctx.beginPath();
        ctx.arc(px + 7, WATER_TOP - 6, 9, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = '#6b543a';
      ctx.fillRect(540, WATER_TOP - 10, 210, 12);
    }
    // Ambient fish shadows cruising below.
    for (const a of state.ambient) {
      ctx.fillStyle = `rgba(8,20,32,${0.35 * a.depth})`;
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, a.size, a.size * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawAngler(state) {
    const fighting = state.phase === PHASE_FIGHT && state.fish;
    const bend = fighting ? Math.min(26, state.fish.tension * 0.22) : 4;
    const tipX = ROD_TIP.x + (fighting ? 26 : 0);
    const tipY = ROD_TIP.y + bend;
    // Angler silhouette on the bank.
    ctx.fillStyle = '#20242c';
    ctx.beginPath();
    ctx.arc(150, 300, 17, 0, Math.PI * 2); // head
    ctx.fill();
    ctx.fillRect(136, 316, 30, 62); // torso
    ctx.fillRect(138, 376, 12, 46); // legs
    ctx.fillRect(154, 376, 12, 46);
    ctx.fillStyle = '#7a4a2a'; // hat
    ctx.beginPath();
    ctx.ellipse(150, 288, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(138, 276, 24, 12);
    // Rod: from hands to the tip, bending with the fight.
    ctx.strokeStyle = '#3a2c1e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(168, 336);
    ctx.quadraticCurveTo(196, 300, tipX, tipY);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(168, 336);
    ctx.quadraticCurveTo(196, 300, tipX, tipY);
    ctx.stroke();
    return { x: tipX, y: tipY };
  }

  function drawLine(state, tip) {
    const fighting = state.phase === PHASE_FIGHT && state.fish;
    const end = fighting ? { x: state.fish.x, y: state.fish.y } : { x: state.bobber.x, y: state.bobber.y };
    const inWater = state.phase === PHASE_CAST || state.phase === PHASE_WAIT || fighting;
    if (!inWater) return;
    const taut = fighting;
    const sag = taut ? 6 : 26;
    const mx = (tip.x + end.x) / 2;
    const my = Math.min(tip.y, end.y) - sag + (taut ? 0 : 18);
    ctx.strokeStyle = fighting && state.fish.tension > 80 ? '#ff5a4a' : 'rgba(240,240,220,0.85)';
    ctx.lineWidth = fighting ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(mx, my, end.x, end.y);
    ctx.stroke();
    if (fighting && state.fish.running > 0) {
      // The line shivers while the fish runs.
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(mx + Math.sin(state.elapsed * 40) * 5, my, end.x, end.y);
      ctx.stroke();
    }
  }

  function drawBobber(state) {
    if (state.phase !== PHASE_WAIT && state.phase !== PHASE_CAST) return;
    const dip = state.bobber.dip * 7;
    const bobY = state.bobber.y + dip + Math.sin(state.elapsed * 2.2) * 2;
    // Ripple rings around the bobber.
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i += 1) {
      const r = 12 + ((state.elapsed * 22 + i * 18) % 36);
      ctx.globalAlpha = 0.5 * (1 - r / 48);
      ctx.beginPath();
      ctx.ellipse(state.bobber.x, bobY + 4, r, r * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#d23c2e';
    ctx.beginPath();
    ctx.arc(state.bobber.x, bobY - 4, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f5f0e0';
    ctx.beginPath();
    ctx.arc(state.bobber.x, bobY + 2, 9, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(state.bobber.x - 1, bobY - 16, 2, 8);
  }

  function drawFishShape(species, x, y, size, angle, alpha, jumping) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    const len = 46 * size;
    const hgt = 15 * size;
    // Tail.
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(-len * 0.68, -hgt * 0.9);
    ctx.lineTo(-len * 0.68, hgt * 0.9);
    ctx.closePath();
    ctx.fill();
    // Body.
    const g = ctx.createLinearGradient(0, -hgt, 0, hgt);
    g.addColorStop(0, species.body);
    g.addColorStop(1, species.belly);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.5, hgt, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dorsal fin.
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.moveTo(-len * 0.1, -hgt * 0.85);
    ctx.quadraticCurveTo(len * 0.08, -hgt * 1.7, len * 0.22, -hgt * 0.8);
    ctx.closePath();
    ctx.fill();
    // Species markings.
    ctx.fillStyle = 'rgba(20,20,20,0.45)';
    if (species.pattern === 'bars') {
      for (let i = 0; i < 5; i += 1) ctx.fillRect(-len * 0.28 + i * len * 0.13, -hgt * 0.8, len * 0.05, hgt * 1.6);
    } else if (species.pattern === 'spots') {
      for (let i = 0; i < 8; i += 1) {
        ctx.beginPath();
        ctx.arc(-len * 0.3 + (i % 4) * len * 0.2, (i < 4 ? -1 : 1) * hgt * 0.4, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(220,90,110,0.7)';
      ctx.fillRect(-len * 0.45, -2, len * 0.9, 4);
    } else if (species.pattern === 'jaw') {
      ctx.beginPath();
      ctx.moveTo(len * 0.42, 0);
      ctx.lineTo(len * 0.2, -hgt * 0.3);
      ctx.lineTo(len * 0.2, hgt * 0.3);
      ctx.closePath();
      ctx.fill();
    } else if (species.pattern === 'patches') {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(-len * 0.25 + i * len * 0.25, -hgt * 0.3, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'gill') {
      ctx.fillStyle = 'rgba(40,60,120,0.8)';
      ctx.beginPath();
      ctx.ellipse(len * 0.28, -hgt * 0.2, 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Whiskers for the catfish.
    if (species.pattern === 'whiskers') {
      ctx.strokeStyle = 'rgba(20,20,30,0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(len * 0.48, -3);
      ctx.quadraticCurveTo(len * 0.62, -10, len * 0.72, -14);
      ctx.moveTo(len * 0.48, 3);
      ctx.quadraticCurveTo(len * 0.62, 10, len * 0.72, 14);
      ctx.stroke();
    }
    // Eye.
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(len * 0.32, -hgt * 0.25, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(len * 0.33, -hgt * 0.3, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (jumping) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, WATER_TOP + 6, 26, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawFightFish(state) {
    const f = state.fish;
    if (!f) return;
    const jumping = f.jumping > 0;
    const angle = jumping ? -0.5 : Math.sin(f.wiggle) * 0.18 + (f.running > 0 ? -0.12 : 0);
    const alpha = jumping ? 1 : 0.92;
    drawFishShape(f.species, f.x, f.y, f.species.size, angle, alpha, jumping);
    if (!jumping) {
      // Bubbles and a swirl where the fish is working below.
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 3; i += 1) {
        const bx = f.x - 20 + i * 16 + Math.sin(state.elapsed * 3 + i * 2) * 5;
        ctx.beginPath();
        ctx.arc(bx, f.y - 18 - ((state.elapsed * 30 + i * 14) % 30), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.fillStyle = `rgba(230,245,255,${Math.max(0, p.life / p.max)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- Interface ---

  function panel(x, y, w, h, alpha = 0.88) {
    ctx.fillStyle = `rgba(16,22,32,${alpha})`;
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawHud(state, best) {
    panel(0, 0, VIEW.width, 52, 0.92);
    text(ctx, 'DUSKLINE LAKE', 20, 27, 21, '#ffd98a', 'left', 800);
    text(ctx, `${SPOTS[state.spot].name} · ${TIMES[state.time].name}`, 250, 27, 15, '#b9c4d4');
    text(ctx, `Caught ${state.catches.length}`, 560, 27, 17, '#eef1f5', 'left', 700);
    text(ctx, `Day value $${state.dayValue}`, 700, 27, 17, '#8fe388', 'left', 700);
    text(ctx, `Purse $${state.money}`, 880, 27, 17, '#ffd98a', 'left', 700);
    text(ctx, `Casts left ${state.castsLeft}`, 1030, 27, 17, '#eef1f5', 'left', 700);
    text(ctx, `Best day $${best}`, 1180, 27, 14, '#8b93a3', 'left', 600);
  }

  function drawTension(state) {
    const f = state.fish;
    if (!f) return;
    const x = 340;
    const y = 664;
    const w = 600;
    const h = 18;
    panel(x - 16, y - 30, w + 32, 66, 0.8);
    text(ctx, 'LINE TENSION', x, y - 16, 12, '#b9c4d4', 'left', 700);
    // Zones: green safe, amber strain, red snap. The snap line comes from the
    // same FIGHT.snapBase the rules use, so the meter can never drift from them.
    const snap = FIGHT.snapBase + (state.gear.line ? 20 : 0);
    ctx.fillStyle = '#2e9e5b';
    ctx.fillRect(x, y, (w * 55) / 140, h);
    ctx.fillStyle = '#e8a020';
    ctx.fillRect(x + (w * 55) / 140, y, (w * (snap - 55)) / 140, h);
    ctx.fillStyle = '#d23c2e';
    ctx.fillRect(x + (w * snap) / 140, y, w - (w * snap) / 140, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.strokeRect(x, y, w, h);
    const mx = x + (w * Math.min(140, f.tension)) / 140;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(mx, y - 6);
    ctx.lineTo(mx - 6, y - 14);
    ctx.lineTo(mx + 6, y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(mx - 2, y, 4, h);
    text(ctx, `${Math.round(f.tension)}`, x + w + 12, y + h / 2, 16, '#fff', 'left', 800);
    const dist = Math.max(0, Math.round(f.distance));
    text(ctx, `${f.species.name} · ${dist}m of line out${f.running > 0 ? ' · IT IS RUNNING — let go!' : ''}`,
      640, y - 16, 13, f.running > 0 ? '#ff8a7a' : '#dfe6ef', 'center', 700);
  }

  function drawCatchLog(state) {
    if (state.catches.length === 0) return;
    const w = 268;
    const rows = Math.min(5, state.catches.length);
    const h = 34 + rows * 24;
    const x = VIEW.width - w - 16;
    const y = 64;
    panel(x, y, w, h, 0.82);
    text(ctx, `TODAY'S CATCH — $${state.dayValue}`, x + 14, y + 18, 13, '#ffd98a', 'left', 800);
    const recent = state.catches.slice(-5);
    recent.forEach((c, i) => {
      text(ctx, `${c.name} ${c.kg.toFixed(2)}kg`, x + 14, y + 44 + i * 24, 13, '#eef1f5', 'left', 600);
      text(ctx, `$${c.value}`, x + w - 14, y + 44 + i * 24, 13, '#8fe388', 'right', 700);
    });
  }

  function drawHint(state) {
    // Hints belong to the open-water phases; the panel screens carry their own text.
    if (state.phase !== PHASE_CAST && state.phase !== PHASE_WAIT && state.phase !== PHASE_FIGHT) return;
    if (state.messageTimer <= 0 || !state.message) return;
    const alpha = Math.min(1, state.messageTimer);
    ctx.globalAlpha = alpha;
    panel(VIEW.width / 2 - 380, 96, 760, 40, 0.75);
    text(ctx, state.message, VIEW.width / 2, 117, 16, '#fff', 'center', 600);
    ctx.globalAlpha = 1;
  }

  function drawStrike(state) {
    if (state.phase !== PHASE_WAIT || !state.wait.bite) return;
    const pulse = 1 + Math.sin(state.elapsed * 14) * 0.06;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(pulse, pulse);
    ctx.font = `800 64px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20,10,0,0.8)';
    ctx.strokeText('STRIKE!', 0, 0);
    ctx.fillStyle = '#ffd23c';
    ctx.fillText('STRIKE!', 0, 0);
    ctx.restore();
    text(ctx, 'Press SPACE or CLICK now!', 640, 348, 20, '#fff', 'center', 700);
  }

  function cardButton(x, y, w, h, title, blurb, selected, key) {
    ctx.fillStyle = selected ? 'rgba(255,217,138,0.95)' : 'rgba(16,22,32,0.88)';
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd98a' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    const tc = selected ? '#1a2230' : '#eef1f5';
    const bc = selected ? '#4a3a20' : '#b9c4d4';
    text(ctx, title, x + 16, y + 30, 19, tc, 'left', 800);
    // Blurb may be long: split on the first sentence break if needed.
    const words = blurb.split(' ');
    let line1 = '';
    let line2 = '';
    for (const word of words) {
      if ((line1 + ' ' + word).trim().length <= 26) line1 = (line1 + ' ' + word).trim();
      else line2 = (line2 + ' ' + word).trim();
    }
    text(ctx, line1, x + 16, y + 56, 12, bc, 'left', 500);
    if (line2) text(ctx, line2, x + 16, y + 74, 12, bc, 'left', 500);
    if (key) text(ctx, key, x + w - 16, y + 30, 13, bc, 'right', 700);
  }

  function drawSelect(state) {
    panel(280, 84, 720, 470, 0.9);
    text(ctx, 'DUSKLINE LAKE', 640, 122, 34, '#ffd98a', 'center', 800);
    text(ctx, 'One day, ten casts. Pick where — and when — to fish.', 640, 152, 15, '#dfe6ef', 'center', 500);
    text(ctx, 'WHERE TO FISH  (keys 1–3)', 312, 196, 13, '#8b93a3', 'left', 700);
    SPOTS.forEach((s, i) => cardButton(312 + i * 232, 208, 216, 96, s.name, s.blurb, state.spot === i, `${i + 1}`));
    text(ctx, 'WHEN TO FISH  (keys Q / W / E)', 312, 344, 13, '#8b93a3', 'left', 700);
    TIMES.forEach((t, i) => cardButton(312 + i * 232, 356, 216, 96, t.name, t.blurb, state.time === i, ['Q', 'W', 'E'][i]));
    // Cast button.
    ctx.fillStyle = '#2e9e5b';
    roundRect(ctx, 490, 478, 300, 52, 12);
    ctx.fill();
    text(ctx, `CAST  —  ${state.castsLeft} casts left`, 640, 505, 20, '#fff', 'center', 800);
    text(ctx, 'Click the water to cast there, or press Space.', 640, 540, 12, '#8b93a3', 'center', 500);
  }

  function drawShop(state) {
    panel(280, 84, 720, 500, 0.92);
    text(ctx, 'TACKLE SHOP', 640, 122, 30, '#ffd98a', 'center', 800);
    text(ctx, `Purse $${state.money}  ·  Day value $${state.dayValue}  ·  ${state.catches.length} fish caught`, 640, 152, 15, '#dfe6ef', 'center', 600);
    SHOP_ITEMS.forEach((item, i) => {
      const y = 176 + i * 62;
      const owned = state.gear[item.id];
      const afford = state.money >= item.cost;
      ctx.fillStyle = owned ? 'rgba(46,158,91,0.35)' : 'rgba(255,255,255,0.06)';
      roundRect(ctx, 312, y, 656, 52, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.stroke();
      text(ctx, item.name, 330, y + 18, 16, '#eef1f5', 'left', 700);
      text(ctx, item.blurb, 330, y + 38, 12, '#b9c4d4', 'left', 500);
      text(ctx, owned ? 'OWNED' : `$${item.cost}`, 950, y + 26, 16, owned ? '#8fe388' : afford ? '#ffd98a' : '#8b93a3', 'right', 800);
    });
    ctx.fillStyle = '#2e9e5b';
    roundRect(ctx, 430, 500, 180, 48, 12);
    ctx.fill();
    text(ctx, 'NEXT CAST', 520, 525, 18, '#fff', 'center', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    roundRect(ctx, 640, 500, 180, 48, 12);
    ctx.fill();
    text(ctx, 'END DAY', 730, 525, 18, '#eef1f5', 'center', 800);
    text(ctx, 'Click an item to buy it. Space continues.', 640, 566, 12, '#8b93a3', 'center', 500);
  }

  function drawCaught(state) {
    const c = state.lastCatch;
    if (!c) return;
    panel(440, 190, 400, 260, 0.93);
    text(ctx, 'CAUGHT!', 640, 226, 30, '#8fe388', 'center', 800);
    text(ctx, c.name, 640, 268, 24, '#fff', 'center', 800);
    text(ctx, `${c.kg.toFixed(2)} kg  ·  ${c.spot} at ${c.time}`, 640, 300, 15, '#dfe6ef', 'center', 500);
    text(ctx, `Worth $${c.value}`, 640, 338, 22, '#ffd98a', 'center', 800);
    text(ctx, `Day total $${state.dayValue}  ·  ${state.catches.length} fish`, 640, 370, 14, '#b9c4d4', 'center', 600);
    ctx.fillStyle = '#2e9e5b';
    roundRect(ctx, 540, 398, 200, 40, 10);
    ctx.fill();
    text(ctx, 'CONTINUE', 640, 419, 16, '#fff', 'center', 800);
  }

  function drawLost(state) {
    panel(440, 230, 400, 180, 0.93);
    text(ctx, 'IT GOT AWAY', 640, 266, 28, '#ff8a7a', 'center', 800);
    text(ctx, state.lastLoss, 640, 306, 14, '#dfe6ef', 'center', 500);
    text(ctx, 'Press Space to keep fishing', 640, 346, 14, '#b9c4d4', 'center', 600);
    ctx.fillStyle = '#2e9e5b';
    roundRect(ctx, 540, 366, 200, 34, 10);
    ctx.fill();
    text(ctx, 'CONTINUE', 640, 384, 15, '#fff', 'center', 800);
  }

  function drawDayEnd(state) {
    panel(300, 80, 680, 520, 0.94);
    text(ctx, 'THE DAY IS DONE', 640, 120, 32, '#ffd98a', 'center', 800);
    text(ctx, `You caught ${state.catches.length} fish for $${state.dayValue}.`, 640, 156, 17, '#eef1f5', 'center', 600);
    const best = state.catches.reduce((b, c) => (b === null || c.value > b.value ? c : b), null);
    if (best) text(ctx, `Best catch: ${best.name}, ${best.kg.toFixed(2)} kg — $${best.value}`, 640, 184, 15, '#8fe388', 'center', 600);
    text(ctx, '— Catch log —', 640, 216, 13, '#8b93a3', 'center', 700);
    state.catches.slice(0, 8).forEach((c, i) => {
      text(ctx, `${c.name} — ${c.kg.toFixed(2)} kg — ${c.spot}, ${c.time}`, 360, 244 + i * 26, 14, '#eef1f5', 'left', 500);
      text(ctx, `$${c.value}`, 920, 244 + i * 26, 14, '#8fe388', 'right', 700);
    });
    if (state.catches.length > 8) text(ctx, `…and ${state.catches.length - 8} more`, 640, 244 + 8 * 26, 13, '#8b93a3', 'center', 500);
    ctx.fillStyle = '#2e9e5b';
    roundRect(ctx, 490, 520, 300, 52, 12);
    ctx.fill();
    text(ctx, 'FISH ANOTHER DAY', 640, 547, 19, '#fff', 'center', 800);
    text(ctx, 'Press Space or click to start again.', 640, 586, 12, '#8b93a3', 'center', 500);
  }

  function draw(state, best) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawSky(state);
    drawTreeline();
    drawWater(state);
    drawBank(state);
    const tip = drawAngler(state);
    drawLine(state, tip);
    drawBobber(state);
    drawFightFish(state);
    drawParticles(state);
    drawHud(state, best);
    // The catch log lives on the open water; the panel screens show the totals themselves.
    if (state.phase === PHASE_CAST || state.phase === PHASE_WAIT || state.phase === PHASE_FIGHT) drawCatchLog(state);
    if (state.phase === PHASE_FIGHT) drawTension(state);
    drawStrike(state);
    drawHint(state);
    if (state.phase === PHASE_SELECT) drawSelect(state);
    else if (state.phase === PHASE_SHOP) drawShop(state);
    else if (state.phase === PHASE_CAUGHT) drawCaught(state);
    else if (state.phase === PHASE_LOST) drawLost(state);
    else if (state.phase === PHASE_DAYEND) drawDayEnd(state);
    if (state.phase === PHASE_WAIT && !state.wait.bite) {
      text(ctx, 'Wait for the bobber to sink…', 640, 130, 16, 'rgba(255,255,255,0.85)', 'center', 600);
    }
  }

  /** Clickable zones for the current phase, so main.js can route a click. */
  function zonesFor(state) {
    const zones = [];
    if (state.phase === PHASE_SELECT) {
      SPOTS.forEach((s, i) => zones.push({ id: 'spot', data: i, x: 312 + i * 232, y: 208, w: 216, h: 96 }));
      TIMES.forEach((t, i) => zones.push({ id: 'time', data: i, x: 312 + i * 232, y: 356, w: 216, h: 96 }));
      zones.push({ id: 'cast', x: 490, y: 478, w: 300, h: 52 });
    } else if (state.phase === PHASE_SHOP) {
      SHOP_ITEMS.forEach((item, i) => zones.push({ id: 'buy', data: item.id, x: 312, y: 176 + i * 62, w: 656, h: 52 }));
      zones.push({ id: 'next', x: 430, y: 500, w: 180, h: 48 });
      zones.push({ id: 'endday', x: 640, y: 500, w: 180, h: 48 });
    } else if (state.phase === PHASE_CAUGHT) zones.push({ id: 'confirm', x: 540, y: 398, w: 200, h: 40 });
    else if (state.phase === PHASE_LOST) zones.push({ id: 'confirm', x: 540, y: 366, w: 200, h: 34 });
    else if (state.phase === PHASE_DAYEND) zones.push({ id: 'restart', x: 490, y: 520, w: 300, h: 52 });
    return zones;
  }

  return { draw, zonesFor };
}

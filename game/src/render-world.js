// Saltwind Circuit — painting the valley: terrain, water, roads, landmarks.
// Everything is drawn with canvas paths (no images), layered back to front with
// soft shadows, so the world reads at a glance from the follow camera.
import { WORLD, LANDMARKS, ROAD_CURVES, pointOnCurve, LAKE, SEA_Y, terrainAt, seededRandom } from "./world-data.js";

const TERRAIN_COLORS = {
  grass: "#79b264", meadow: "#8fc46e", pinewood: "#5d9455", fen: "#7fae6d",
  sand: "#e8cf8f", snow: "#eef3f6", lake: "#4f9db8", sea: "#35779c",
};

// Pre-scattered decoration, generated once from a fixed seed.
const rand = seededRandom(20261224);
export const PROPS = [];
for (let i = 0; i < 2600; i++) {
  const x = rand() * WORLD.w, y = rand() * WORLD.h;
  const t = terrainAt(x, y);
  if (t === "lake" || t === "sea") continue;
  const nearRoad = ROAD_CURVES.some((c) => {
    for (let s = 0; s <= 8; s++) { const p = pointOnCurve(c, s / 8); if ((p.x - x) ** 2 + (p.y - y) ** 2 < 70 ** 2) return true; }
    return false;
  });
  if (nearRoad) continue;
  const roll = rand();
  let kind = "tuft";
  if (t === "pinewood") kind = roll < 0.75 ? "pine" : "rock";
  else if (t === "snow") kind = roll < 0.4 ? "pine" : roll < 0.7 ? "rock" : "tuft";
  else if (t === "sand") kind = roll < 0.3 ? "cactus" : roll < 0.55 ? "rock" : "tuft";
  else if (t === "fen") kind = roll < 0.5 ? "reed" : roll < 0.8 ? "tuft" : "flower";
  else kind = roll < 0.34 ? "tree" : roll < 0.5 ? "flower" : roll < 0.62 ? "rock" : "tuft";
  PROPS.push({ x, y, kind, s: 0.7 + rand() * 0.9, hue: rand() });
}
PROPS.sort((a, b) => a.y - b.y);

export const COLLIDERS = PROPS.filter((p) => ["tree", "pine", "rock", "cactus"].includes(p.kind))
  .map((p) => ({ x: p.x, y: p.y, r: 16 * p.s }));

function blob(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

export function drawTerrain(ctx, cam, view, time) {
  ctx.fillStyle = TERRAIN_COLORS.grass;
  ctx.fillRect(cam.x, cam.y, view.w, view.h);
  // Biome washes: big soft ellipses the eye reads as regions.
  blob(ctx, 560, 520, 780, 620, TERRAIN_COLORS.pinewood);
  blob(ctx, 1500, 1500, 640, 520, TERRAIN_COLORS.meadow);
  blob(ctx, 1800, 2250, 760, 430, TERRAIN_COLORS.fen);
  blob(ctx, 3120, 2150, 720, 560, TERRAIN_COLORS.sand);
  blob(ctx, 3120, 430, 760, 560, TERRAIN_COLORS.snow);
  blob(ctx, 2600, 1350, 560, 460, "#a9bd6d");
  // Mottle: deterministic speckles for texture at walking pace.
  const r = seededRandom(77);
  ctx.globalAlpha = 0.10;
  for (let i = 0; i < 500; i++) {
    const x = r() * WORLD.w, y = r() * WORLD.h;
    if (x < cam.x - 60 || x > cam.x + view.w + 60 || y < cam.y - 60 || y > cam.y + view.h + 60) continue;
    blob(ctx, x, y, 26 + r() * 60, 14 + r() * 30, r() < 0.5 ? "#ffffff" : "#2c5a2c");
  }
  ctx.globalAlpha = 1;
  drawWater(ctx, time);
  drawPeaks(ctx);
}

function drawWater(ctx, time) {
  // Mirror Lake with a pale shore and drifting sparkle.
  blob(ctx, LAKE.x, LAKE.y, LAKE.rx + 26, LAKE.ry + 22, "#d9c98f");
  const g = ctx.createRadialGradient(LAKE.x - 120, LAKE.y - 90, 60, LAKE.x, LAKE.y, LAKE.rx);
  g.addColorStop(0, "#7fc4d8"); g.addColorStop(1, "#3d8cae");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2); ctx.fill();
  // Southern sea.
  ctx.fillStyle = "#e3d29b";
  ctx.beginPath(); ctx.moveTo(0, SEA_Y + 46);
  for (let x = 0; x <= WORLD.w; x += 120) ctx.lineTo(x, SEA_Y + Math.sin(x * 0.004) * 60 + 40);
  ctx.lineTo(WORLD.w, WORLD.h); ctx.lineTo(0, WORLD.h); ctx.closePath(); ctx.fill();
  const sg = ctx.createLinearGradient(0, SEA_Y, 0, WORLD.h);
  sg.addColorStop(0, "#4b97b8"); sg.addColorStop(1, "#25607f");
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.moveTo(0, SEA_Y + 70);
  for (let x = 0; x <= WORLD.w; x += 120) ctx.lineTo(x, SEA_Y + Math.sin(x * 0.004) * 60 + 66);
  ctx.lineTo(WORLD.w, WORLD.h); ctx.lineTo(0, WORLD.h); ctx.closePath(); ctx.fill();
  // Animated wavelets.
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  const r = seededRandom(9);
  for (let i = 0; i < 90; i++) {
    const inLake = i < 45;
    const x = inLake ? LAKE.x + (r() - 0.5) * LAKE.rx * 1.5 : r() * WORLD.w;
    const y = inLake ? LAKE.y + (r() - 0.5) * LAKE.ry * 1.4 : SEA_Y + 90 + r() * 170;
    const wob = Math.sin(time * 1.6 + i * 1.7) * 7;
    ctx.beginPath(); ctx.moveTo(x + wob, y); ctx.quadraticCurveTo(x + 14 + wob, y - 5, x + 30 + wob, y); ctx.stroke();
  }
}

function drawPeaks(ctx) {
  // Hollow Peaks: a snow-capped ridge framing the north-east.
  const peaks = [[2620, 300, 300], [2920, 190, 380], [3240, 260, 340], [3480, 430, 300], [2780, 560, 240], [3380, 640, 260]];
  for (const [x, y, s] of peaks) {
    ctx.fillStyle = "rgba(70,90,110,0.25)";
    ctx.beginPath(); ctx.moveTo(x - s, y + s * 0.62); ctx.lineTo(x + 14, y + s * 0.62); ctx.lineTo(x, y - s * 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8fa5b5";
    ctx.beginPath(); ctx.moveTo(x - s * 0.72, y + s * 0.55); ctx.lineTo(x + s * 0.72, y + s * 0.55); ctx.lineTo(x, y - s * 0.72); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f4f8fb";
    ctx.beginPath();
    ctx.moveTo(x - s * 0.30, y - s * 0.18); ctx.lineTo(x + s * 0.30, y - s * 0.18);
    ctx.lineTo(x + s * 0.13, y - s * 0.34); ctx.lineTo(x, y - s * 0.72); ctx.lineTo(x - s * 0.14, y - s * 0.36);
    ctx.closePath(); ctx.fill();
  }
}

export function drawRoads(ctx) {
  ctx.lineCap = "round";
  for (const pass of [[46, "#c9b183"], [38, "#dcc49a"], [3, "rgba(255,250,235,0.75)"]]) {
    ctx.strokeStyle = pass[1]; ctx.lineWidth = pass[0];
    if (pass[0] === 3) ctx.setLineDash([16, 22]); else ctx.setLineDash([]);
    for (const c of ROAD_CURVES) {
      ctx.beginPath(); ctx.moveTo(c.a.x, c.a.y);
      ctx.quadraticCurveTo(c.cx, c.cy, c.b.x, c.b.y); ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  // Junction signposts.
  for (const c of ROAD_CURVES) {
    const p = pointOnCurve(c, 0.5);
    ctx.fillStyle = "#7a5a34"; ctx.fillRect(p.x - 2, p.y - 16, 4, 18);
    ctx.fillStyle = "#a87f4a"; ctx.fillRect(p.x - 11, p.y - 24, 22, 9);
  }
}

// The gold courier route: dotted, animated, always over the roads it follows.
export function drawRoute(ctx, points, time) {
  if (!points || points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = "rgba(255,190,40,0.95)"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.setLineDash([2, 15]); ctx.lineDashOffset = -time * 60;
  ctx.shadowColor = "rgba(120,70,0,0.6)"; ctx.shadowBlur = 4;
  ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.restore();
  const end = points[points.length - 1];
  const pulse = 16 + Math.sin(time * 4) * 4;
  ctx.strokeStyle = "#ffbe28"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(end.x, end.y, pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#ffbe28";
  ctx.beginPath(); ctx.moveTo(end.x, end.y - 46); ctx.lineTo(end.x + 26, end.y - 36); ctx.lineTo(end.x, end.y - 26); ctx.closePath(); ctx.fill();
  ctx.fillRect(end.x - 2, end.y - 48, 4, 48);
}

function house(ctx, x, y, w, h, wall, roof) {
  ctx.fillStyle = "rgba(40,60,40,0.28)";
  ctx.beginPath(); ctx.ellipse(x + 6, y + h * 0.55, w * 0.62, h * 0.30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = wall; ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 8, y - h / 2); ctx.lineTo(x, y - h / 2 - h * 0.62); ctx.lineTo(x + w / 2 + 8, y - h / 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#5a4030"; ctx.fillRect(x - 7, y + h / 2 - 24, 14, 24);
  ctx.fillStyle = "#ffe9a8";
  ctx.fillRect(x - w / 2 + 8, y - 8, 12, 12); ctx.fillRect(x + w / 2 - 20, y - 8, 12, 12);
}

const TOWN_HOUSES = [
  [-150, -110, "#f2e3c2", "#b3543e"], [-40, -140, "#e8d8b0", "#8e4a5a"], [90, -120, "#f6ecd4", "#3e6e8e"],
  [180, -40, "#eed9ae", "#b3543e"], [-190, 10, "#e2d2ac", "#4a7a5a"], [150, 90, "#f2e3c2", "#8e6a3e"],
  [-120, 120, "#f6ecd4", "#a03a3a"], [20, 150, "#e8d8b0", "#3e6e8e"],
];

export function drawLandmark(ctx, lm, time, night) {
  const { x, y } = lm;
  // Plaza disc so every landmark reads as a place, not a prop.
  blob(ctx, x, y + 10, 150, 96, "rgba(220,196,154,0.55)");
  if (lm.kind === "town") {
    for (const [dx, dy, wall, roof] of TOWN_HOUSES) house(ctx, x + dx, y + dy, 74, 56, wall, roof);
    // Clock tower.
    ctx.fillStyle = "#e8dcc0"; ctx.fillRect(x - 22, y - 190, 44, 150);
    ctx.fillStyle = "#3e6e8e";
    ctx.beginPath(); ctx.moveTo(x - 32, y - 190); ctx.lineTo(x, y - 252); ctx.lineTo(x + 32, y - 190); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff8e0"; ctx.beginPath(); ctx.arc(x, y - 158, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#33404d"; ctx.lineWidth = 3;
    const a = time * 0.05;
    ctx.beginPath(); ctx.moveTo(x, y - 158); ctx.lineTo(x + Math.sin(a) * 12, y - 158 - Math.cos(a) * 12); ctx.stroke();
    // Market stalls with striped awnings.
    for (let i = 0; i < 3; i++) {
      const sx = x - 90 + i * 84, sy = y + 36;
      ctx.fillStyle = "#8a6238"; ctx.fillRect(sx - 30, sy, 60, 26);
      for (let s = 0; s < 5; s++) { ctx.fillStyle = s % 2 ? "#f4ead2" : ["#c0503e", "#3e7a8e", "#d9a03a"][i]; ctx.fillRect(sx - 34 + s * 14, sy - 20, 14, 20); }
    }
  } else if (lm.kind === "harbor") {
    house(ctx, x - 90, y - 90, 84, 60, "#dfe8ea", "#2e6f8e");
    house(ctx, x + 70, y - 110, 70, 52, "#f2e3c2", "#b3543e");
    // Pier + boats on the shore.
    ctx.fillStyle = "#8a6238"; ctx.fillRect(x - 14, y + 60, 28, 190);
    for (let i = 0; i < 6; i++) ctx.fillRect(x - 30, y + 74 + i * 32, 60, 7);
    for (const [bx, by, c] of [[-90, 190, "#c0503e"], [95, 215, "#3e7a8e"], [10, 285, "#d9a03a"]]) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(x + bx - 42, y + by); ctx.lineTo(x + bx + 42, y + by); ctx.lineTo(x + bx + 26, y + by + 22); ctx.lineTo(x + bx - 26, y + by + 22); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#5a4030"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + bx, y + by); ctx.lineTo(x + bx, y + by - 62); ctx.stroke();
      ctx.fillStyle = "#fdf6e0";
      ctx.beginPath(); ctx.moveTo(x + bx, y + by - 62); ctx.lineTo(x + bx + 34, y + by - 6); ctx.lineTo(x + bx, y + by - 6); ctx.closePath(); ctx.fill();
    }
    // Lighthouse.
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? "#f4ead2" : "#c0503e"; ctx.fillRect(x + 165, y - 30 - i * 34, 34, 34); }
    ctx.fillStyle = night > 0.4 ? "#ffe27a" : "#9db8c4";
    ctx.beginPath(); ctx.arc(x + 182, y - 178, 13, 0, Math.PI * 2); ctx.fill();
    if (night > 0.4) {
      ctx.fillStyle = "rgba(255,226,122,0.20)";
      ctx.beginPath(); ctx.moveTo(x + 182, y - 178);
      ctx.lineTo(x + 182 + Math.cos(time * 0.4) * 420, y - 178 + Math.sin(time * 0.4) * 160 - 60);
      ctx.lineTo(x + 182 + Math.cos(time * 0.4) * 420, y - 178 + Math.sin(time * 0.4) * 160 + 60);
      ctx.closePath(); ctx.fill();
    }
  } else if (lm.kind === "observatory") {
    ctx.fillStyle = "#cfc4ae"; ctx.fillRect(x - 58, y - 60, 116, 110);
    ctx.fillStyle = "#8a7a5a"; ctx.fillRect(x - 58, y - 60, 116, 14);
    const g = ctx.createLinearGradient(x - 70, y - 150, x + 70, y - 50);
    g.addColorStop(0, "#d9b36a"); g.addColorStop(1, "#9a7a3e");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y - 58, 68, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#5a4a2e"; ctx.lineWidth = 13; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + 8, y - 96); ctx.lineTo(x + 96, y - 168); ctx.stroke();
    ctx.fillStyle = "#ffe9a8"; ctx.fillRect(x - 34, y - 6, 16, 20); ctx.fillRect(x + 20, y - 6, 16, 20);
    house(ctx, x - 140, y + 40, 64, 48, "#e8dcc0", "#5a4a8e");
  } else if (lm.kind === "skyrail") {
    house(ctx, x - 60, y + 30, 96, 62, "#e8dcc0", "#a03a3a");
    ctx.strokeStyle = "#4a5560"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x - 330, y + 190); ctx.lineTo(x + 40, y - 130); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 318, y + 202); ctx.lineTo(x + 52, y - 118); ctx.stroke();
    for (const t of [0.15, 0.5, 0.85]) {
      const px = x - 330 + 370 * t, py = y + 190 - 320 * t;
      ctx.strokeStyle = "#4a5560"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + 86); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px - 26, py + 86); ctx.lineTo(px + 26, py + 86); ctx.stroke();
    }
    const ct = (Math.sin(time * 0.14) + 1) / 2;
    const cx = x - 330 + 370 * ct, cy = y + 190 - 320 * ct;
    ctx.fillStyle = "#c0503e"; ctx.fillRect(cx - 30, cy + 12, 60, 46);
    ctx.fillStyle = "#bfe3f2"; ctx.fillRect(cx - 24, cy + 20, 48, 20);
    ctx.strokeStyle = "#33404d"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + 12); ctx.stroke();
  } else if (lm.kind === "ruins") {
    for (let i = 0; i < 5; i++) {
      const px = x - 150 + i * 74, ph = [120, 168, 196, 150, 104][i];
      ctx.fillStyle = "#d9c49a"; ctx.fillRect(px - 15, y + 60 - ph, 30, ph);
      ctx.fillStyle = "#c9a94e"; ctx.fillRect(px - 19, y + 60 - ph, 38, 12);
      ctx.fillStyle = "rgba(90,70,40,0.35)"; ctx.fillRect(px + 6, y + 60 - ph + 14, 9, ph - 14);
    }
    ctx.fillStyle = "#e3d2a8"; ctx.fillRect(x - 168, y - 138, 336, 20);
    ctx.fillStyle = "#c9a94e"; ctx.fillRect(x - 168, y - 138, 336, 6);
    blob(ctx, x + 190, y + 70, 40, 20, "#d9c49a");
    blob(ctx, x - 200, y + 84, 30, 16, "#cbb489");
  } else if (lm.kind === "windmill") {
    ctx.fillStyle = "#e8dcc0";
    ctx.beginPath(); ctx.moveTo(x - 42, y + 80); ctx.lineTo(x - 24, y - 110); ctx.lineTo(x + 24, y - 110); ctx.lineTo(x + 42, y + 80); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#7a9a4a";
    ctx.beginPath(); ctx.moveTo(x - 32, y - 108); ctx.lineTo(x, y - 156); ctx.lineTo(x + 32, y - 108); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(x, y - 96); ctx.rotate(time * 0.35);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#f4ead2"; ctx.fillRect(6, -11, 104, 22);
      ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 3; ctx.strokeRect(6, -11, 104, 22);
    }
    ctx.restore();
    ctx.fillStyle = "#5a4030"; ctx.beginPath(); ctx.arc(x, y - 96, 10, 0, Math.PI * 2); ctx.fill();
    house(ctx, x + 130, y + 60, 66, 50, "#f2e3c2", "#6a8e3a");
  } else if (lm.kind === "lodge") {
    house(ctx, x, y - 30, 130, 84, "#a87f56", "#33523a");
    house(ctx, x - 140, y + 50, 66, 50, "#b98d5f", "#4a6a4a");
    house(ctx, x + 145, y + 56, 66, 50, "#b98d5f", "#33523a");
    ctx.fillStyle = "#ffe27a";
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x - 110 + i * 55, y + 96 + Math.sin(i * 2.1) * 8, 5, 0, Math.PI * 2); ctx.fill(); }
  } else if (lm.kind === "dunes") {
    for (const [dx, dy, s] of [[-170, 60, 190], [60, 110, 240], [210, 30, 150]]) {
      ctx.fillStyle = "#f0dca4";
      ctx.beginPath(); ctx.ellipse(x + dx, y + dy, s, s * 0.34, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = "rgba(190,150,80,0.6)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x + dx, y + dy, s * 0.7, s * 0.24, 0, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    house(ctx, x - 40, y - 40, 78, 56, "#f6ecd4", "#c46a2a");
    // Glass flowers catching the sun.
    for (let i = 0; i < 7; i++) {
      const fx = x - 150 + i * 48, fy = y + 40 + Math.sin(i * 1.8) * 26;
      ctx.fillStyle = ["#7fd4e8", "#f2a8c4", "#a8e8b0"][i % 3];
      ctx.beginPath(); ctx.moveTo(fx, fy - 26); ctx.lineTo(fx + 10, fy); ctx.lineTo(fx - 10, fy); ctx.closePath(); ctx.fill();
    }
  } else if (lm.kind === "lake") {
    // Wooden jetty + a moored rowing boat at the shore.
    ctx.fillStyle = "#8a6238"; ctx.fillRect(x + 180, y + 150, 150, 20);
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 196 + i * 38, y + 140, 8, 40);
    ctx.fillStyle = "#4a7a5a";
    ctx.beginPath(); ctx.moveTo(x + 250, y + 205); ctx.lineTo(x + 330, y + 205); ctx.lineTo(x + 312, y + 228); ctx.lineTo(x + 268, y + 228); ctx.closePath(); ctx.fill();
    house(ctx, x + 300, y + 90, 70, 52, "#f2e3c2", "#4a7a5a");
  }
}

export function drawProp(ctx, p, time) {
  const { x, y, s } = p;
  if (p.kind === "tuft") {
    ctx.strokeStyle = "rgba(46,110,52,0.8)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 5 * s, y);
      ctx.quadraticCurveTo(x + i * 8 * s, y - 10 * s, x + i * 11 * s + Math.sin(time * 2 + x) * 2, y - 16 * s); ctx.stroke();
    }
  } else if (p.kind === "flower") {
    ctx.fillStyle = ["#f28bb4", "#ffd166", "#ffffff", "#b49ae8"][Math.floor(p.hue * 4)];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 5 * s, y + Math.sin(a) * 5 * s - 4, 4.4 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#f2a03a"; ctx.beginPath(); ctx.arc(x, y - 4, 3.4 * s, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === "reed") {
    ctx.strokeStyle = "#5a8e4a"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(x + i * 6 * s, y);
      ctx.quadraticCurveTo(x + i * 8 * s, y - 22 * s, x + i * 10 * s, y - 36 * s); ctx.stroke();
    }
    ctx.fillStyle = "#8a6238"; ctx.fillRect(x - 3, y - 44 * s, 6, 14 * s);
  } else if (p.kind === "rock") {
    ctx.fillStyle = "rgba(60,70,80,0.25)";
    ctx.beginPath(); ctx.ellipse(x + 4, y + 6 * s, 20 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#97a3ab";
    ctx.beginPath();
    ctx.moveTo(x - 18 * s, y + 6 * s); ctx.lineTo(x - 8 * s, y - 14 * s); ctx.lineTo(x + 8 * s, y - 18 * s);
    ctx.lineTo(x + 19 * s, y + 2 * s); ctx.lineTo(x + 12 * s, y + 8 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#b6c0c7";
    ctx.beginPath(); ctx.moveTo(x - 8 * s, y - 14 * s); ctx.lineTo(x + 8 * s, y - 18 * s); ctx.lineTo(x + 4 * s, y - 2 * s); ctx.closePath(); ctx.fill();
  } else if (p.kind === "cactus") {
    ctx.fillStyle = "#4a8e5a";
    ctx.fillRect(x - 6 * s, y - 44 * s, 12 * s, 46 * s);
    ctx.fillRect(x - 20 * s, y - 30 * s, 8 * s, 20 * s); ctx.fillRect(x - 20 * s, y - 30 * s, 16 * s, 8 * s);
    ctx.fillRect(x + 12 * s, y - 36 * s, 8 * s, 24 * s); ctx.fillRect(x + 4 * s, y - 36 * s, 16 * s, 8 * s);
    ctx.fillStyle = "#f28bb4"; ctx.beginPath(); ctx.arc(x, y - 48 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === "pine") {
    ctx.fillStyle = "rgba(30,60,40,0.30)";
    ctx.beginPath(); ctx.ellipse(x + 8, y + 8, 30 * s, 11 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#6a4a2e"; ctx.fillRect(x - 4 * s, y - 12 * s, 8 * s, 16 * s);
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * s, yy = y - 8 * s - i * 26 * s;
      ctx.fillStyle = ["#2e6a42", "#357a4a", "#3f8a54"][i];
      ctx.beginPath(); ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy); ctx.lineTo(x, yy - 40 * s); ctx.closePath(); ctx.fill();
    }
  } else { // round tree
    ctx.fillStyle = "rgba(30,60,40,0.28)";
    ctx.beginPath(); ctx.ellipse(x + 9, y + 9, 34 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#6a4a2e"; ctx.fillRect(x - 4 * s, y - 20 * s, 9 * s, 24 * s);
    const greens = ["#4a9a4e", "#57ab57", "#65bc63"];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = greens[i];
      ctx.beginPath(); ctx.arc(x + (i - 1) * 16 * s, y - 34 * s - (i === 1 ? 14 * s : 0), 24 * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,120,90,0.9)";
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + Math.sin(i * 2.4 + p.hue * 9) * 22 * s, y - 34 * s + Math.cos(i * 1.9) * 14 * s, 3.4 * s, 0, Math.PI * 2); ctx.fill(); }
  }
}

export function drawLandmarkLabel(ctx, lm, cam, view) {
  const sx = lm.x - cam.x, sy = lm.y - cam.y;
  if (sx < -160 || sx > view.w + 160 || sy < -80 || sy > view.h + 80) return;
  ctx.font = "700 21px Georgia, serif";
  const w = ctx.measureText(lm.name).width + 44;
  ctx.fillStyle = "rgba(24,36,44,0.72)";
  ctx.beginPath(); ctx.roundRect(sx - w / 2, sy - 238, w, 34, 17); ctx.fill();
  ctx.fillStyle = "#ffd98a"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText(lm.icon, sx - w / 2 + 13, sy - 220);
  ctx.fillStyle = "#fff6e0";
  ctx.fillText(lm.name, sx - w / 2 + 38, sy - 220);
}

// Saltwind Circuit — game loop and systems.
// One valley, crossed on foot, by courier cart and by skyrail: follow the gold
// route over real roads, deliver six parcels between nine landmarks, gather
// sky shards, talk to neighbours, and watch day, night and weather roll over.
import {
  WORLD, LANDMARKS, NPCS, QUESTS, ROAD_CURVES, pointOnCurve, findRoute,
  nearestNode, nodeById, landmarkById, terrainAt, seededRandom,
} from "./world-data.js";
import { drawTerrain, drawRoads, drawRoute, drawLandmark, drawProp, drawLandmarkLabel, PROPS, COLLIDERS } from "./render-world.js";
import { drawPerson, drawParcel, drawCart, drawShard, drawBird, drawDeer } from "./render-actors.js";
import { drawTitleBar, drawQuestCard, drawStatusBar, drawMinimap, drawFullMap, drawDialogue, drawToast, drawTitleScreen } from "./hud.js";
import { ensureAudio, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

const view = { w: 1280, h: 720 };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  view.w = window.innerWidth; view.h = window.innerHeight;
  canvas.width = view.w * dpr; canvas.height = view.h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();

// Road sample points, for "am I on a road / bridge?" checks and route drawing.
const ROAD_POINTS = [];
for (const c of ROAD_CURVES) for (let i = 0; i <= 40; i++) ROAD_POINTS.push(pointOnCurve(c, i / 40));
const nearRoad = (x, y, r = 34) => ROAD_POINTS.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < r * r);

// Sky shards: twenty-four, tucked near landmarks and off-road beauty spots.
const shardRand = seededRandom(4242);
const SHARDS = [];
while (SHARDS.length < 24) {
  const lm = LANDMARKS[SHARDS.length % LANDMARKS.length];
  const x = lm.x + (shardRand() - 0.5) * 900, y = lm.y + (shardRand() - 0.5) * 700;
  const t = terrainAt(x, y);
  if (t === "lake" || t === "sea" || x < 60 || y < 60 || x > WORLD.w - 60 || y > WORLD.h - 60) continue;
  SHARDS.push({ x, y, taken: false });
}

const state = {
  started: !!SHOT, time: 0, dayPhase: 0.34, weather: "clear", weatherTimer: 70,
  coins: 0, shards: 0, questIndex: 0, carrying: false, stamina: 1,
  player: { x: 1500, y: 1560, angle: -Math.PI / 2, facing: 1, walk: 0, speed: 0 },
  cart: { x: 1610, y: 1585, angle: -0.4, speed: 0, wheel: 0 },
  driving: false, riding: null, zoom: 0.78, mapOpen: false,
  dialogue: null, toast: null, toastUntil: 0, waypoint: null,
  routePoints: [], routeKm: "", objective: null,
  cam: { x: 0, y: 0 },
};
const npcs = NPCS.map((n, i) => {
  const lm = landmarkById(n.at);
  return { ...n, homeX: lm.x + n.dx, homeY: lm.y + n.dy, x: lm.x + n.dx, y: lm.y + n.dy, phase: i * 1.7, facing: 1, walk: 0 };
});
const birds = Array.from({ length: 14 }, (_, i) => ({ x: (i * 613) % WORLD.w, y: 200 + (i * 389) % 1800, flap: i * 2.1, speed: 34 + (i % 5) * 9 }));
const deer = Array.from({ length: 6 }, (_, i) => ({ x: 700 + i * 380, y: 1150 + (i % 3) * 320, walk: i * 3, dir: i % 2 ? 1 : -1, t: i * 7 }));

function currentQuest() {
  const q = QUESTS[state.questIndex];
  if (!q) return null;
  return { ...q, fromName: landmarkById(q.from).name, toName: landmarkById(q.to).name };
}

function refreshRoute() {
  const q = currentQuest();
  const target = state.waypoint || (q ? landmarkById(state.carrying ? q.to : q.from) : null);
  state.objective = target;
  if (!target) { state.routePoints = []; state.routeKm = ""; return; }
  const from = nearestNode(state.player.x, state.player.y);
  const to = target.id ? nearestNode(target.x, target.y) : nearestNode(target.x, target.y);
  const ids = findRoute(from.id, to.id);
  const pts = [{ x: state.player.x, y: state.player.y }];
  for (const id of ids) { const n = nodeById(id); pts.push({ x: n.x, y: n.y }); }
  pts.push({ x: target.x, y: target.y });
  state.routePoints = pts;
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  state.routeKm = (len / 900).toFixed(1) + " km by road";
}

function toast(text, secs = 3.4) {
  state.toast = text; state.toastUntil = state.time + secs;
  statusEl.textContent = text;
}
function say(name, line) { state.dialogue = { name, line, until: state.time + 6 }; statusEl.textContent = `${name}: ${line}`; }

function saveProgress() {
  try {
    localStorage.setItem("saltwind-circuit", JSON.stringify({
      coins: state.coins, questIndex: state.questIndex, carrying: state.carrying,
      shards: SHARDS.map((s) => s.taken), x: state.player.x, y: state.player.y,
    }));
  } catch { /* private mode: the valley simply forgets */ }
}
function loadProgress() {
  if (SHOT) return;
  try {
    const raw = localStorage.getItem("saltwind-circuit");
    if (!raw) return;
    const d = JSON.parse(raw);
    state.coins = d.coins | 0; state.questIndex = Math.min(QUESTS.length, d.questIndex | 0);
    state.carrying = !!d.carrying;
    (d.shards || []).forEach((taken, i) => { if (SHARDS[i]) SHARDS[i].taken = !!taken; });
    state.shards = SHARDS.filter((s) => s.taken).length;
    if (d.x) { state.player.x = d.x; state.player.y = d.y; }
  } catch { /* start fresh */ }
}
loadProgress();

// ---- Screenshot scenes: real game states, posed through the same systems. ----
function poseShot(name) {
  const p = state.player;
  if (name === "cover") {
    Object.assign(state, { dayPhase: 0.18, weather: "clear", coins: 75, shards: 5, questIndex: 1, carrying: true, zoom: 0.72 });
    p.x = 1245; p.y = 1562; p.angle = -0.25; p.facing = 1; p.walk = 2.4;
    state.cart.x = 1135; state.cart.y = 1595; state.cart.angle = -0.25;
    SHARDS.slice(0, 5).forEach((s) => { s.taken = true; });
  } else if (name === "harbor") {
    Object.assign(state, { dayPhase: 0.505, weather: "breeze", coins: 30, shards: 2, questIndex: 0, carrying: true, zoom: 0.78, driving: true });
    p.x = 715; p.y = 2175; p.angle = -0.15; p.facing = 1;
    state.cart.x = 715; state.cart.y = 2175; state.cart.angle = -0.15; state.cart.speed = 150;
    say("Mara the Ferrymaster", "Salt's aboard and the tide is turning — Bramblewick market by sundown, courier!");
  } else if (name === "night") {
    Object.assign(state, { dayPhase: 0.74, weather: "rain", coins: 135, shards: 11, questIndex: 2, carrying: true, zoom: 0.8 });
    p.x = 2035; p.y = 860; p.angle = -1.2; p.facing = 1; p.walk = 1.2;
    state.cart.x = 1925; state.cart.y = 905; state.cart.angle = -0.5;
    say("Dr. Ilse Vane", "You brought the star-lens through the rain? Then tonight, courier, we watch falling stars.");
  } else if (name === "map") {
    Object.assign(state, { dayPhase: 0.25, weather: "clear", coins: 215, shards: 14, questIndex: 3, carrying: true, mapOpen: true, zoom: 0.78 });
    p.x = 2280; p.y = 820; p.angle = -0.6; p.facing = 1;
    state.cart.x = 2210; state.cart.y = 880; state.cart.angle = -0.6;
  }
  state.dialogue && (state.dialogue.until = 1e9);
  refreshRoute();
}
if (SHOT) poseShot(SHOT);

// ---- Input ----
const keys = new Set();
window.addEventListener("keydown", (e) => {
  ensureAudio();
  const k = e.key.toLowerCase();
  keys.add(k);
  if (!state.started && (k === "enter" || k === " ")) { state.started = true; toast("Collect the salt at Port Sable — follow the gold road"); }
  if (k === "m") state.mapOpen = !state.mapOpen;
  if (k === "e" && state.started) interact();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("wheel", (e) => {
  state.zoom = Math.max(0.45, Math.min(1.25, state.zoom * (e.deltaY < 0 ? 1.09 : 0.92)));
}, { passive: true });
canvas.addEventListener("pointerdown", (e) => {
  ensureAudio();
  if (!state.started) { state.started = true; return; }
  const wx = state.cam.x + e.clientX / state.zoom;
  const wy = state.cam.y + e.clientY / state.zoom;
  state.waypoint = { x: wx, y: wy };
  toast("Waypoint set — gold route updated", 2);
  refreshRoute();
});

function interact() {
  const p = state.player;
  if (state.driving) {
    state.driving = false;
    p.x = state.cart.x + Math.cos(state.cart.angle + Math.PI / 2) * 56;
    p.y = state.cart.y + Math.sin(state.cart.angle + Math.PI / 2) * 56;
    toast("Parked the courier cart", 2);
    return;
  }
  // Skyrail ride between the peaks station and the lower pylon.
  const peaks = landmarkById("peaks");
  if (Math.hypot(p.x - peaks.x, p.y - peaks.y) < 170 && !state.riding) {
    state.riding = { t: 0, from: { x: peaks.x + 40, y: peaks.y - 120 }, to: { x: peaks.x - 330, y: peaks.y + 200 } };
    toast("Skyrail away — hold on over the snowfields", 3);
    sfx.bell();
    return;
  }
  if (Math.hypot(p.x - state.cart.x, p.y - state.cart.y) < 95) {
    state.driving = true; sfx.cart();
    toast("Driving the courier cart — E to park", 2.4);
    return;
  }
  let best = null, bd = 130;
  for (const n of npcs) { const d = Math.hypot(p.x - n.x, p.y - n.y); if (d < bd) { bd = d; best = n; } }
  if (best) { say(best.name, best.line); sfx.talk(); }
}

function questCheck() {
  const q = currentQuest();
  if (!q) return;
  const target = landmarkById(state.carrying ? q.to : q.from);
  if (Math.hypot(state.player.x - target.x, state.player.y - target.y) > 125) return;
  if (!state.carrying) {
    state.carrying = true;
    const giver = npcs.find((n) => n.at === q.from);
    say(giver ? giver.name : target.name, `Here's ${q.item}. ${q.brief}`);
    toast(`Picked up ${q.item} — deliver to ${q.toName}`);
    sfx.pickup();
  } else {
    state.carrying = false;
    state.coins += q.reward;
    state.questIndex += 1;
    const next = currentQuest();
    toast(`Delivered! +${q.reward} coins${next ? " — next: " + next.title : " — the festival bell rings!"}`);
    if (next) sfx.deliver(); else { sfx.bell(); setTimeout(() => sfx.bell(), 450); }
  }
  state.waypoint = null;
  refreshRoute();
  saveProgress();
}

function collide(x, y) {
  for (const c of COLLIDERS) {
    const d2 = (x - c.x) ** 2 + (y - c.y) ** 2;
    if (d2 < (c.r + 14) ** 2 && d2 > 0.01) {
      const d = Math.sqrt(d2);
      x = c.x + ((x - c.x) / d) * (c.r + 14);
      y = c.y + ((y - c.y) / d) * (c.r + 14);
    }
  }
  return { x: Math.max(40, Math.min(WORLD.w - 40, x)), y: Math.max(40, Math.min(WORLD.h - 40, y)) };
}

function update(dt) {
  if (SHOT) dt = 0;
  state.time += dt;
  if (!SHOT) {
    state.dayPhase = (state.dayPhase + dt / 300) % 1; // a five-minute day
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      const cycle = ["clear", "breeze", "rain", "fog", "clear", "breeze"];
      state.weather = cycle[Math.floor(Math.random() * cycle.length)];
      state.weatherTimer = 65 + Math.random() * 50;
      if (state.weather === "rain") toast("Rain rolls over Saltwind Vale", 2.6);
    }
  }
  const p = state.player;
  let mx = 0, my = 0;
  if (keys.has("a") || keys.has("arrowleft")) mx -= 1;
  if (keys.has("d") || keys.has("arrowright")) mx += 1;
  if (keys.has("w") || keys.has("arrowup")) my -= 1;
  if (keys.has("s") || keys.has("arrowdown")) my += 1;

  if (state.riding) {
    const r = state.riding;
    r.t += dt / 7;
    const t = Math.min(1, r.t);
    const ease = t * t * (3 - 2 * t);
    p.x = r.from.x + (r.to.x - r.from.x) * ease;
    p.y = r.from.y + (r.to.y - r.from.y) * ease + Math.sin(t * Math.PI) * -26;
    p.walk += dt * 2;
    if (r.t >= 1) { state.riding = null; toast("Skyrail station — the valley below you", 2.6); }
  } else if (state.driving) {
    const c = state.cart;
    const throttle = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
    const steer = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    c.speed += throttle * 340 * dt;
    c.speed -= c.speed * 1.15 * dt;
    if (!nearRoad(c.x, c.y, 46)) c.speed -= c.speed * 1.5 * dt; // off-road drag
    c.speed = Math.max(-150, Math.min(430, c.speed));
    c.angle += steer * 1.9 * dt * Math.sign(c.speed || 1) * Math.min(1, Math.abs(c.speed) / 160);
    const nx = c.x + Math.cos(c.angle) * c.speed * dt;
    const ny = c.y + Math.sin(c.angle) * c.speed * dt;
    const t = terrainAt(nx, ny);
    if ((t !== "lake" && t !== "sea") || nearRoad(nx, ny)) { const s = collide(nx, ny); c.x = s.x; c.y = s.y; }
    else c.speed *= 0.4;
    c.wheel += (c.speed * dt) / 13;
    p.x = c.x; p.y = c.y; p.angle = c.angle; p.facing = Math.cos(c.angle) >= 0 ? 1 : -1;
    p.speed = Math.abs(c.speed);
  } else if (state.started && !state.mapOpen) {
    const sprinting = (keys.has("shift")) && state.stamina > 0.02 && (mx || my);
    state.stamina = Math.max(0, Math.min(1, state.stamina + (sprinting ? -dt * 0.32 : dt * 0.2)));
    const onRoad = nearRoad(p.x, p.y);
    const t = terrainAt(p.x, p.y);
    let speed = sprinting ? 335 : 205;
    if (onRoad) speed *= 1.18;
    if (t === "sand" || t === "snow") speed *= 0.78;
    if ((t === "lake" || t === "sea") && !onRoad) speed *= 0.42; // wading
    if (mx || my) {
      const len = Math.hypot(mx, my);
      const nx = p.x + (mx / len) * speed * dt;
      const ny = p.y + (my / len) * speed * dt;
      const s = collide(nx, ny);
      p.x = s.x; p.y = s.y;
      p.angle = Math.atan2(my, mx);
      if (mx) p.facing = mx > 0 ? 1 : -1;
      p.walk += dt * (sprinting ? 13 : 9.5);
      p.speed = speed;
    } else p.speed = 0;
  }

  // Neighbours stroll their patrols; wildlife drifts.
  for (const n of npcs) {
    const a = state.time * 0.24 + n.phase;
    const tx = n.homeX + Math.cos(a) * 52, ty = n.homeY + Math.sin(a * 1.3) * 34;
    n.facing = tx >= n.x ? 1 : -1;
    n.walk += Math.hypot(tx - n.x, ty - n.y) * 0.09;
    n.x = tx; n.y = ty;
  }
  for (const b of birds) {
    b.x += b.speed * dt; b.flap += dt * 9;
    if (b.x > WORLD.w + 60) { b.x = -60; b.y = 160 + Math.random() * 1900; }
  }
  for (const d of deer) {
    d.t += dt; d.walk += dt * 6;
    d.x += d.dir * 26 * dt; d.y += Math.sin(d.t * 0.5) * 9 * dt;
    if (d.x > 3300 || d.x < 300) d.dir *= -1;
  }

  // Shards and quests.
  for (const s of SHARDS) {
    if (!s.taken && Math.hypot(p.x - s.x, p.y - s.y) < 46) {
      s.taken = true; state.shards += 1; state.coins += 5;
      toast(`Sky shard ${state.shards} / 24 — +5 coins`, 2.4); sfx.shard(); saveProgress();
    }
  }
  if (state.started && !SHOT) questCheck();
  if (state.waypoint && Math.hypot(p.x - state.waypoint.x, p.y - state.waypoint.y) < 60) {
    state.waypoint = null; toast("Waypoint reached", 2); refreshRoute();
  }
  if ((state.time * 2 | 0) !== state._routeTick) { state._routeTick = state.time * 2 | 0; refreshRoute(); }

  // Camera: lead the courier a little toward where they are heading.
  const vw = view.w / state.zoom, vh = view.h / state.zoom;
  const lead = state.driving ? 130 : 56;
  const tx = p.x + Math.cos(p.angle) * lead - vw / 2;
  const ty = p.y + Math.sin(p.angle) * lead - vh / 2;
  const ease = SHOT ? 1 : Math.min(1, dt * 4.2);
  state.cam.x += (tx - state.cam.x) * ease;
  state.cam.y += (ty - state.cam.y) * ease;
  state.cam.x = Math.max(-160, Math.min(WORLD.w - vw + 160, state.cam.x));
  state.cam.y = Math.max(-160, Math.min(WORLD.h - vh + 160, state.cam.y));
}

function nightAmount() {
  const ph = state.dayPhase; // 0 dawn, .25 noon, .5 dusk, .75 midnight
  return Math.max(0, Math.min(1, (Math.cos((ph - 0.25) * Math.PI * 2) * -0.5 + 0.5) * 1.5 - 0.28));
}
function clockLabel() {
  const hours = (6 + state.dayPhase * 24) % 24;
  const hh = Math.floor(hours), mm = Math.floor((hours - hh) * 60);
  const icon = nightAmount() > 0.55 ? "☾" : state.dayPhase > 0.62 ? "☀" : "☀";
  return `${icon} ${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}
const WEATHER_LABEL = { clear: "☀ clear skies", breeze: "≋ salt breeze", rain: "☂ rain over the vale", fog: "☁ valley fog" };

function drawWeatherAndLight() {
  const night = nightAmount();
  // Golden hour wash, then night.
  const dusk = Math.max(0, 1 - Math.abs(state.dayPhase - 0.52) * 7) + Math.max(0, 1 - state.dayPhase * 9);
  if (dusk > 0.02) { ctx.fillStyle = `rgba(255,140,60,${Math.min(0.30, dusk * 0.30)})`; ctx.fillRect(0, 0, view.w, view.h); }
  if (night > 0.02) { ctx.fillStyle = `rgba(10,18,52,${night * 0.52})`; ctx.fillRect(0, 0, view.w, view.h); }
  if (state.weather === "fog") { ctx.fillStyle = "rgba(226,236,240,0.34)"; ctx.fillRect(0, 0, view.w, view.h); }
  if (state.weather === "rain") {
    ctx.strokeStyle = "rgba(190,220,245,0.55)"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
    const r = seededRandom(31);
    ctx.beginPath();
    for (let i = 0; i < 260; i++) {
      const x = (r() * (view.w + 200) + state.time * 130) % (view.w + 60) - 30;
      const y = (r() * view.h + state.time * 620) % view.h;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 19);
    }
    ctx.stroke();
    ctx.fillStyle = "rgba(40,60,90,0.16)"; ctx.fillRect(0, 0, view.w, view.h);
  }
  // Vignette to frame the distance.
  const g = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(10,20,28,0.34)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, view.w, view.h);
}

function render() {
  const cam = state.cam, night = nightAmount();
  ctx.fillStyle = "#79b264"; ctx.fillRect(0, 0, view.w, view.h);
  ctx.save();
  ctx.scale(state.zoom, state.zoom);
  ctx.translate(-cam.x, -cam.y);
  const worldView = { w: view.w / state.zoom, h: view.h / state.zoom };
  drawTerrain(ctx, cam, worldView, state.time);
  drawRoads(ctx);
  drawRoute(ctx, state.routePoints, state.time);
  for (const lm of LANDMARKS) drawLandmark(ctx, lm, state.time, night);
  // Props, shards, people and animals in y order for honest overlap.
  const inView = (x, y, m = 90) => x > cam.x - m && x < cam.x + worldView.w + m && y > cam.y - m && y < cam.y + worldView.h + m;
  const drawables = [];
  for (const prop of PROPS) if (inView(prop.x, prop.y)) drawables.push({ y: prop.y, fn: () => drawProp(ctx, prop, state.time) });
  SHARDS.forEach((s, i) => { if (!s.taken && inView(s.x, s.y)) drawables.push({ y: s.y, fn: () => drawShard(ctx, s.x, s.y, state.time, i) }); });
  for (const n of npcs) if (inView(n.x, n.y, 140)) drawables.push({ y: n.y, fn: () => {
    drawPerson(ctx, n.x, n.y, { coat: n.coat, walk: n.walk, facing: n.facing, scale: 0.96 });
    ctx.font = "700 17px Georgia, serif"; ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(24,36,44,0.8)"; ctx.lineWidth = 4;
    ctx.strokeText(n.name, n.x, n.y - 102);
    ctx.fillStyle = "#fff6e0"; ctx.fillText(n.name, n.x, n.y - 102);
  } });
  for (const d of deer) if (inView(d.x, d.y, 140)) drawables.push({ y: d.y, fn: () => drawDeer(ctx, d.x, d.y, d.walk, d.dir) });
  drawables.push({ y: state.cart.y + 8, fn: () => drawCart(ctx, state.cart, state.time, night) });
  if (!state.driving) drawables.push({ y: state.player.y + 10, fn: () => {
    drawPerson(ctx, state.player.x, state.player.y, {
      coat: "#2e7a8e", walk: state.player.walk, facing: state.player.facing,
      scarf: "#e4572e", hat: "#f2c14e", scale: 1.08,
    });
    if (state.carrying) drawParcel(ctx, state.player.x, state.player.y, state.player.walk);
  } });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();
  // Lantern glows after dark.
  if (night > 0.25) {
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (const lm of LANDMARKS) {
      if (!inView(lm.x, lm.y, 320)) continue;
      const g = ctx.createRadialGradient(lm.x, lm.y - 40, 8, lm.x, lm.y - 40, 240);
      g.addColorStop(0, `rgba(255,205,110,${0.34 * night})`); g.addColorStop(1, "rgba(255,205,110,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lm.x, lm.y - 40, 240, 0, Math.PI * 2); ctx.fill();
    }
    const pg = ctx.createRadialGradient(state.player.x, state.player.y - 40, 6, state.player.x, state.player.y - 40, 170);
    pg.addColorStop(0, `rgba(255,220,150,${0.4 * night})`); pg.addColorStop(1, "rgba(255,220,150,0)");
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(state.player.x, state.player.y - 40, 170, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const b of birds) if (inView(b.x, b.y, 60)) drawBird(ctx, b.x, b.y + Math.sin(state.time + b.flap) * 6, b.flap, 1.15);
  ctx.restore();

  // Landmark labels in screen space (crisp at any zoom).
  ctx.save(); ctx.scale(state.zoom, state.zoom); ctx.translate(-cam.x, -cam.y);
  for (const lm of LANDMARKS) drawLandmarkLabel(ctx, lm, cam, worldView);
  ctx.restore();

  drawWeatherAndLight();

  const hudState = {
    quest: currentQuest(), questIndex: state.questIndex, carrying: state.carrying,
    coins: state.coins, shards: state.shards, stamina: state.stamina,
    clockLabel: clockLabel(), weatherLabel: WEATHER_LABEL[state.weather],
    routeKm: state.routeKm, routePoints: state.routePoints, objective: state.objective,
    player: state.player, time: state.time,
    modeLabel: state.riding ? "△ riding the skyrail" : state.driving ? "▣ driving the cart" : "♟ on foot",
  };
  drawTitleBar(ctx, view, hudState);
  drawQuestCard(ctx, view, hudState);
  drawMinimap(ctx, view, hudState);
  drawStatusBar(ctx, view, hudState);
  if (state.dialogue && state.time < state.dialogue.until) drawDialogue(ctx, view, state.dialogue);
  else if (state.toast && state.time < state.toastUntil) drawToast(ctx, view, state.toast);
  if (state.mapOpen) drawFullMap(ctx, view, hudState);
  if (!state.started) drawTitleScreen(ctx, view, state.time);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
refreshRoute();
update(0.016);
render();
requestAnimationFrame(frame);

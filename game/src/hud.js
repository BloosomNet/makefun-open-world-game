// Saltwind Circuit — heads-up display: quest card, minimap, full valley map,
// dialogue and title. Big serif type and parchment panels, readable shrunk.
import { WORLD, LANDMARKS, ROADS, nodeById, LAKE, SEA_Y } from "./world-data.js";

export function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.save();
  ctx.fillStyle = `rgba(26,38,48,${alpha})`;
  ctx.strokeStyle = "rgba(255,217,138,0.85)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(" ");
  let line = "", yy = y;
  for (const word of words) {
    const trial = line ? line + " " + word : word;
    if (ctx.measureText(trial).width > maxW && line) { ctx.fillText(line, x, yy); line = word; yy += lineH; }
    else line = trial;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

export function drawTitleBar(ctx, view, state) {
  panel(ctx, 18, 16, 392, 74);
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffd98a"; ctx.font = "700 30px Georgia, serif";
  ctx.fillText("SALTWIND CIRCUIT", 36, 50);
  ctx.fillStyle = "#d8e6ee"; ctx.font = "16px Georgia, serif";
  ctx.fillText("Courier of the Nine Roads · Saltwind Vale", 36, 76);
  // Clock + weather chip.
  const label = `${state.clockLabel}  ${state.weatherLabel}`;
  ctx.font = "700 17px Georgia, serif";
  const w = ctx.measureText(label).width + 34;
  panel(ctx, view.w - w - 18, 16, w, 42);
  ctx.fillStyle = "#fff6e0"; ctx.fillText(label, view.w - w - 1, 44);
}

export function drawQuestCard(ctx, view, state) {
  const q = state.quest;
  const x = 18, y = 104, w = 392;
  panel(ctx, x, y, w, q ? 148 : 104);
  ctx.textAlign = "left";
  ctx.fillStyle = "#8fe3ff"; ctx.font = "700 15px Georgia, serif";
  ctx.fillText(q ? `✦ COURIER TASK ${state.questIndex + 1} / 6` : "✦ THE CIRCUIT IS COMPLETE", x + 18, y + 30);
  ctx.fillStyle = "#fff6e0"; ctx.font = "700 25px Georgia, serif";
  ctx.fillText(q ? q.title : "Festival of the Saltwind", x + 18, y + 62);
  ctx.font = "17px Georgia, serif"; ctx.fillStyle = "#d8e6ee";
  if (q) {
    const dest = state.carrying ? q.toName : q.fromName;
    const verb = state.carrying ? `Deliver ${q.item} to` : `Collect ${q.item} at`;
    wrapText(ctx, `${verb} ${dest}.`, x + 18, y + 90, w - 36, 21);
    ctx.fillStyle = "#ffd98a"; ctx.font = "700 17px Georgia, serif";
    ctx.fillText(`Route ${state.routeKm} · reward ${q.reward} coins`, x + 18, y + 132);
  } else {
    wrapText(ctx, "Free-roam the vale: shards, neighbours and every road are yours.", x + 18, y + 90, w - 36, 21);
  }
}

export function drawStatusBar(ctx, view, state) {
  const x = 18, y = view.h - 66;
  panel(ctx, x, y, 470, 50);
  ctx.textAlign = "left"; ctx.font = "700 19px Georgia, serif"; ctx.fillStyle = "#fff6e0";
  ctx.fillText(`◉ ${state.coins} coins    ◆ ${state.shards} / 24 sky shards    ${state.modeLabel}`, x + 18, y + 32);
  // Stamina ribbon.
  ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.fillRect(x + 18, y + 40, 180, 5);
  ctx.fillStyle = "#8fe3ff"; ctx.fillRect(x + 18, y + 40, 180 * state.stamina, 5);
  ctx.font = "15px Georgia, serif"; ctx.fillStyle = "rgba(216,230,238,0.95)";
  const hint = "WASD move · Shift sprint · E cart / talk · M map · wheel zoom";
  const w = ctx.measureText(hint).width + 30;
  panel(ctx, view.w - w - 18, view.h - 56, w, 40, 0.72);
  ctx.fillText(hint, view.w - w - 3, view.h - 30);
}

// Shared map painter for the minimap and the full-screen valley map.
export function paintMap(ctx, x, y, w, h, state, detailed) {
  const sx = (wx) => x + (wx / WORLD.w) * w;
  const sy = (wy) => y + (wy / WORLD.h) * h;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, detailed ? 18 : 14); ctx.clip();
  ctx.fillStyle = "#8fbf74"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#6da45e";
  ctx.beginPath(); ctx.ellipse(sx(560), sy(520), w * 0.14, h * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#eed9a0";
  ctx.beginPath(); ctx.ellipse(sx(3120), sy(2150), w * 0.085, h * 0.095, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e3edf2";
  ctx.beginPath(); ctx.ellipse(sx(3120), sy(430), w * 0.085, h * 0.095, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#4f9db8";
  ctx.beginPath(); ctx.ellipse(sx(LAKE.x), sy(LAKE.y), (LAKE.rx / WORLD.w) * w, (LAKE.ry / WORLD.h) * h, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x, sy(SEA_Y + 60), w, y + h - sy(SEA_Y + 60));
  // Roads.
  ctx.strokeStyle = "#e8d9ae"; ctx.lineWidth = detailed ? 5 : 3; ctx.lineCap = "round";
  for (const [u, v] of ROADS) {
    const a = nodeById(u), b = nodeById(v);
    ctx.beginPath(); ctx.moveTo(sx(a.x), sy(a.y)); ctx.lineTo(sx(b.x), sy(b.y)); ctx.stroke();
  }
  // Gold route.
  if (state.routePoints && state.routePoints.length > 1) {
    ctx.strokeStyle = "#ffb020"; ctx.lineWidth = detailed ? 6 : 4;
    ctx.setLineDash([2, detailed ? 13 : 9]); ctx.lineDashOffset = -state.time * 40;
    ctx.beginPath();
    ctx.moveTo(sx(state.routePoints[0].x), sy(state.routePoints[0].y));
    for (const p of state.routePoints.slice(1)) ctx.lineTo(sx(p.x), sy(p.y));
    ctx.stroke(); ctx.setLineDash([]);
  }
  // Landmarks.
  ctx.textAlign = "center";
  for (const lm of LANDMARKS) {
    const px = sx(lm.x), py = sy(lm.y);
    ctx.fillStyle = "#26303a";
    ctx.beginPath(); ctx.arc(px, py, detailed ? 13 : 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd98a"; ctx.font = `${detailed ? 16 : 11}px Georgia, serif`;
    ctx.fillText(lm.icon, px, py + (detailed ? 6 : 4));
    if (detailed) {
      ctx.font = "700 19px Georgia, serif";
      ctx.strokeStyle = "rgba(24,36,44,0.85)"; ctx.lineWidth = 4;
      ctx.strokeText(lm.name, px, py - 20);
      ctx.fillStyle = "#fff6e0"; ctx.fillText(lm.name, px, py - 20);
    }
  }
  // Objective star + player arrow.
  if (state.objective) {
    const px = sx(state.objective.x), py = sy(state.objective.y);
    ctx.fillStyle = "#ffb020"; ctx.font = `${detailed ? 34 : 24}px Georgia, serif`;
    ctx.fillText("★", px, py - (detailed ? 26 : 16));
  }
  const px = sx(state.player.x), py = sy(state.player.y);
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.angle);
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#c0503e"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-9, -8); ctx.lineTo(-5, 0); ctx.lineTo(-9, 8); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.restore();
  ctx.strokeStyle = "rgba(255,217,138,0.9)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, detailed ? 18 : 14); ctx.stroke();
}

export function drawMinimap(ctx, view, state) {
  const w = 318, h = 230, x = view.w - w - 18, y = 70;
  panel(ctx, x - 8, y - 8, w + 16, h + 44);
  ctx.fillStyle = "#ffd98a"; ctx.font = "700 16px Georgia, serif"; ctx.textAlign = "left";
  ctx.fillText("MAP · gold road = your route", x + 2, y + h + 26);
  paintMap(ctx, x, y, w, h, state, false);
}

export function drawFullMap(ctx, view, state) {
  ctx.fillStyle = "rgba(16,26,34,0.72)"; ctx.fillRect(0, 0, view.w, view.h);
  const w = Math.min(view.w - 120, (view.h - 170) * (WORLD.w / WORLD.h));
  const h = w * (WORLD.h / WORLD.w);
  const x = (view.w - w) / 2, y = 84;
  panel(ctx, x - 16, y - 58, w + 32, h + 118, 0.96);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd98a"; ctx.font = "700 32px Georgia, serif";
  ctx.fillText("SALTWIND VALE — THE NINE ROADS", view.w / 2, y - 18);
  paintMap(ctx, x, y, w, h, state, true);
  ctx.fillStyle = "#d8e6ee"; ctx.font = "18px Georgia, serif";
  const q = state.quest;
  ctx.fillText(q ? `Task: ${q.title} — ${state.carrying ? "deliver to " + q.toName : "collect at " + q.fromName} · press M to close`
                 : "The circuit is complete — free-roam · press M to close", view.w / 2, y + h + 42);
}

export function drawDialogue(ctx, view, dlg) {
  const w = Math.min(760, view.w - 80), x = (view.w - w) / 2, y = view.h - 196;
  panel(ctx, x, y, w, 118, 0.94);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd98a"; ctx.font = "700 22px Georgia, serif";
  ctx.fillText(dlg.name, x + 24, y + 38);
  ctx.fillStyle = "#fff6e0"; ctx.font = "20px Georgia, serif";
  wrapText(ctx, dlg.line, x + 24, y + 70, w - 48, 26);
}

export function drawToast(ctx, view, text) {
  ctx.font = "700 24px Georgia, serif";
  const w = ctx.measureText(text).width + 56;
  const x = (view.w - w) / 2, y = 104;
  panel(ctx, x, y, w, 54, 0.94);
  ctx.fillStyle = "#ffe9a8"; ctx.textAlign = "center";
  ctx.fillText(text, view.w / 2, y + 36);
}

export function drawTitleScreen(ctx, view, time) {
  ctx.fillStyle = "rgba(14,24,32,0.45)"; ctx.fillRect(0, 0, view.w, view.h);
  const w = Math.min(820, view.w - 80), x = (view.w - w) / 2, y = view.h / 2 - 210;
  panel(ctx, x, y, w, 420, 0.94);
  ctx.textAlign = "center";
  ctx.fillStyle = "#8fe3ff"; ctx.font = "700 19px Georgia, serif";
  ctx.fillText("AN OPEN-WORLD COURIER TALE", view.w / 2, y + 58);
  ctx.fillStyle = "#ffd98a"; ctx.font = "700 64px Georgia, serif";
  ctx.fillText("SALTWIND CIRCUIT", view.w / 2, y + 128);
  ctx.fillStyle = "#fff6e0"; ctx.font = "21px Georgia, serif";
  wrapText(ctx, "Cross one living valley on foot, by courier cart and by skyrail. Nine landmarks, six deliveries, twenty-four sky shards — and every road on the map is a road you can travel.",
    x + 70, y + 176, w - 140, 29);
  ctx.fillStyle = "#d8e6ee"; ctx.font = "19px Georgia, serif";
  ctx.fillText("WASD / arrows — move      Shift — sprint      E — cart & talk", view.w / 2, y + 292);
  ctx.fillText("M — valley map      Mouse wheel — zoom      Click — set a waypoint", view.w / 2, y + 324);
  const pulse = 0.72 + Math.sin(time * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#ffe9a8"; ctx.font = "700 27px Georgia, serif";
  ctx.fillText("Press ENTER to start the circuit", view.w / 2, y + 382);
  ctx.globalAlpha = 1;
}

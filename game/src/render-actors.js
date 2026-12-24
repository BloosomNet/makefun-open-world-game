// Saltwind Circuit — the living valley: courier, neighbours, cart and wildlife.
// Characters are little layered figures with walking legs, swinging arms and a
// scarf that streams behind the courier, so movement has weight on screen.

export function drawPerson(ctx, x, y, opts) {
  const { coat, skin = "#e8b88a", hair = "#4a3220", walk = 0, facing = 1, scarf = null, hat = null, scale = 1 } = opts;
  const bob = Math.abs(Math.sin(walk)) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  ctx.fillStyle = "rgba(30,50,40,0.30)";
  ctx.beginPath(); ctx.ellipse(0, 4, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, -bob);
  // Legs and boots.
  const swing = Math.sin(walk) * 9;
  ctx.strokeStyle = "#3d4654"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(swing, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(-swing, -2); ctx.stroke();
  // Coat body with a belt.
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-11, -22); ctx.quadraticCurveTo(-14, -52, -8, -58);
  ctx.lineTo(9, -58); ctx.quadraticCurveTo(14, -50, 11, -22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.fillRect(-11, -34, 22, 5);
  // Arms.
  ctx.strokeStyle = coat; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-8, -54); ctx.lineTo(-14 - swing * 0.7, -34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, -54); ctx.lineTo(15 + swing * 0.7, -34); ctx.stroke();
  // Head, hair, hat.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(1, -70, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hair;
  ctx.beginPath(); ctx.arc(0, -74, 11, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  if (hat) {
    ctx.fillStyle = hat;
    ctx.beginPath(); ctx.ellipse(1, -78, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-8, -90, 18, 13);
  }
  ctx.fillStyle = "#26303a";
  ctx.beginPath(); ctx.arc(6, -70, 1.9, 0, Math.PI * 2); ctx.fill();
  // The courier's streaming scarf.
  if (scarf) {
    ctx.strokeStyle = scarf; ctx.lineWidth = 7;
    const wave = Math.sin(walk * 1.7) * 5;
    ctx.beginPath(); ctx.moveTo(-4, -60);
    ctx.quadraticCurveTo(-24, -56 + wave, -40, -46 + wave * 1.6); ctx.stroke();
    ctx.fillStyle = scarf; ctx.fillRect(-6, -64, 15, 8);
  }
  ctx.restore();
}

export function drawParcel(ctx, x, y, walk) {
  const bob = Math.abs(Math.sin(walk)) * 3;
  ctx.save(); ctx.translate(x + 16, y - 44 - bob); ctx.rotate(0.08);
  ctx.fillStyle = "#c9a15e"; ctx.fillRect(-13, -11, 26, 22);
  ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 2.4;
  ctx.strokeRect(-13, -11, 26, 22);
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 11); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.stroke();
  ctx.fillStyle = "#c0503e"; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// The courier cart: a cheerful three-wheeled buggy with a parcel bed,
// canvas canopy and headlamps that matter after dark.
export function drawCart(ctx, cart, time, night) {
  const { x, y, angle, speed } = cart;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(30,50,40,0.32)";
  ctx.beginPath(); ctx.ellipse(4, 16, 52, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(angle);
  if (night > 0.35) {
    const g = ctx.createRadialGradient(46, 0, 6, 46, 0, 190);
    g.addColorStop(0, "rgba(255,232,150,0.55)"); g.addColorStop(1, "rgba(255,232,150,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(44, -8); ctx.lineTo(230, -64); ctx.lineTo(230, 64); ctx.lineTo(44, 8); ctx.closePath(); ctx.fill();
  }
  // Wheels with spinning spokes.
  for (const [wx, wy] of [[-32, -24], [-32, 24], [38, -24], [38, 24]]) {
    ctx.fillStyle = "#2c3540";
    ctx.beginPath(); ctx.arc(wx, wy, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#cfd8de"; ctx.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      const a = cart.wheel + (i * Math.PI * 2) / 3;
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + Math.cos(a) * 10, wy + Math.sin(a) * 10); ctx.stroke();
    }
  }
  // Body, parcel bed and canopy.
  ctx.fillStyle = "#c0503e";
  ctx.beginPath(); ctx.roundRect(-46, -27, 96, 54, 14); ctx.fill();
  ctx.fillStyle = "#a03a2c"; ctx.beginPath(); ctx.roundRect(-46, -27, 96, 16, 8); ctx.fill();
  ctx.fillStyle = "#8a6238"; ctx.fillRect(-44, -22, 34, 44);
  ctx.fillStyle = "#c9a15e"; ctx.fillRect(-40, -17, 24, 15); ctx.fillRect(-38, 2, 20, 14);
  ctx.fillStyle = "#f4ead2";
  ctx.beginPath(); ctx.roundRect(-4, -25, 42, 50, 12); ctx.fill();
  ctx.fillStyle = "#bfe3f2"; ctx.beginPath(); ctx.roundRect(18, -19, 16, 38, 6); ctx.fill();
  ctx.fillStyle = "#ffe27a";
  ctx.beginPath(); ctx.arc(49, -17, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(49, 17, 5.5, 0, Math.PI * 2); ctx.fill();
  // Exhaust puffs at speed.
  if (Math.abs(speed) > 60) {
    ctx.fillStyle = "rgba(240,244,246,0.65)";
    for (let i = 0; i < 3; i++) {
      const px = -56 - ((time * 90 + i * 22) % 44);
      ctx.beginPath(); ctx.arc(px, 14 + Math.sin(time * 9 + i) * 3, 4 + i * 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawShard(ctx, x, y, time, i) {
  const bob = Math.sin(time * 2.4 + i * 1.3) * 5;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.shadowColor = "rgba(90,200,255,0.9)"; ctx.shadowBlur = 16;
  ctx.fillStyle = "#8fe3ff";
  ctx.beginPath();
  ctx.moveTo(0, -17); ctx.lineTo(9, 0); ctx.lineTo(0, 17); ctx.lineTo(-9, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8fbff";
  ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(9, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawBird(ctx, x, y, flap, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.strokeStyle = "rgba(38,54,66,0.85)"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  const w = Math.sin(flap) * 7;
  ctx.beginPath();
  ctx.moveTo(-13, -w); ctx.quadraticCurveTo(-5, 2, 0, 0);
  ctx.quadraticCurveTo(5, 2, 13, -w);
  ctx.stroke();
  ctx.restore();
}

export function drawDeer(ctx, x, y, walk, facing) {
  ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1);
  ctx.fillStyle = "rgba(30,50,40,0.28)";
  ctx.beginPath(); ctx.ellipse(0, 4, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a6238"; ctx.lineWidth = 5; ctx.lineCap = "round";
  const s = Math.sin(walk) * 7;
  for (const [lx, ph] of [[-16, 0], [-11, Math.PI], [15, Math.PI], [20, 0]]) {
    ctx.beginPath(); ctx.moveTo(lx, -18); ctx.lineTo(lx + Math.sin(walk + ph) * 6, 0); ctx.stroke();
  }
  ctx.fillStyle = "#b07f4a";
  ctx.beginPath(); ctx.ellipse(0, -27, 27, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f4ead2";
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-14 + i * 9, -30 + (i % 2) * 7, 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = "#b07f4a"; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(22, -32); ctx.lineTo(34, -48); ctx.stroke();
  ctx.fillStyle = "#c08d54";
  ctx.beginPath(); ctx.ellipse(40, -50, 10, 7, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#e8dcc0"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(36, -56); ctx.lineTo(30, -72); ctx.moveTo(33, -64); ctx.lineTo(24, -68); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(42, -56); ctx.lineTo(40, -74); ctx.moveTo(41, -65); ctx.lineTo(48, -70); ctx.stroke();
  ctx.restore();
}

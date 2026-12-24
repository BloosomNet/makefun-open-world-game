// Saltwind Circuit — world data: one hand-built valley, its roads, people and work.
// The whole map is authored here (landmarks, road graph, quests) and dressed by a
// seeded scatter, so every visit to the valley looks the same and the map matches.

export const WORLD = { w: 3600, h: 2600, name: "Saltwind Vale" };

// Nine named landmarks. `kind` picks the building set the renderer draws.
export const LANDMARKS = [
  { id: "port",     name: "Port Sable",          x: 420,  y: 2050, kind: "harbor",      icon: "⚓", blurb: "Fishing boats, salt sheds and the ferry bell." },
  { id: "town",     name: "Bramblewick Town",    x: 1500, y: 1500, kind: "town",        icon: "⌂", blurb: "Market square, courier yard and the clock tower." },
  { id: "lake",     name: "Mirror Lake",         x: 1050, y: 900,  kind: "lake",        icon: "◍", blurb: "Still water that doubles the sky at dawn." },
  { id: "pine",     name: "Pinewatch Lodge",     x: 520,  y: 520,  kind: "lodge",       icon: "♣", blurb: "Rangers, resin lamps and the deep pinewood." },
  { id: "observ",   name: "Cinder Observatory",  x: 2050, y: 620,  kind: "observatory", icon: "✦", blurb: "A brass dome watching for falling stars." },
  { id: "peaks",    name: "Hollow Peaks Skyrail",x: 3050, y: 480,  kind: "skyrail",     icon: "△", blurb: "Cable cars over snowfields and cloud." },
  { id: "ruins",    name: "Auric Ruins",         x: 2600, y: 1350, kind: "ruins",       icon: "♜", blurb: "Gold-leaf arches of the road builders." },
  { id: "dunes",    name: "Sunspill Dunes",      x: 3050, y: 2150, kind: "dunes",       icon: "☀", blurb: "Hot sand, glass flowers and mirage pools." },
  { id: "fen",      name: "Windmill Fen",        x: 1750, y: 2250, kind: "windmill",    icon: "✿", blurb: "Reed beds, slow sails and frog song." },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Road graph: junctions plus landmark stops. Edges are the drivable roads;
// the route finder walks this graph, so the gold route follows real roads.
export const NODES = [
  ...LANDMARKS.map((l) => ({ id: l.id, x: l.x, y: l.y })),
  { id: "j-west",  x: 900,  y: 1650 },
  { id: "j-north", x: 1500, y: 800 },
  { id: "j-east",  x: 2350, y: 1000 },
  { id: "j-south", x: 2250, y: 1950 },
  { id: "j-coast", x: 800,  y: 2250 },
];
export const nodeById = (id) => NODES.find((n) => n.id === id);

export const ROADS = [
  ["port", "j-coast"], ["j-coast", "fen"], ["fen", "j-south"], ["j-south", "dunes"],
  ["port", "j-west"], ["j-west", "town"], ["town", "fen"], ["town", "j-south"],
  ["j-west", "lake"], ["lake", "pine"], ["lake", "j-north"], ["j-north", "town"],
  ["j-north", "observ"], ["observ", "j-east"], ["j-east", "peaks"], ["observ", "peaks"],
  ["j-east", "ruins"], ["ruins", "j-south"], ["ruins", "dunes"], ["town", "ruins"],
  ["pine", "j-north"], ["lake", "town"],
];

// Curved road geometry: each edge bows through a deterministic midpoint so
// roads sweep through the valley instead of ruling straight lines across it.
export function roadCurve(a, b) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const bow = Math.sin((a.x * 7 + b.y * 13) % 6.28) * Math.min(150, len * 0.18);
  return { a, b, cx: mx - (dy / len) * bow, cy: my + (dx / len) * bow };
}
export const ROAD_CURVES = ROADS.map(([u, v]) => roadCurve(nodeById(u), nodeById(v)));

export function pointOnCurve(c, t) {
  const u = 1 - t;
  return {
    x: u * u * c.a.x + 2 * u * t * c.cx + t * t * c.b.x,
    y: u * u * c.a.y + 2 * u * t * c.cy + t * t * c.b.y,
  };
}

// Dijkstra over the road graph; returns node ids from `from` to `to`.
export function findRoute(fromId, toId) {
  const dist = new Map([[fromId, 0]]), prev = new Map(), open = new Set([fromId]);
  while (open.size) {
    let cur = null, best = Infinity;
    for (const id of open) if (dist.get(id) < best) { best = dist.get(id); cur = id; }
    if (cur === toId) break;
    open.delete(cur);
    for (const [u, v] of ROADS) {
      const nxt = u === cur ? v : v === cur ? u : null;
      if (!nxt) continue;
      const a = nodeById(cur), b = nodeById(nxt);
      const d = best + Math.hypot(a.x - b.x, a.y - b.y);
      if (d < (dist.get(nxt) ?? Infinity)) { dist.set(nxt, d); prev.set(nxt, cur); open.add(nxt); }
    }
  }
  if (!prev.has(toId) && toId !== fromId) return [fromId, toId];
  const path = [toId];
  while (path[0] !== fromId) path.unshift(prev.get(path[0]));
  return path;
}

export function nearestNode(x, y) {
  let best = NODES[0], bd = Infinity;
  for (const n of NODES) { const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < bd) { bd = d; best = n; } }
  return best;
}

// People of the vale. Each stands at a landmark, walks a small patrol and talks.
export const NPCS = [
  { name: "Mara the Ferrymaster", at: "port",   dx: 60,  dy: -40, coat: "#2e6f8e", line: "Tide's turning, courier. Port Sable sends its best parcels by road, not by gull." },
  { name: "Old Tobin",            at: "town",   dx: -90, dy: 30,  coat: "#8e5a2e", line: "Bramblewick clock runs five minutes fast. We like our mornings eager." },
  { name: "Sister Wren",          at: "lake",   dx: 40,  dy: 90,  coat: "#4a7a4f", line: "Mirror Lake keeps every sky it has ever seen. Walk soft, courier." },
  { name: "Ranger Holt",          at: "pine",   dx: 70,  dy: 20,  coat: "#33523a", line: "Pinewatch rule one: if the forest goes quiet, stop and listen." },
  { name: "Dr. Ilse Vane",        at: "observ", dx: -60, dy: 60,  coat: "#5a4a8e", line: "Three falling stars this week. The Cinder dome earns its brass." },
  { name: "Piotr Skyrail",        at: "peaks",  dx: -80, dy: 50,  coat: "#a03a3a", line: "Cable car leaves when the wind says so. Today the wind says: soon." },
  { name: "Nima of the Arches",   at: "ruins",  dx: 50,  dy: -70, coat: "#b8860b", line: "The Auric builders paved roads before they built houses. Wise people." },
  { name: "Sef the Glassblower",  at: "dunes",  dx: -70, dy: -30, coat: "#c46a2a", line: "Sunspill sand makes glass that remembers noon. Mind the heat, courier." },
  { name: "Fenna Reed",           at: "fen",    dx: 80,  dy: 40,  coat: "#6a8e3a", line: "Windmill Fen grinds slow and sings slower. The frogs keep time." },
];

// The courier circuit: a six-leg story that crosses the whole valley,
// on foot, by cart and finally by skyrail, ending at the festival.
export const QUESTS = [
  { title: "Salt for the Market",   from: "port",   to: "town",   item: "a sack of Port Sable salt",        reward: 30, brief: "Mara needs salt at Bramblewick market before the stalls open." },
  { title: "Resin Lamps",           from: "town",   to: "pine",   item: "a crate of resin lamps",           reward: 45, brief: "Ranger Holt is relighting the Pinewatch trail." },
  { title: "A Lens for the Dome",   from: "pine",   to: "observ", item: "a polished star-lens",             reward: 60, brief: "Dr. Vane cannot watch falling stars through a cracked lens." },
  { title: "Charts over the Peaks", from: "observ", to: "peaks",  item: "sealed weather charts",            reward: 80, brief: "Piotr reads the wind better with charts in hand." },
  { title: "Glass for the Arches",  from: "peaks",  to: "dunes",  item: "a skyrail pass and glass panes",   reward: 100, brief: "Sef will glaze the Auric arches with Sunspill glass." },
  { title: "The Festival Bell",     from: "dunes",  to: "fen",    item: "the little festival bell",         reward: 150, brief: "Ring in the Saltwind festival at Windmill Fen." },
];

// Deterministic scatter (mulberry32) so props, trees and shards never move
// between visits — the map a player learns is the map they keep.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const LAKE = { x: 1050, y: 900, rx: 430, ry: 300 };
export const SEA_Y = 2320; // southern shore below this line is open water

export function terrainAt(x, y) {
  if (y > SEA_Y + Math.sin(x * 0.004) * 60) return "sea";
  const lakeD = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  if (lakeD < 1) return "lake";
  if (x > 2650 && y < 950) return "snow";
  if (x > 2400 && y > 1650) return "sand";
  if (x < 1150 && y < 1050) return "pinewood";
  if (y > 1950 && x > 1200 && x < 2400) return "fen";
  if (Math.hypot(x - 1500, y - 1500) < 520) return "meadow";
  return "grass";
}

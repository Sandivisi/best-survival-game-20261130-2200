// Pulau Kala — pulau tempat permainan berlangsung: tanah, pohon, batu,
// semak beri, mata air, dan bangunan yang dibuat pemain.
var K = (window.KALA = window.KALA || {});

// Jenis tanah berdasarkan posisi: pasir di tepi, rumput di tengah.
K.terrainAt = function terrainAt(x, y) {
  const cfg = K.CONFIG;
  const margin = 150;
  if (x < margin || x > cfg.worldWidth - margin || y < margin || y > cfg.worldHeight - margin) {
    return "sand";
  }
  return "grass";
};

// Bangun satu pulau baru dari seed tetap: selalu sama tiap dimuat.
K.buildWorld = function buildWorld() {
  const cfg = K.CONFIG;
  const rng = K.makeRng(20261130);
  const world = {
    trees: [],
    rocks: [],
    bushes: [],
    springs: [],
    campfires: [],
    shelters: [],
    decorations: [],
    pond: { x: 1880, y: 480, rx: 220, ry: 130 },
  };

  // Mata air tawar di sisi barat pulau.
  world.springs.push({ x: 420, y: 900, r: 46, cooldown: 0 });

  // Hutan: tiga rumpun pohon kelapa dan pohon kayu.
  const groves = [
    { x: 700, y: 500, n: 16, spread: 260 },
    { x: 1500, y: 1200, n: 18, spread: 300 },
    { x: 2050, y: 1150, n: 12, spread: 220 },
  ];
  groves.forEach((g) => {
    for (let i = 0; i < g.n; i++) {
      const x = K.clamp(g.x + K.randRange(rng, -g.spread, g.spread), 190, cfg.worldWidth - 190);
      const y = K.clamp(g.y + K.randRange(rng, -g.spread, g.spread), 190, cfg.worldHeight - 190);
      if (K.distance(x, y, world.pond.x, world.pond.y) < 260) continue;
      world.trees.push({
        x,
        y,
        kind: rng() < 0.45 ? "palm" : "wood",
        hitsLeft: cfg.chopHitsPerTree,
        sway: rng() * Math.PI * 2,
        size: K.randRange(rng, 0.85, 1.2),
      });
    }
  });

  // Batu-batu tersebar, lebih banyak di sisi timur yang berbukit.
  for (let i = 0; i < 16; i++) {
    const x = K.randRange(rng, 220, cfg.worldWidth - 220);
    const y = K.randRange(rng, 220, cfg.worldHeight - 220);
    if (K.distance(x, y, world.pond.x, world.pond.y) < 250) continue;
    world.rocks.push({
      x,
      y,
      hitsLeft: cfg.mineHitsPerRock,
      size: K.randRange(rng, 0.8, 1.25),
      shade: K.pickOne(rng, ["#8d8d94", "#7c7c86", "#9a9aa2"]),
    });
  }

  // Semak beri di dekat hutan dan mata air.
  for (let i = 0; i < 14; i++) {
    const x = K.randRange(rng, 220, cfg.worldWidth - 220);
    const y = K.randRange(rng, 220, cfg.worldHeight - 220);
    if (K.distance(x, y, world.pond.x, world.pond.y) < 240) continue;
    world.bushes.push({
      x,
      y,
      berries: cfg.berriesPerBush,
      regrowIn: 0,
      size: K.randRange(rng, 0.9, 1.2),
    });
  }

  // Rumput liar, bunga kecil, dan kerang di pantai sebagai hiasan.
  for (let i = 0; i < 240; i++) {
    const x = K.randRange(rng, 40, cfg.worldWidth - 40);
    const y = K.randRange(rng, 40, cfg.worldHeight - 40);
    const ground = K.terrainAt(x, y);
    world.decorations.push({
      x,
      y,
      kind: ground === "sand" ? "shell" : K.pickOne(rng, ["tuft", "tuft", "flower", "tuft"]),
      hue: K.randRange(rng, 0, 1),
    });
  }

  return world;
};

// Cari pohon hidup terdekat dari satu titik (untuk menebang).
K.nearestTree = function nearestTree(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  world.trees.forEach((t) => {
    if (t.hitsLeft <= 0) return;
    const d = K.distance(x, y, t.x, t.y);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  });
  return best;
};

// Cari batu utuh terdekat (untuk menambang).
K.nearestRock = function nearestRock(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  world.rocks.forEach((r) => {
    if (r.hitsLeft <= 0) return;
    const d = K.distance(x, y, r.x, r.y);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  });
  return best;
};

// Cari semak berbuah terdekat (untuk memetik).
K.nearestBush = function nearestBush(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  world.bushes.forEach((b) => {
    if (b.berries <= 0) return;
    const d = K.distance(x, y, b.x, b.y);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  });
  return best;
};

// Cari api unggun terdekat (untuk menghangatkan dan memasak).
K.nearestCampfire = function nearestCampfire(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  world.campfires.forEach((f) => {
    const d = K.distance(x, y, f.x, f.y);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  });
  return best;
};

// Cari tempat berlindung terdekat (untuk tidur).
K.nearestShelter = function nearestShelter(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  world.shelters.forEach((s) => {
    const d = K.distance(x, y, s.x, s.y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  });
  return best;
};

// Apakah satu titik berada di dalam kolam (tidak bisa dilewati).
K.inPond = function inPond(world, x, y) {
  const dx = (x - world.pond.x) / world.pond.rx;
  const dy = (y - world.pond.y) / world.pond.ry;
  return dx * dx + dy * dy < 1;
};

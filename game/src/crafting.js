// Pulau Kala — mengumpulkan, membangun, dan memasak. Satu tombol E memakai
// benda terdekat; F / G / C membangun dari inventaris.
var K = (window.KALA = window.KALA || {});

// Percikan kecil saat menebang, menambang, atau memetik.
K.burstParticles = function burstParticles(state, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = K.randRange(Math.random, 30, 110);
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 30,
      t: 0,
      life: K.randRange(Math.random, 0.4, 0.8),
      color,
      size: K.randRange(Math.random, 2, 4.5),
    });
  }
};

// Aksi konteks (tombol E): pakai benda terdekat dalam jangkauan.
K.interact = function interact(state) {
  const p = state.player;
  const cfg = K.CONFIG;
  const w = state.world;

  // 1. Masak di api unggun bila membawa bahan mentah.
  const fire = K.nearestCampfire(w, p.x, p.y, cfg.interactRange);
  if (fire) {
    if (p.inventory.meat > 0) {
      p.inventory.meat -= 1;
      p.inventory.cookedMeat += 1;
      state.stats.cooked += 1;
      state.toasts.push({ text: "Daging dipanggang! Tekan 3 untuk makan", t: 0, life: 3 });
      K.burstParticles(state, fire.x, fire.y - 10, "#ffb347", 10);
      K.audio.fire();
      return true;
    }
    if (p.inventory.berry >= 2) {
      p.inventory.berry -= 2;
      p.inventory.cookedMeal += 1;
      state.stats.cooked += 1;
      state.toasts.push({ text: "Beri dimasak jadi makanan hangat! Tekan 2", t: 0, life: 3 });
      K.burstParticles(state, fire.x, fire.y - 10, "#ffb347", 10);
      K.audio.fire();
      return true;
    }
    state.toasts.push({ text: "Api menyala. Bawa daging atau 2 beri untuk memasak", t: 0, life: 3 });
    return true;
  }

  // 2. Tidur bila dekat tempat berlindung.
  if (K.nearestShelter(w, p.x, p.y, cfg.interactRange)) {
    if (K.sleepInShelter(state)) return true;
  }

  // 3. Minum di mata air.
  if (K.distance(p.x, p.y, w.springs[0].x, w.springs[0].y) < cfg.interactRange + 20) {
    return K.drinkSpring(state);
  }

  // 4. Tebang pohon terdekat.
  const tree = K.nearestTree(w, p.x, p.y, cfg.interactRange);
  if (tree) {
    p.chopT = 0.28;
    tree.hitsLeft -= 1;
    p.energy = K.clamp(p.energy - cfg.energyDrainWork, 0, 100);
    K.burstParticles(state, tree.x, tree.y - 10, "#8a5a2b", 8);
    K.audio.chop();
    if (tree.hitsLeft <= 0) {
      p.inventory.wood += cfg.woodPerTree;
      state.stats.gathered += cfg.woodPerTree;
      state.toasts.push({ text: "+" + cfg.woodPerTree + " Kayu", t: 0, life: 2.5 });
      state.floaters.push({ x: tree.x, y: tree.y - 40, text: "+" + cfg.woodPerTree + " Kayu", t: 0, life: 1.3, color: "#e8b06a" });
      K.audio.pickup();
    }
    return true;
  }

  // 5. Tambang batu terdekat.
  const rock = K.nearestRock(w, p.x, p.y, cfg.interactRange);
  if (rock) {
    p.chopT = 0.28;
    rock.hitsLeft -= 1;
    p.energy = K.clamp(p.energy - cfg.energyDrainWork, 0, 100);
    K.burstParticles(state, rock.x, rock.y - 8, "#b9b9c0", 8);
    K.audio.chop();
    if (rock.hitsLeft <= 0) {
      p.inventory.stone += cfg.stonePerRock;
      state.stats.gathered += cfg.stonePerRock;
      state.toasts.push({ text: "+" + cfg.stonePerRock + " Batu", t: 0, life: 2.5 });
      state.floaters.push({ x: rock.x, y: rock.y - 30, text: "+" + cfg.stonePerRock + " Batu", t: 0, life: 1.3, color: "#cfcfd6" });
      K.audio.pickup();
    }
    return true;
  }

  // 6. Petik beri dari semak terdekat.
  const bush = K.nearestBush(w, p.x, p.y, cfg.interactRange);
  if (bush) {
    const got = bush.berries;
    bush.berries = 0;
    bush.regrowIn = 60;
    p.inventory.berry += got;
    state.stats.gathered += got;
    state.toasts.push({ text: "+" + got + " Beri — tekan 1 untuk makan", t: 0, life: 2.5 });
    state.floaters.push({ x: bush.x, y: bush.y - 26, text: "+" + got + " Beri", t: 0, life: 1.3, color: "#ff6b81" });
    K.burstParticles(state, bush.x, bush.y - 8, "#ff6b81", 8);
    K.audio.pickup();
    return true;
  }

  state.toasts.push({ text: "Tidak ada yang bisa dipakai di sini", t: 0, life: 2 });
  return false;
};

// Apakah inventaris cukup untuk satu resep?
K.canAfford = function canAfford(state, recipeKey) {
  const inv = state.player.inventory;
  const cost = K.RECIPES[recipeKey].cost;
  return Object.keys(cost).every((k) => (inv[k] || 0) >= cost[k]);
};

// Bayar biaya resep dari inventaris.
K.payCost = function payCost(state, recipeKey) {
  const inv = state.player.inventory;
  const cost = K.RECIPES[recipeKey].cost;
  Object.keys(cost).forEach((k) => {
    inv[k] -= cost[k];
  });
};

// Bangun api unggun (F) di samping pemain.
K.buildCampfire = function buildCampfire(state) {
  const p = state.player;
  if (!K.canAfford(state, "campfire")) {
    state.toasts.push({ text: "Api unggun butuh 5 kayu + 3 batu", t: 0, life: 3 });
    return false;
  }
  K.payCost(state, "campfire");
  state.world.campfires.push({ x: p.x + p.facingX * 44, y: p.y + p.facingY * 44, lit: true });
  state.stats.built += 1;
  state.toasts.push({ text: "Api unggun menyala! Hangat dan tempat memasak", t: 0, life: 3 });
  K.audio.fire();
  return true;
};

// Bangun tempat berlindung (G) di samping pemain.
K.buildShelter = function buildShelter(state) {
  const p = state.player;
  if (!K.canAfford(state, "shelter")) {
    state.toasts.push({ text: "Tempat berlindung butuh 10 kayu + 4 batu", t: 0, life: 3 });
    return false;
  }
  K.payCost(state, "shelter");
  state.world.shelters.push({ x: p.x + p.facingX * 56, y: p.y + p.facingY * 56 });
  state.stats.built += 1;
  state.toasts.push({ text: "Tempat berlindung jadi! Tekan E di dekatnya untuk tidur", t: 0, life: 3 });
  K.audio.craft();
  return true;
};

// Buat tombak (C) dari kayu dan batu.
K.craftSpear = function craftSpear(state) {
  const p = state.player;
  if (p.inventory.spear > 0) {
    state.toasts.push({ text: "Kamu sudah punya tombak", t: 0, life: 2 });
    return false;
  }
  if (!K.canAfford(state, "spear")) {
    state.toasts.push({ text: "Tombak butuh 2 kayu + 1 batu", t: 0, life: 3 });
    return false;
  }
  K.payCost(state, "spear");
  p.inventory.spear = 1;
  state.stats.built += 1;
  state.toasts.push({ text: "Tombak jadi! Tekan Spasi untuk menyerang", t: 0, life: 3 });
  K.audio.craft();
  return true;
};

// Teks petunjuk aksi konteks untuk benda terdekat (ditampilkan di HUD).
K.contextHint = function contextHint(state) {
  const p = state.player;
  const cfg = K.CONFIG;
  const w = state.world;
  if (K.nearestCampfire(w, p.x, p.y, cfg.interactRange)) return "[E] Masak di api";
  if (K.nearestShelter(w, p.x, p.y, cfg.interactRange)) return "[E] Tidur sampai pagi";
  if (K.distance(p.x, p.y, w.springs[0].x, w.springs[0].y) < cfg.interactRange + 20) return "[E] Minum air segar";
  if (K.nearestTree(w, p.x, p.y, cfg.interactRange)) return "[E] Tebang pohon";
  if (K.nearestRock(w, p.x, p.y, cfg.interactRange)) return "[E] Tambang batu";
  if (K.nearestBush(w, p.x, p.y, cfg.interactRange)) return "[E] Petik beri";
  return "";
};

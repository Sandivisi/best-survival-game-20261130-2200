// Pulau Kala — pemain: posisi, statistik bertahan hidup, dan jam dunia.
var K = (window.KALA = window.KALA || {});

// Keadaan awal pemain: terdampar di pantai selatan pulau.
K.newPlayer = function newPlayer() {
  return {
    x: 1300,
    y: 1450,
    radius: 16,
    facingX: 0,
    facingY: -1,
    moving: false,
    health: 100,
    hunger: 82,
    thirst: 78,
    energy: 100,
    attackT: 0,
    swingT: 0,
    hurtT: 0,
    chopT: 0,
    inventory: {
      wood: 0,
      stone: 0,
      berry: 2,
      meat: 0,
      cookedMeal: 0,
      cookedMeat: 0,
      spear: 0,
    },
  };
};

// Keadaan awal satu permainan.
K.newGameState = function newGameState() {
  return {
    screen: "title", // title | play | gameover
    paused: false,
    day: 1,
    // Jam dunia dalam jam (0-24). Hari dimulai pukul 07.00.
    clock: K.CONFIG.startHour,
    rain: 0, // detik hujan tersisa; 0 berarti cerah
    rainTimer: 0, // penghitung acak mulai hujan
    boars: [],
    duskSpawned: false,
    nightSpawned: false,
    player: K.newPlayer(),
    world: K.buildWorld(),
    toasts: [],
    floaters: [],
    particles: [],
    stats: { gathered: 0, built: 0, boarsDown: 0, cooked: 0 },
    time: 0,
  };
};

// Apakah sekarang malam menurut jam dunia?
K.isNight = function isNight(state) {
  const h = state.clock;
  return h >= K.CONFIG.nightStartHour || h < K.CONFIG.nightEndHour;
};

// Apakah sekarang senja (satu jam sebelum malam)?
K.isDusk = function isDusk(state) {
  return state.clock >= K.CONFIG.nightStartHour - 1 && state.clock < K.CONFIG.nightStartHour;
};

// Jam dunia dalam format 24 jam, mis. "07:00".
K.clockText = function clockText(state) {
  const h = Math.floor(state.clock) % 24;
  const m = Math.floor((state.clock % 1) * 60);
  return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
};

// Gerakkan pemain dengan input arah; kolam menghalangi jalan.
K.movePlayer = function movePlayer(state, dx, dy, dt) {
  const p = state.player;
  const cfg = K.CONFIG;
  if (dx === 0 && dy === 0) {
    p.moving = false;
    return;
  }
  const len = Math.sqrt(dx * dx + dy * dy);
  const nx = p.x + (dx / len) * cfg.playerSpeed * dt;
  const ny = p.y + (dy / len) * cfg.playerSpeed * dt;
  p.facingX = dx / len;
  p.facingY = dy / len;
  p.moving = true;
  if (!K.inPond(state.world, nx, p.y)) p.x = K.clamp(nx, 40, cfg.worldWidth - 40);
  if (!K.inPond(state.world, p.x, ny)) p.y = K.clamp(ny, 40, cfg.worldHeight - 40);
};

// Pemain terluka: kurangi darah, dorong menjauh dari sumber bahaya.
K.hurtPlayer = function hurtPlayer(state, amount, fromX, fromY) {
  const p = state.player;
  p.health -= amount;
  p.hurtT = 0.4;
  const dx = p.x - fromX;
  const dy = p.y - fromY;
  const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  p.x = K.clamp(p.x + (dx / len) * 26, 40, K.CONFIG.worldWidth - 40);
  p.y = K.clamp(p.y + (dy / len) * 26, 40, K.CONFIG.worldHeight - 40);
  K.audio.hurt();
  state.floaters.push({ x: p.x, y: p.y - 26, text: "-" + amount, t: 0, life: 1.1, color: "#ff5a4e" });
  if (p.health <= 0) {
    p.health = 0;
    K.endGame(state);
  }
};

// Perbarui lapar, haus, energi, dan kesehatan tiap detik permainan.
K.updateNeeds = function updateNeeds(state, dt) {
  const p = state.player;
  const cfg = K.CONFIG;
  const night = K.isNight(state);

  let hungerRate = night ? cfg.nightHungerDrain : cfg.hungerDrain;
  p.hunger = K.clamp(p.hunger - hungerRate * dt, 0, 100);
  p.thirst = K.clamp(p.thirst - cfg.thirstDrain * dt, 0, 100);
  if (state.rain > 0) {
    p.thirst = K.clamp(p.thirst + cfg.rainThirstGain * dt, 0, 100);
  }
  if (p.moving) p.energy = K.clamp(p.energy - cfg.energyDrainMove * dt, 0, 100);

  // Kedinginan: malam hari jauh dari api unggun menggerogoti darah.
  if (night) {
    let warm = false;
    state.world.campfires.forEach((f) => {
      if (K.distance(p.x, p.y, f.x, f.y) < cfg.coldRadiusFire) warm = true;
    });
    if (!warm) {
      p.health = K.clamp(p.health - cfg.healthColdPerSec * dt, 0, 100);
      if (p.health <= 0) {
        K.endGame(state);
        return;
      }
    }
  }

  // Kelaparan dan kehausan menggerogoti darah; kenyang memulihkan.
  if (p.hunger <= 0) p.health -= cfg.healthStarve * dt;
  if (p.thirst <= 0) p.health -= cfg.healthThirst * dt;
  if (p.hunger > 40 && p.thirst > 40 && p.health > 0 && p.health < 100) {
    p.health = K.clamp(p.health + cfg.healthRegen * dt, 0, 100);
  }
  if (p.health <= 0) {
    p.health = 0;
    K.endGame(state);
  }
};

// Makan satu porsi dari inventaris (tombol 1 / 2 / 3).
K.eatFood = function eatFood(state, kind) {
  const p = state.player;
  const inv = p.inventory;
  let key = null;
  if (kind === "berry") key = "berry";
  if (kind === "cookedMeal") key = "cookedMeal";
  if (kind === "cookedMeat") key = "cookedMeat";
  if (!key || inv[key] <= 0) return false;
  const food = K.FOOD[key];
  inv[key] -= 1;
  p.hunger = K.clamp(p.hunger + food.hunger, 0, 100);
  p.health = K.clamp(p.health + food.health, 0, 100);
  state.toasts.push({ text: "Makan " + food.label + " (+" + food.hunger + " lapar)", t: 0, life: 2.5 });
  state.floaters.push({ x: p.x, y: p.y - 30, text: "+" + food.hunger, t: 0, life: 1.2, color: "#7ee787" });
  K.audio.eat();
  return true;
};

// Minum di mata air: pulihkan haus.
K.drinkSpring = function drinkSpring(state) {
  const p = state.player;
  const spring = state.world.springs[0];
  if (K.distance(p.x, p.y, spring.x, spring.y) > K.CONFIG.interactRange + 20) return false;
  if (spring.cooldown > 0) {
    state.toasts.push({ text: "Mata air perlu jeda sebentar…", t: 0, life: 2 });
    return false;
  }
  p.thirst = K.clamp(p.thirst + 45, 0, 100);
  spring.cooldown = 4;
  state.toasts.push({ text: "Minum air segar (+45 haus)", t: 0, life: 2.5 });
  state.floaters.push({ x: p.x, y: p.y - 30, text: "+45", t: 0, life: 1.2, color: "#6fc3ff" });
  K.audio.pickup();
  return true;
};

// Tidur di tempat berlindung: lompat ke pagi hari berikutnya.
K.sleepInShelter = function sleepInShelter(state) {
  const p = state.player;
  const shelter = K.nearestShelter(state.world, p.x, p.y, K.CONFIG.interactRange);
  if (!shelter) return false;
  state.day += 1;
  state.clock = K.CONFIG.startHour;
  p.energy = 100;
  p.health = K.clamp(p.health + 15, 0, 100);
  p.hunger = K.clamp(p.hunger - 18, 0, 100);
  p.thirst = K.clamp(p.thirst - 22, 0, 100);
  state.duskSpawned = false;
  state.nightSpawned = false;
  state.boars = [];
  // Semak beri tumbuh kembali setiap pagi.
  state.world.bushes.forEach((b) => {
    b.berries = K.CONFIG.berriesPerBush;
  });
  state.toasts.push({ text: "Pagi hari " + state.day + " — kamu bertahan satu hari lagi!", t: 0, life: 3.5 });
  return true;
};

// Permainan berakhir: layar game over.
K.endGame = function endGame(state) {
  if (state.screen === "gameover") return;
  state.screen = "gameover";
  K.audio.gameover();
};

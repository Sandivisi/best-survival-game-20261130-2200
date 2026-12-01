// Pulau Kala — putaran utama: input, jam dunia, cuaca, kamera, dan adegan.
// File ini menyatukan semua modul; tidak ada gambar di luar canvas ini.
var K = (window.KALA = window.KALA || {});

K.game = (function startPulauKala() {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const cfg = K.CONFIG;

  let state = K.newGameState();
  let lastTs = 0;
  let cam = { x: 0, y: 0 };

  const keys = {};
  let mouse = { x: 0, y: 0, clicked: false };

  function resetCamera() {
    cam.x = K.clamp(state.player.x - cfg.viewWidth / 2, 0, cfg.worldWidth - cfg.viewWidth);
    cam.y = K.clamp(state.player.y - cfg.viewHeight / 2, 0, cfg.worldHeight - cfg.viewHeight);
  }
  resetCamera();

  // ---------- Input ----------
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys[k] = true;

    if (state.screen === "title" && (k === "enter" || k === " ")) {
      beginPlay();
      return;
    }
    if (state.screen === "gameover" && k === "r") {
      restart();
      return;
    }
    if (state.screen !== "play") return;
    if (k === "p" || k === "escape") {
      state.paused = !state.paused;
      return;
    }
    if (state.paused) return;
    if (k === "e") K.interact(state);
    if (k === "f") K.buildCampfire(state);
    if (k === "g") K.buildShelter(state);
    if (k === "c") K.craftSpear(state);
    if (k === " ") K.playerAttack(state);
    if (k === "1") K.eatFood(state, "berry");
    if (k === "2") K.eatFood(state, "cookedMeal");
    if (k === "3") K.eatFood(state, "cookedMeat");
    if (k === "m") {
      const muted = K.audio.toggleMute();
      state.toasts.push({ text: muted ? "Suara dimatikan" : "Suara dinyalakan", t: 0, life: 2 });
    }
  });
  window.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * cfg.viewWidth;
    mouse.y = ((e.clientY - r.top) / r.height) * cfg.viewHeight;
  });
  canvas.addEventListener("click", () => {
    if (state.screen === "title") {
      beginPlay();
      return;
    }
    if (state.screen === "gameover") {
      restart();
      return;
    }
    if (state.screen !== "play" || state.paused) return;
    // Klik pada benda di dekat pemain sama dengan menekan E.
    const wx = mouse.x + cam.x;
    const wy = mouse.y + cam.y;
    if (K.distance(wx, wy, state.player.x, state.player.y) < cfg.interactRange + 60) {
      K.interact(state);
    }
  });

  function beginPlay() {
    state.screen = "play";
    K.audio.ensure();
  }

  function restart() {
    state = K.newGameState();
    state.screen = "play";
    resetCamera();
  }

  // ---------- Putaran permainan ----------
  function step(ts) {
    requestAnimationFrame(step);
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    state.time += dt;

    if (state.screen === "play" && !state.paused) {
      update(dt);
    }
    draw();
  }

  function update(dt) {
    const p = state.player;

    // Gerakan dari keyboard.
    let dx = 0;
    let dy = 0;
    if (keys["w"] || keys["arrowup"]) dy -= 1;
    if (keys["s"] || keys["arrowdown"]) dy += 1;
    if (keys["a"] || keys["arrowleft"]) dx -= 1;
    if (keys["d"] || keys["arrowright"]) dx += 1;
    K.movePlayer(state, dx, dy, dt);

    // Jam dunia berjalan; satu hari penuh = dayLengthSec detik.
    state.clock += (24 / cfg.dayLengthSec) * dt;
    if (state.clock >= 24) {
      state.clock -= 24;
      state.day += 1;
      state.duskSpawned = false;
      state.nightSpawned = false;
      state.boars = [];
      state.world.bushes.forEach((b) => {
        b.berries = cfg.berriesPerBush;
      });
      state.toasts.push({ text: "Pagi hari " + state.day + " — kamu bertahan satu hari lagi!", t: 0, life: 3.5 });
    }

    // Hujan: kadang mulai, lalu reda sendiri.
    state.rainTimer += dt;
    if (state.rain > 0) {
      state.rain -= dt;
      if (state.rain <= 0) state.toasts.push({ text: "Hujan reda", t: 0, life: 2 });
    } else if (state.rainTimer > 1) {
      state.rainTimer = 0;
      if (Math.random() < cfg.rainStartChance) {
        state.rain = K.randRange(Math.random, cfg.rainMinSec, cfg.rainMaxSec);
        state.toasts.push({ text: "Hujan turun — haus pulih pelan", t: 0, life: 3 });
      }
    }

    // Babi hutan muncul saat senja dan tengah malam.
    if (K.isDusk(state) && !state.duskSpawned) {
      state.duskSpawned = true;
      for (let i = 0; i < cfg.boarSpawnAtDusk; i++) K.spawnBoar(state);
    }
    if (K.isNight(state) && !state.nightSpawned && state.clock >= cfg.nightStartHour) {
      state.nightSpawned = true;
      for (let i = 0; i < cfg.boarSpawnAtNight; i++) K.spawnBoar(state);
    }

    // Mata air pulih dari jeda.
    state.world.springs.forEach((s) => {
      s.cooldown = Math.max(0, s.cooldown - dt);
    });
    // Semak beri tumbuh kembali.
    state.world.bushes.forEach((b) => {
      if (b.berries <= 0) {
        b.regrowIn -= dt;
        if (b.regrowIn <= 0) b.berries = cfg.berriesPerBush;
      }
    });

    K.updateNeeds(state, dt);
    if (state.screen !== "play") return;
    K.updateBoars(state, dt);

    // Penghitung waktu pemain.
    p.attackT = Math.max(0, p.attackT - dt);
    p.swingT = Math.max(0, p.swingT - dt);
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.chopT = Math.max(0, p.chopT - dt);

    // Pesan dan partikel menua.
    state.toasts.forEach((tst) => (tst.t += dt));
    state.toasts = state.toasts.filter((tst) => tst.t < tst.life);
    state.floaters.forEach((f) => (f.t += dt));
    state.floaters = state.floaters.filter((f) => f.t < f.life);
    state.particles.forEach((pt) => {
      pt.t += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 160 * dt;
    });
    state.particles = state.particles.filter((pt) => pt.t < pt.life);

    // Kamera mengikuti pemain.
    cam.x = K.clamp(p.x - cfg.viewWidth / 2, 0, cfg.worldWidth - cfg.viewWidth);
    cam.y = K.clamp(p.y - cfg.viewHeight / 2, 0, cfg.worldHeight - cfg.viewHeight);
  }

  function draw() {
    ctx.save();
    ctx.clearRect(0, 0, cfg.viewWidth, cfg.viewHeight);

    if (state.screen === "title") {
      K.drawTitle(ctx, state);
      ctx.restore();
      return;
    }

    ctx.translate(-cam.x, -cam.y);
    K.drawWorld(ctx, state, cam);
    K.drawBoars(ctx, state);
    K.drawPlayer(ctx, state);
    K.drawParticles(ctx, state);
    K.drawFloaters(ctx, state);
    K.drawNightAndRain(ctx, state, cam);
    ctx.restore();

    if (state.screen === "play") {
      K.drawHud(ctx, state);
      if (state.paused) K.drawPaused(ctx, state);
    } else if (state.screen === "gameover") {
      K.drawHud(ctx, state);
      K.drawGameOver(ctx, state);
    }
  }

  // ---------- Adegan siap foto (untuk screenshot & tes) ----------
  // debugScene menyiapkan keadaan permainan yang lengkap tanpa bermain manual.
  function debugScene(name) {
    state = K.newGameState();
    const p = state.player;
    if (name === "day") {
      state.screen = "play";
      state.clock = 10.5;
      p.x = 1150;
      p.y = 1150;
      p.inventory.wood = 12;
      p.inventory.stone = 8;
      p.inventory.berry = 6;
      p.inventory.cookedMeal = 2;
      p.inventory.meat = 1;
      p.inventory.spear = 1;
      state.world.campfires.push({ x: 1210, y: 1100, lit: true });
      state.world.shelters.push({ x: 1080, y: 1240 });
      state.boars.push(K.makeBoar(1470, 1290));
      state.boars[0].state = "wander";
      state.toasts.push({ text: "Api unggun menyala! Hangat dan tempat memasak", t: 0, life: 30 });
    } else if (name === "night") {
      state.screen = "play";
      state.clock = 22.5;
      p.x = 1150;
      p.y = 1150;
      p.health = 76;
      p.inventory.wood = 6;
      p.inventory.stone = 4;
      p.inventory.berry = 3;
      p.inventory.cookedMeal = 1;
      p.inventory.spear = 1;
      state.world.campfires.push({ x: 1210, y: 1100, lit: true });
      state.world.shelters.push({ x: 1080, y: 1240 });
      const b1 = K.makeBoar(1330, 1080);
      b1.state = "charge";
      b1.dirX = -1;
      const b2 = K.makeBoar(980, 1300);
      b2.state = "stalk";
      state.boars.push(b1, b2);
      state.toasts.push({ text: "Babi hutan mendekat…", t: 0, life: 30 });
    } else if (name === "gather") {
      state.screen = "play";
      state.clock = 8.5;
      // Dekat rumpun pohon pertama.
      const tree = state.world.trees[0];
      p.x = tree.x + 52;
      p.y = tree.y + 30;
      p.facingX = -1;
      p.inventory.wood = 4;
      p.inventory.stone = 2;
      p.inventory.berry = 5;
      state.toasts.push({ text: "+3 Kayu", t: 0, life: 30 });
      state.floaters.push({ x: tree.x, y: tree.y - 40, text: "+3 Kayu", t: 0, life: 30, color: "#e8b06a" });
    } else if (name === "gameover") {
      state.screen = "gameover";
      state.day = 4;
      state.clock = 23.2;
      p.health = 0;
      p.hunger = 0;
      p.thirst = 12;
      p.inventory.wood = 3;
      p.inventory.stone = 1;
      state.stats.gathered = 41;
      state.stats.built = 3;
      state.stats.boarsDown = 2;
      state.stats.cooked = 5;
      state.world.campfires.push({ x: 1210, y: 1100, lit: true });
      state.boars.push(K.makeBoar(1400, 1050));
    }
    resetCamera();
    cam.x = K.clamp(p.x - cfg.viewWidth / 2, 0, cfg.worldWidth - cfg.viewWidth);
    cam.y = K.clamp(p.y - cfg.viewHeight / 2, 0, cfg.worldHeight - cfg.viewHeight);
    draw();
    return true;
  }

  // API kecil untuk tes otomatis dan pengambilan screenshot.
  window.KALA.debug = {
    scene: debugScene,
    getState: () => state,
    start: beginPlay,
    restart,
  };
  window.KALA.ready = true;

  requestAnimationFrame(step);
  return { get state() { return state; } };
})();

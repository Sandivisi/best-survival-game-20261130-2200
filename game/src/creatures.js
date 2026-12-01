// Pulau Kala — babi hutan, ancaman utama pulau. Siang hari ia menjaga jarak,
// saat senja dan malam ia mengincar pemain; cahaya api membuatnya mundur.
var K = (window.KALA = window.KALA || {});

K.makeBoar = function makeBoar(x, y) {
  return {
    x,
    y,
    hp: K.CONFIG.boarMaxHealth,
    state: "wander", // wander | stalk | charge | flee
    dirX: 1,
    dirY: 0,
    wanderT: 0,
    attackT: 0,
    flashT: 0,
    speedJitter: K.randRange(Math.random, 0.9, 1.1),
  };
};

// Lahirkan babi hutan di tepi pulau, jauh dari pemain.
K.spawnBoar = function spawnBoar(state) {
  const cfg = K.CONFIG;
  const rng = Math.random;
  const edge = Math.floor(rng() * 4);
  let x = 0;
  let y = 0;
  if (edge === 0) {
    x = K.randRange(rng, 200, cfg.worldWidth - 200);
    y = 200;
  } else if (edge === 1) {
    x = K.randRange(rng, 200, cfg.worldWidth - 200);
    y = cfg.worldHeight - 200;
  } else if (edge === 2) {
    x = 200;
    y = K.randRange(rng, 200, cfg.worldHeight - 200);
  } else {
    x = cfg.worldWidth - 200;
    y = K.randRange(rng, 200, cfg.worldHeight - 200);
  }
  if (K.distance(x, y, state.player.x, state.player.y) < 500) return;
  state.boars.push(K.makeBoar(x, y));
  // Satu peringatan saja bila beberapa babi muncul berbarengan.
  const last = state.toasts[state.toasts.length - 1];
  if (!last || last.text !== "Babi hutan mendekat…") {
    state.toasts.push({ text: "Babi hutan mendekat…", t: 0, life: 3 });
  }
  K.audio.boar();
};

// Perbarui semua babi hutan: mengembara, mengintai, menyerang, atau lari.
K.updateBoars = function updateBoars(state, dt) {
  const cfg = K.CONFIG;
  const p = state.player;
  const isNight = K.isNight(state);

  state.boars.forEach((b) => {
    b.attackT -= dt;
    b.flashT -= dt;
    const dPlayer = K.distance(b.x, b.y, p.x, p.y);

    // Api unggun yang menyala menakuti babi: ia lari menjauh.
    let nearFire = false;
    state.world.campfires.forEach((f) => {
      if (K.distance(b.x, b.y, f.x, f.y) < cfg.coldRadiusFire) nearFire = true;
    });
    if (nearFire && b.state !== "flee") {
      b.state = "flee";
    }

    if (b.state === "flee") {
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      b.x += (dx / len) * cfg.boarSpeed * 1.15 * dt;
      b.y += (dy / len) * cfg.boarSpeed * 1.15 * dt;
      b.dirX = dx / len;
      if (dPlayer > 420) b.state = "wander";
    } else if (isNight && dPlayer < 340) {
      // Malam: mengintai lalu menyeruduk.
      b.state = "charge";
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      b.x += (dx / len) * cfg.boarChargeSpeed * b.speedJitter * dt;
      b.y += (dy / len) * cfg.boarChargeSpeed * b.speedJitter * dt;
      b.dirX = dx / len;
    } else if (!isNight && dPlayer < 150) {
      // Siang: hanya menyerang bila pemain terlalu dekat.
      b.state = "charge";
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      b.x += (dx / len) * cfg.boarSpeed * b.speedJitter * dt;
      b.y += (dy / len) * cfg.boarSpeed * b.speedJitter * dt;
      b.dirX = dx / len;
    } else {
      // Mengembara pelan, sesekali ganti arah.
      b.state = "wander";
      b.wanderT -= dt;
      if (b.wanderT <= 0) {
        b.wanderT = K.randRange(Math.random, 1.5, 4);
        const a = Math.random() * Math.PI * 2;
        b.dirX = Math.cos(a);
        b.dirY = Math.sin(a);
      }
      b.x += b.dirX * 42 * dt;
      b.y += b.dirY * 42 * dt;
    }

    // Tetap di dalam pulau dan keluar dari kolam.
    b.x = K.clamp(b.x, 60, cfg.worldWidth - 60);
    b.y = K.clamp(b.y, 60, cfg.worldHeight - 60);
    if (K.inPond(state.world, b.x, b.y)) {
      b.x += 30 * dt * 20;
    }

    // Serudukan kena: pemain terluka dan terdorong.
    if (dPlayer < p.radius + 26 && b.attackT <= 0) {
      b.attackT = cfg.boarAttackCooldownSec;
      K.hurtPlayer(state, cfg.boarDamage, b.x, b.y);
    }
  });

  // Babi yang mati disingkirkan (dagingnya sudah masuk inventaris).
  state.boars = state.boars.filter((b) => b.hp > 0);
};

// Pukulan tombak pemain: babi dalam jangkauan dan di depan pemain terluka.
K.playerAttack = function playerAttack(state) {
  const p = state.player;
  const cfg = K.CONFIG;
  if (!p.inventory.spear) {
    state.toasts.push({ text: "Butuh tombak — buat dengan C (2 kayu, 1 batu)", t: 0, life: 3 });
    return;
  }
  if (p.attackT > 0) return;
  p.attackT = cfg.spearCooldownSec;
  p.swingT = 0.22;
  let hitAny = false;
  state.boars.forEach((b) => {
    const d = K.distance(p.x, p.y, b.x, b.y);
    if (d < cfg.spearRange + 26) {
      b.hp -= cfg.spearDamage;
      b.flashT = 0.25;
      hitAny = true;
      // Pukulan mendorong babi menjauh.
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      b.x += (dx / len) * 46;
      b.y += (dy / len) * 46;
      b.state = "flee";
      if (b.hp <= 0) {
        p.inventory.meat += 2;
        state.stats.boarsDown += 1;
        state.toasts.push({ text: "+2 Daging — masak di api unggun", t: 0, life: 3 });
        state.floaters.push({ x: b.x, y: b.y, text: "+2 Daging", t: 0, life: 1.4 });
        K.audio.pickup();
      }
    }
  });
  if (hitAny) K.audio.chop();
};

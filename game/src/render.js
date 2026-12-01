// Pulau Kala — semua gambar: pulau, pemain, babi hutan, api, dan HUD.
var K = (window.KALA = window.KALA || {});

// Warna langit dan kegelapan menurut jam: dipakai untuk overlay siang/malam.
K.daylight = function daylight(state) {
  const h = state.clock;
  if (h >= 6 && h < 9) return 0.25; // pagi buta
  if (h >= 9 && h < 17) return 0; // siang terang
  if (h >= 17 && h < 19) return 0.22; // senja
  if (h >= 19 && h < 20) return 0.45; // senja akhir
  if (h >= 20 || h < 5) return 0.62; // malam gelap
  return 0.3; // fajar
};

K.drawWorld = function drawWorld(ctx, state, cam) {
  const cfg = K.CONFIG;
  const w = state.world;
  const t = state.time;

  // Tanah: rumput hijau dengan petak pasir di tepi.
  ctx.fillStyle = "#5da24a";
  ctx.fillRect(cam.x - 40, cam.y - 40, cfg.viewWidth + 80, cfg.viewHeight + 80);
  // Garis pantai sederhana di keempat sisi.
  ctx.fillStyle = "#e3cd8e";
  ctx.fillRect(cam.x - 40, 0, cfg.viewWidth + 80, 150);
  ctx.fillRect(cam.x - 40, cfg.worldHeight - 150, cfg.viewWidth + 80, 150);
  ctx.fillRect(0, cam.y - 40, 150, cfg.viewHeight + 80);
  ctx.fillRect(cfg.worldWidth - 150, cam.y - 40, 150, cfg.viewHeight + 80);
  // Laut di luar pulau.
  ctx.fillStyle = "#3f7fb5";
  ctx.fillRect(cam.x - 40, cam.y - 40, cfg.viewWidth + 80, Math.max(0, 40 - cam.y));
  ctx.fillRect(cam.x - 40, cfg.worldHeight + 40 - 40, cfg.viewWidth + 80, 200);

  // Kolam air tawar.
  ctx.fillStyle = "#4aa3d8";
  ctx.beginPath();
  ctx.ellipse(w.pond.x, w.pond.y, w.pond.rx, w.pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6fc3ff";
  ctx.beginPath();
  ctx.ellipse(w.pond.x, w.pond.y, w.pond.rx - 26, w.pond.ry - 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2b6ea6";
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Kolam", w.pond.x, w.pond.y + 5);

  // Hiasan: rumput, bunga, kerang.
  w.decorations.forEach((d) => {
    if (d.x < cam.x - 30 || d.x > cam.x + cfg.viewWidth + 30) return;
    if (d.y < cam.y - 30 || d.y > cam.y + cfg.viewHeight + 30) return;
    if (d.kind === "tuft") {
      ctx.strokeStyle = "#4c8a3c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x - 4, d.y);
      ctx.lineTo(d.x - 6, d.y - 9);
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x, d.y - 11);
      ctx.moveTo(d.x + 4, d.y);
      ctx.lineTo(d.x + 6, d.y - 9);
      ctx.stroke();
    } else if (d.kind === "flower") {
      ctx.fillStyle = d.hue > 0.5 ? "#ff8fb0" : "#ffd94d";
      ctx.beginPath();
      ctx.arc(d.x, d.y - 4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#3e7a30";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x, d.y - 4);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#fff3e0";
      ctx.beginPath();
      ctx.arc(d.x, d.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Mata air.
  const spring = w.springs[0];
  ctx.fillStyle = "#57b6e6";
  ctx.beginPath();
  ctx.arc(spring.x, spring.y, spring.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#9fdcff";
  ctx.beginPath();
  ctx.arc(spring.x, spring.y, spring.r - 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1d4e6e";
  ctx.font = "bold 13px sans-serif";
  ctx.fillText("Mata Air", spring.x, spring.y - spring.r - 8);

  // Semak beri.
  w.bushes.forEach((b) => {
    ctx.fillStyle = "#2f7a33";
    ctx.beginPath();
    ctx.arc(b.x - 10, b.y, 13 * b.size, 0, Math.PI * 2);
    ctx.arc(b.x + 10, b.y, 13 * b.size, 0, Math.PI * 2);
    ctx.arc(b.x, b.y - 10, 14 * b.size, 0, Math.PI * 2);
    ctx.fill();
    if (b.berries > 0) {
      ctx.fillStyle = "#e63950";
      for (let i = 0; i < b.berries; i++) {
        const bx = b.x - 12 + i * 9;
        const by = b.y - 8 + (i % 2) * 8;
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // Batu.
  w.rocks.forEach((r) => {
    if (r.hitsLeft <= 0) return;
    ctx.fillStyle = r.shade;
    ctx.beginPath();
    ctx.moveTo(r.x - 20 * r.size, r.y + 10);
    ctx.lineTo(r.x - 12 * r.size, r.y - 16 * r.size);
    ctx.lineTo(r.x + 10 * r.size, r.y - 18 * r.size);
    ctx.lineTo(r.x + 20 * r.size, r.y + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.beginPath();
    ctx.moveTo(r.x - 12 * r.size, r.y - 16 * r.size);
    ctx.lineTo(r.x + 2 * r.size, r.y - 18 * r.size);
    ctx.lineTo(r.x - 2 * r.size, r.y - 2);
    ctx.closePath();
    ctx.fill();
    if (r.hitsLeft < K.CONFIG.mineHitsPerRock) {
      ctx.strokeStyle = "#5a5a62";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r.x - 8, r.y - 10);
      ctx.lineTo(r.x + 4, r.y + 4);
      ctx.stroke();
    }
  });

  // Pohon: kelapa berdaun lebar, pohon kayu berkanopi bulat.
  w.trees.forEach((tr) => {
    if (tr.hitsLeft <= 0) {
      ctx.fillStyle = "#7a5230";
      ctx.fillRect(tr.x - 8, tr.y - 6, 16, 10);
      return;
    }
    const sway = Math.sin(t * 1.2 + tr.sway) * 3;
    ctx.strokeStyle = "#7a5230";
    ctx.lineWidth = 7 * tr.size;
    ctx.beginPath();
    ctx.moveTo(tr.x, tr.y);
    ctx.lineTo(tr.x + sway, tr.y - 42 * tr.size);
    ctx.stroke();
    if (tr.kind === "palm") {
      ctx.strokeStyle = "#2e8b3a";
      ctx.lineWidth = 5;
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.55;
        ctx.beginPath();
        ctx.moveTo(tr.x + sway, tr.y - 42 * tr.size);
        ctx.quadraticCurveTo(
          tr.x + sway + Math.cos(a) * 26,
          tr.y - 42 * tr.size + Math.sin(a) * 22 - 8,
          tr.x + sway + Math.cos(a) * 40,
          tr.y - 42 * tr.size + Math.sin(a) * 34 + 6
        );
        ctx.stroke();
      }
      ctx.fillStyle = "#6b4a1f";
      ctx.beginPath();
      ctx.arc(tr.x + sway - 8, tr.y - 38 * tr.size, 5, 0, Math.PI * 2);
      ctx.arc(tr.x + sway + 8, tr.y - 38 * tr.size, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "#2e7d32";
      ctx.beginPath();
      ctx.arc(tr.x + sway - 14, tr.y - 48 * tr.size, 18 * tr.size, 0, Math.PI * 2);
      ctx.arc(tr.x + sway + 14, tr.y - 48 * tr.size, 18 * tr.size, 0, Math.PI * 2);
      ctx.arc(tr.x + sway, tr.y - 62 * tr.size, 20 * tr.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#43a047";
      ctx.beginPath();
      ctx.arc(tr.x + sway - 6, tr.y - 56 * tr.size, 12 * tr.size, 0, Math.PI * 2);
      ctx.fill();
    }
    if (tr.hitsLeft < K.CONFIG.chopHitsPerTree) {
      ctx.strokeStyle = "#5d3a1a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tr.x - 6, tr.y - 14);
      ctx.lineTo(tr.x + 4, tr.y - 4);
      ctx.stroke();
    }
  });

  // Tempat berlindung: tenda segitiga dari daun dan kayu.
  w.shelters.forEach((s) => {
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(s.x - 34, s.y + 12, 68, 6);
    ctx.fillStyle = "#3f7d3a";
    ctx.beginPath();
    ctx.moveTo(s.x - 36, s.y + 14);
    ctx.lineTo(s.x, s.y - 34);
    ctx.lineTo(s.x + 36, s.y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#2e5c2b";
    ctx.beginPath();
    ctx.moveTo(s.x - 20, s.y + 14);
    ctx.lineTo(s.x, s.y - 18);
    ctx.lineTo(s.x + 20, s.y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1c1c22";
    ctx.beginPath();
    ctx.moveTo(s.x - 12, s.y + 14);
    ctx.lineTo(s.x, s.y - 6);
    ctx.lineTo(s.x + 12, s.y + 14);
    ctx.closePath();
    ctx.fill();
  });

  // Api unggun: lingkaran batu, kayu bakar, dan lidah api beranimasi.
  w.campfires.forEach((f) => {
    ctx.fillStyle = "#8d8d94";
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(a) * 24, f.y + Math.sin(a) * 18, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "#6b4423";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(f.x - 14, f.y + 6);
    ctx.lineTo(f.x + 14, f.y - 6);
    ctx.moveTo(f.x + 14, f.y + 6);
    ctx.lineTo(f.x - 14, f.y - 6);
    ctx.stroke();
    if (f.lit) {
      const flick = Math.sin(t * 9 + f.x) * 4;
      ctx.fillStyle = "#ff7b24";
      ctx.beginPath();
      ctx.moveTo(f.x - 12, f.y);
      ctx.quadraticCurveTo(f.x - 8, f.y - 26 - flick, f.x, f.y - 34 - flick);
      ctx.quadraticCurveTo(f.x + 8, f.y - 26 - flick, f.x + 12, f.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffd94d";
      ctx.beginPath();
      ctx.moveTo(f.x - 6, f.y);
      ctx.quadraticCurveTo(f.x - 4, f.y - 16 - flick, f.x, f.y - 22 - flick);
      ctx.quadraticCurveTo(f.x + 4, f.y - 16 - flick, f.x + 6, f.y);
      ctx.closePath();
      ctx.fill();
      // Cahaya hangat api.
      const glow = ctx.createRadialGradient(f.x, f.y - 8, 8, f.x, f.y - 8, 150);
      glow.addColorStop(0, "rgba(255,170,60,0.28)");
      glow.addColorStop(1, "rgba(255,170,60,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(f.x, f.y - 8, 150, 0, Math.PI * 2);
      ctx.fill();
    }
  });
};

K.drawBoars = function drawBoars(ctx, state) {
  state.boars.forEach((b) => {
    const flash = b.flashT > 0;
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 16, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? "#e8e8e8" : "#5d4037";
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 30, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    const hx = b.x + b.dirX * 26;
    ctx.fillStyle = flash ? "#e8e8e8" : "#4e342e";
    ctx.beginPath();
    ctx.arc(hx, b.y - 2, 13, 0, Math.PI * 2);
    ctx.fill();
    // Moncong dan taring.
    ctx.fillStyle = "#8d6e63";
    ctx.beginPath();
    ctx.arc(hx + b.dirX * 10, b.y + 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff8e1";
    ctx.beginPath();
    ctx.moveTo(hx + b.dirX * 8, b.y + 4);
    ctx.lineTo(hx + b.dirX * 14, b.y - 2);
    ctx.lineTo(hx + b.dirX * 10, b.y + 8);
    ctx.closePath();
    ctx.fill();
    // Mata merah saat menyerang.
    ctx.fillStyle = b.state === "charge" ? "#ff3b30" : "#1c1c22";
    ctx.beginPath();
    ctx.arc(hx + b.dirX * 2, b.y - 7, 3, 0, Math.PI * 2);
    ctx.fill();
    // Bulu punggung.
    ctx.strokeStyle = "#3e2723";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - 18, b.y - 16);
    ctx.lineTo(b.x - 10, b.y - 24);
    ctx.moveTo(b.x, b.y - 18);
    ctx.lineTo(b.x + 6, b.y - 26);
    ctx.stroke();
    if (b.hp < K.CONFIG.boarMaxHealth) {
      ctx.fillStyle = "#222";
      ctx.fillRect(b.x - 22, b.y - 34, 44, 6);
      ctx.fillStyle = "#ff5a4e";
      ctx.fillRect(b.x - 22, b.y - 34, 44 * (b.hp / K.CONFIG.boarMaxHealth), 6);
    }
  });
};

K.drawPlayer = function drawPlayer(ctx, state) {
  const p = state.player;
  const t = state.time;
  const bob = p.moving ? Math.sin(t * 12) * 2 : 0;
  const hurt = p.hurtT > 0;

  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 16, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tombak di tangan saat menyerang (ayunan).
  if (p.swingT > 0) {
    const a = p.swingT / 0.22;
    const ang = Math.atan2(p.facingY, p.facingX) + (1 - a) * 1.6 - 0.8;
    ctx.strokeStyle = "#8a5a2b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(ang) * 52, p.y + Math.sin(ang) * 52);
    ctx.stroke();
    ctx.fillStyle = "#cfcfd6";
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(ang) * 52, p.y + Math.sin(ang) * 52);
    ctx.lineTo(p.x + Math.cos(ang + 2.6) * 12, p.y + Math.sin(ang + 2.6) * 12);
    ctx.lineTo(p.x + Math.cos(ang - 2.6) * 12, p.y + Math.sin(ang - 2.6) * 12);
    ctx.closePath();
    ctx.fill();
  } else if (p.inventory.spear) {
    ctx.strokeStyle = "#8a5a2b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + 12, p.y + 10);
    ctx.lineTo(p.x + 20, p.y - 22);
    ctx.stroke();
  }

  // Kapak kecil di tangan saat menebang.
  if (p.chopT > 0) {
    ctx.strokeStyle = "#6b4423";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x + 10, p.y);
    ctx.lineTo(p.x + 24, p.y - 18);
    ctx.stroke();
  }

  // Badan: kemeja oranye khas penyintas, celana biru.
  ctx.fillStyle = hurt ? "#ff8a80" : "#2e6fb0";
  ctx.fillRect(p.x - 10, p.y + 2 + bob, 20, 14);
  ctx.fillStyle = hurt ? "#ff8a80" : "#ff8f3d";
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4 + bob, 14, 0, Math.PI * 2);
  ctx.fill();
  // Kepala dan topi jerami.
  ctx.fillStyle = "#f2c89b";
  ctx.beginPath();
  ctx.arc(p.x, p.y - 20 + bob, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8c96a";
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - 26 + bob, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d4af37";
  ctx.beginPath();
  ctx.arc(p.x, p.y - 27 + bob, 8, Math.PI, 0);
  ctx.fill();
  // Mata menghadap arah jalan.
  ctx.fillStyle = "#1c1c22";
  ctx.beginPath();
  ctx.arc(p.x + p.facingX * 4 - 3, p.y - 21 + bob, 1.8, 0, Math.PI * 2);
  ctx.arc(p.x + p.facingX * 4 + 3, p.y - 21 + bob, 1.8, 0, Math.PI * 2);
  ctx.fill();
};

K.drawFloaters = function drawFloaters(ctx, state) {
  ctx.textAlign = "center";
  ctx.font = "bold 16px sans-serif";
  state.floaters.forEach((f) => {
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
    ctx.fillStyle = f.color || "#ffffff";
    ctx.fillText(f.text, f.x, f.y - f.t * 34);
  });
  ctx.globalAlpha = 1;
};

K.drawParticles = function drawParticles(ctx, state) {
  state.particles.forEach((pt) => {
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
};

// Lapisan gelap malam + hujan.
K.drawNightAndRain = function drawNightAndRain(ctx, state, cam) {
  const cfg = K.CONFIG;
  const dark = K.daylight(state);
  if (dark > 0.02) {
    ctx.fillStyle = "rgba(8, 12, 48, " + dark.toFixed(2) + ")";
    ctx.fillRect(cam.x, cam.y, cfg.viewWidth, cfg.viewHeight);
    // Lingkaran cahaya di sekitar pemain dan api unggun.
    const lights = [{ x: state.player.x, y: state.player.y, r: 170 }];
    state.world.campfires.forEach((f) => lights.push({ x: f.x, y: f.y, r: 200 }));
    lights.forEach((l) => {
      const g = ctx.createRadialGradient(l.x, l.y, 10, l.x, l.y, l.r);
      g.addColorStop(0, "rgba(255, 190, 90, 0.20)");
      g.addColorStop(1, "rgba(255, 190, 90, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  if (state.rain > 0) {
    ctx.strokeStyle = "rgba(174, 214, 241, 0.55)";
    ctx.lineWidth = 2;
    const drops = 90;
    for (let i = 0; i < drops; i++) {
      const seed = i * 97.13;
      const rx = cam.x + ((seed * 1.7 + state.time * 700) % cfg.viewWidth);
      const ry = cam.y + ((seed * 2.3 + state.time * 900) % cfg.viewHeight);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 16);
      ctx.stroke();
    }
  }
};

// Satu bilah statistik di HUD.
K.drawBar = function drawBar(ctx, x, y, w, label, value, color, icon) {
  ctx.fillStyle = "rgba(10, 16, 24, 0.62)";
  ctx.fillRect(x, y, w + 96, 26);
  ctx.fillStyle = "#f5f0e1";
  ctx.font = "bold 13px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(icon + " " + label, x + 8, y + 18);
  ctx.fillStyle = "#2a2f38";
  ctx.fillRect(x + 92, y + 6, w, 14);
  ctx.fillStyle = color;
  ctx.fillRect(x + 92, y + 6, Math.max(0, w * (value / 100)), 14);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 11px sans-serif";
  ctx.fillText(Math.round(value) + "", x + 92 + w + 6, y + 18);
};

K.drawHud = function drawHud(ctx, state) {
  const cfg = K.CONFIG;
  const p = state.player;
  const inv = p.inventory;

  // Panel atas kiri: empat bilah.
  K.drawBar(ctx, 12, 12, 110, "Sehat", p.health, "#e63950", "♥");
  K.drawBar(ctx, 12, 44, 110, "Lapar", p.hunger, "#ffb347", "🍖");
  K.drawBar(ctx, 12, 76, 110, "Haus", p.thirst, "#4aa3d8", "💧");
  K.drawBar(ctx, 12, 108, 110, "Energi", p.energy, "#7ee787", "⚡");

  // Panel atas tengah: hari, jam, cuaca.
  const night = K.isNight(state);
  ctx.fillStyle = "rgba(10, 16, 24, 0.62)";
  ctx.fillRect(cfg.viewWidth / 2 - 130, 12, 260, 34);
  ctx.fillStyle = "#f5f0e1";
  ctx.font = "bold 17px sans-serif";
  ctx.textAlign = "center";
  const weather = state.rain > 0 ? " · 🌧 Hujan" : night ? " · 🌙 Malam" : " · ☀ Siang";
  ctx.fillText("Hari " + state.day + "  " + K.clockText(state) + weather, cfg.viewWidth / 2, 35);

  // Panel kanan atas: skor bertahan + babi dikalahkan.
  ctx.fillStyle = "rgba(10, 16, 24, 0.62)";
  ctx.fillRect(cfg.viewWidth - 218, 12, 206, 34);
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("🏝 " + state.day + " hari · 🐗 " + state.stats.boarsDown, cfg.viewWidth - 115, 35);

  // Inventaris bawah: kotak-kotak dengan jumlah.
  const items = [
    { key: "wood", icon: "🪵", label: "Kayu", n: inv.wood },
    { key: "stone", icon: "🪨", label: "Batu", n: inv.stone },
    { key: "berry", icon: "🫐", label: "Beri [1]", n: inv.berry },
    { key: "cookedMeal", icon: "🍲", label: "Matang [2]", n: inv.cookedMeal },
    { key: "cookedMeat", icon: "🍖", label: "Panggang [3]", n: inv.cookedMeat },
    { key: "meat", icon: "🥩", label: "Daging", n: inv.meat },
    { key: "spear", icon: "🔱", label: "Tombak", n: inv.spear },
  ];
  const boxW = 92;
  const totalW = items.length * boxW + (items.length - 1) * 8;
  let bx = (cfg.viewWidth - totalW) / 2;
  const by = cfg.viewHeight - 96;
  items.forEach((it) => {
    ctx.fillStyle = "rgba(10, 16, 24, 0.66)";
    ctx.fillRect(bx, by, boxW, 46);
    ctx.fillStyle = it.n > 0 ? "#f5f0e1" : "#7a7a82";
    ctx.font = "20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(it.icon, bx + boxW / 2, by + 24);
    ctx.font = "bold 12px sans-serif";
    ctx.fillText(it.label + " ×" + it.n, bx + boxW / 2, by + 41);
    bx += boxW + 8;
  });

  // Petunjuk konteks + kontrol.
  const hint = K.contextHint(state);
  ctx.fillStyle = "rgba(10, 16, 24, 0.55)";
  ctx.fillRect(12, cfg.viewHeight - 34, 560, 24);
  ctx.fillStyle = "#f5f0e1";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(
    "WASD gerak · E pakai · F api · G berlindung · C tombak · Spasi serang · P jeda" + (hint ? "   —   " + hint : ""),
    20,
    cfg.viewHeight - 17
  );

  // Pesan singkat (toast) di tengah bawah.
  ctx.textAlign = "center";
  ctx.font = "bold 15px sans-serif";
  state.toasts.slice(-2).forEach((tst, i) => {
    const alpha = Math.min(1, (tst.life - tst.t) * 2);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = "rgba(10, 16, 24, 0.7)";
    const tw = ctx.measureText(tst.text).width + 24;
    ctx.fillRect(cfg.viewWidth / 2 - tw / 2, cfg.viewHeight - 156 - i * 30, tw, 24);
    ctx.fillStyle = "#ffe9a8";
    ctx.fillText(tst.text, cfg.viewWidth / 2, cfg.viewHeight - 139 - i * 30);
  });
  ctx.globalAlpha = 1;
};

K.drawTitle = function drawTitle(ctx, state) {
  const cfg = K.CONFIG;
  const grad = ctx.createLinearGradient(0, 0, 0, cfg.viewHeight);
  grad.addColorStop(0, "#1d4e6e");
  grad.addColorStop(0.55, "#3f7fb5");
  grad.addColorStop(1, "#e8c96a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cfg.viewWidth, cfg.viewHeight);
  // Matahari dan pulau siluet.
  ctx.fillStyle = "#ffd94d";
  ctx.beginPath();
  ctx.arc(1020, 130, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2e6b34";
  ctx.beginPath();
  ctx.ellipse(640, 560, 420, 90, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#e3cd8e";
  ctx.beginPath();
  ctx.ellipse(640, 580, 460, 60, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = "#2e7d32";
  ctx.beginPath();
  ctx.arc(520, 520, 46, 0, Math.PI * 2);
  ctx.arc(640, 500, 56, 0, Math.PI * 2);
  ctx.arc(770, 522, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff7b24";
  ctx.beginPath();
  ctx.moveTo(640 - 12, 560);
  ctx.quadraticCurveTo(640, 520, 640 + 12, 560);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 64px sans-serif";
  ctx.fillText("PULAU KALA", cfg.viewWidth / 2, 190);
  ctx.font = "bold 22px sans-serif";
  ctx.fillStyle = "#ffe9a8";
  ctx.fillText("Terdampar di pulau terpencil. Bertahanlah selama mungkin.", cfg.viewWidth / 2, 232);
  ctx.font = "16px sans-serif";
  ctx.fillStyle = "#f5f0e1";
  const lines = [
    "Kumpulkan kayu, batu, dan beri — bangun api unggun dan tempat berlindung.",
    "Jaga lapar, haus, dan energi. Malam hari dingin dan babi hutan mengincar.",
    "Masak makanan di api, tidur di tempat berlindung, dan kalahkan babi hutan.",
  ];
  lines.forEach((l, i) => ctx.fillText(l, cfg.viewWidth / 2, 292 + i * 26));
  ctx.fillStyle = "rgba(10, 16, 24, 0.6)";
  ctx.fillRect(cfg.viewWidth / 2 - 330, 396, 660, 96);
  ctx.fillStyle = "#f5f0e1";
  ctx.font = "15px sans-serif";
  ctx.fillText("WASD / panah — bergerak      E — pakai / tebang / petik / masak", cfg.viewWidth / 2, 424);
  ctx.fillText("F — api unggun      G — tempat berlindung      C — tombak", cfg.viewWidth / 2, 452);
  ctx.fillText("1 / 2 / 3 — makan      Spasi — serang      P — jeda      M — bisu", cfg.viewWidth / 2, 480);
  ctx.font = "bold 24px sans-serif";
  ctx.fillStyle = "#ffd94d";
  const pulse = 0.7 + Math.sin(state.time * 3) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillText("Tekan ENTER atau klik untuk mulai", cfg.viewWidth / 2, 560);
  ctx.globalAlpha = 1;
};

K.drawGameOver = function drawGameOver(ctx, state) {
  const cfg = K.CONFIG;
  ctx.fillStyle = "rgba(8, 10, 18, 0.72)";
  ctx.fillRect(0, 0, cfg.viewWidth, cfg.viewHeight);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ff6b5e";
  ctx.font = "bold 56px sans-serif";
  ctx.fillText("KAMU TIDAK BERTAHAN", cfg.viewWidth / 2, 230);
  ctx.fillStyle = "#f5f0e1";
  ctx.font = "22px sans-serif";
  ctx.fillText("Pulau Kala menelan satu penyintas lagi.", cfg.viewWidth / 2, 276);
  ctx.font = "bold 30px sans-serif";
  ctx.fillStyle = "#ffd94d";
  ctx.fillText("Bertahan " + state.day + " hari", cfg.viewWidth / 2, 340);
  ctx.font = "18px sans-serif";
  ctx.fillStyle = "#f5f0e1";
  ctx.fillText(
    "Terkumpul " + state.stats.gathered + " bahan · " + state.stats.built + " bangunan · " +
      state.stats.boarsDown + " babi dikalahkan · " + state.stats.cooked + " masakan",
    cfg.viewWidth / 2,
    386
  );
  ctx.font = "bold 22px sans-serif";
  ctx.fillStyle = "#7ee787";
  const pulse = 0.7 + Math.sin(state.time * 3) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillText("Tekan R atau klik untuk mencoba lagi", cfg.viewWidth / 2, 452);
  ctx.globalAlpha = 1;
};

K.drawPaused = function drawPaused(ctx, state) {
  const cfg = K.CONFIG;
  ctx.fillStyle = "rgba(8, 10, 18, 0.55)";
  ctx.fillRect(0, 0, cfg.viewWidth, cfg.viewHeight);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText("JEDA", cfg.viewWidth / 2, cfg.viewHeight / 2 - 10);
  ctx.font = "18px sans-serif";
  ctx.fillText("Tekan P untuk melanjutkan", cfg.viewWidth / 2, cfg.viewHeight / 2 + 30);
};

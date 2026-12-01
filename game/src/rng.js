// Pulau Kala — angka acak kecil yang bisa diulang (seeded), supaya tata pulau
// dan hasil tes selalu sama dari satu pemuatan ke pemuatan berikutnya.
var K = (window.KALA = window.KALA || {});

// mulberry32: generator cepat dengan seed 32-bit.
K.makeRng = function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Ambil bilangan bulat dari rng di antara min dan max (inklusif).
K.randInt = function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
};

// Ambil bilangan desimal dari rng di antara min dan max.
K.randRange = function randRange(rng, min, max) {
  return min + rng() * (max - min);
};

// Pilih satu anggota array secara acak.
K.pickOne = function pickOne(rng, list) {
  return list[Math.floor(rng() * list.length)];
};

// Jarak antara dua titik.
K.distance = function distance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
};

// Batasi nilai ke dalam rentang.
K.clamp = function clamp(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
};

// Interpolasi linear.
K.lerp = function lerp(a, b, t) {
  return a + (b - a) * t;
};

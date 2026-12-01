// Pulau Kala — tuning dan resep. Semua angka keseimbangan game tinggal di sini.
var K = (window.KALA = window.KALA || {});

K.CONFIG = {
  worldWidth: 2600,
  worldHeight: 1800,
  viewWidth: 1280,
  viewHeight: 720,

  // Satu hari penuh (siang + malam) dalam detik waktu nyata.
  dayLengthSec: 110,
  // Jam dunia saat hari pertama dimulai.
  startHour: 7,
  // Malam dianggap mulai dan berakhir pada jam berikut.
  nightStartHour: 20,
  nightEndHour: 5,

  playerSpeed: 205,
  playerRadius: 16,
  interactRange: 78,
  chopHitsPerTree: 3,
  mineHitsPerRock: 3,
  woodPerTree: 3,
  stonePerRock: 3,
  berriesPerBush: 3,

  // Lapar / haus / energi berkurang per detik.
  hungerDrain: 0.55,
  thirstDrain: 0.7,
  energyDrainMove: 0.35,
  energyDrainWork: 2.2,
  nightHungerDrain: 0.85,
  rainThirstGain: 1.6,

  // Kesehatan: pulih pelan saat kenyang dan terhidrasi, susut saat kosong.
  healthRegen: 1.1,
  healthStarve: 2.4,
  healthThirst: 2.0,
  healthColdPerSec: 3.0,
  coldRadiusFire: 190,

  boarDamage: 14,
  boarSpeed: 150,
  boarChargeSpeed: 235,
  boarAttackCooldownSec: 1.1,
  boarMaxHealth: 3,
  boarSpawnAtDusk: 2,
  boarSpawnAtNight: 2,

  spearDamage: 1,
  spearRange: 64,
  spearCooldownSec: 0.45,

  // Peluang hujan mulai dalam satu detik (diperiksa tiap detik).
  rainStartChance: 0.012,
  rainMinSec: 18,
  rainMaxSec: 34,
};

// Resep bangun dan kerajinan. cost memakai kunci inventaris yang sama.
K.RECIPES = {
  campfire: {
    name: "Api Unggun",
    cost: { wood: 5, stone: 3 },
    hint: "Api unggun: hangat di malam hari, tempat memasak",
  },
  shelter: {
    name: "Tempat Berlindung",
    cost: { wood: 10, stone: 4 },
    hint: "Tempat berlindung: tidur sampai pagi, pulihkan energi",
  },
  spear: {
    name: "Tombak",
    cost: { wood: 2, stone: 1 },
    hint: "Tombak: pukul babi hutan dengan Spasi",
  },
};

// Makanan: berapa lapar / sehat yang dipulihkan sekali makan.
K.FOOD = {
  berry: { hunger: 16, health: 0, label: "Beri Hutan" },
  cookedMeal: { hunger: 46, health: 10, label: "Makanan Matang" },
  cookedMeat: { hunger: 52, health: 12, label: "Daging Panggang" },
};

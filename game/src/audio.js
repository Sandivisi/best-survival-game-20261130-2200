// Pulau Kala — bunyi-bunyian kecil yang disintesis dengan WebAudio.
// Tanpa file suara: semua nada dibuat dari osilator saat dimainkan.
var K = (window.KALA = window.KALA || {});

K.audio = {
  ctx: null,
  muted: false,

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch (e) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    return this.ctx;
  },

  // Satu nada pendek: frekuensi, durasi detik, jenis gelombang, volume.
  blip(freq, dur, type, vol) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  },

  pickup() {
    this.blip(660, 0.09, "sine", 0.07);
    setTimeout(() => this.blip(880, 0.1, "sine", 0.06), 60);
  },

  chop() {
    this.blip(180, 0.07, "square", 0.05);
  },

  hurt() {
    this.blip(140, 0.18, "sawtooth", 0.09);
  },

  boar() {
    this.blip(95, 0.25, "sawtooth", 0.1);
    setTimeout(() => this.blip(75, 0.22, "sawtooth", 0.08), 140);
  },

  craft() {
    this.blip(520, 0.08, "triangle", 0.07);
    setTimeout(() => this.blip(780, 0.12, "triangle", 0.06), 80);
  },

  eat() {
    this.blip(420, 0.08, "sine", 0.06);
    setTimeout(() => this.blip(540, 0.08, "sine", 0.05), 90);
  },

  fire() {
    this.blip(300, 0.12, "triangle", 0.05);
    setTimeout(() => this.blip(220, 0.16, "triangle", 0.04), 110);
  },

  gameover() {
    this.blip(220, 0.3, "sawtooth", 0.08);
    setTimeout(() => this.blip(165, 0.4, "sawtooth", 0.08), 260);
  },

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  },
};

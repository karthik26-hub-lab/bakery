// Soundscapes, synthesised in the browser so there is nothing to download. Silent until asked for.
let ctx, master, sea, seaTone, crickets, birds, water, city, scape = null, birdTimer;

const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
function noise(brown) {
  const len = ctx.sampleRate * 8, buf = ctx.createBuffer(2, len, ctx.sampleRate), fade = ctx.sampleRate / 4;
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let v = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; v = (v + 0.03 * w) / 1.03; d[i] = brown ? v * 5 : w * 0.4; }
    for (let i = 0; i < fade; i++) d[i] = d[i] * (i / fade) + d[len - fade + i] * (1 - i / fade); // seamless loop
  }
  const n = ctx.createBufferSource();
  n.buffer = buf; n.loop = true; n.loopEnd = 7.75; n.start();
  return n;
}
function filter(type, hz, q = 0.7) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; return f; }
function wobble(param, hz, depth) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz; g.gain.value = depth; o.connect(g).connect(param); o.start(); }

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = gain(0, ctx.destination);
  sea = gain(0, master); birds = gain(0, master); water = gain(0, master); city = gain(0, master);
  const brown = noise(true), white = noise(false);

  // Surf: swells drift in and out of step, like sets of waves
  seaTone = filter('lowpass', 900);
  const swell = gain(0.32, sea);
  brown.connect(seaTone).connect(swell);
  wobble(swell.gain, 0.11, 0.16); wobble(swell.gain, 0.067, 0.1);
  crickets = gain(0, sea);
  for (const [hz, rate] of [[4300, 17], [4720, 13]]) {
    const o = ctx.createOscillator(), a = gain(0.006, crickets);
    o.frequency.value = hz; o.connect(a); o.start(); wobble(a.gain, rate, 0.006);
  }
  // Courtyard: a small fountain
  const f = filter('bandpass', 2600, 0.6), fg = gain(0.09, water);
  white.connect(f).connect(fg); wobble(f.frequency, 3.1, 500); wobble(fg.gain, 5.3, 0.025);
  // Tower: traffic far below and wind at the balcony
  const rumble = filter('lowpass', 170), rg = gain(0.75, city);
  brown.connect(rumble).connect(rg); wobble(rg.gain, 0.05, 0.25);
  const wind = filter('bandpass', 420, 2.2), wg = gain(0.05, city);
  white.connect(wind).connect(wg); wobble(wind.frequency, 0.09, 160); wobble(wg.gain, 0.13, 0.035);
}

function chirp() {
  const voice = Math.random(), t = ctx.currentTime + 0.05, pan = ctx.createStereoPanner();
  pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(birds);
  const notes = voice < 0.4 ? [[1300, 1750, 0.32], [1750, 1400, 0.4]] // a koel's rising call
    : Array.from({ length: 3 + Math.floor(Math.random() * 4) }, () => [3000 + Math.random() * 1200, 2500 + Math.random() * 1900, 0.07]);
  let at = t;
  for (const [from, to, len] of notes) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(voice < 0.4 ? 0.07 : 0.035, at + len * 0.3); g.gain.linearRampToValueAtTime(0, at + len);
    o.connect(g).connect(pan); o.start(at); o.stop(at + len);
    at += len + 0.05;
  }
}

// name: 'sea' | 'court' | 'tower' | null for silence
export function play(name) {
  if (name && !ctx) build();
  if (!ctx) return;
  scape = name;
  if (name) ctx.resume();
  const set = (g, on) => g.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.5);
  set(master, name); set(sea, name === 'sea'); set(birds, name === 'court'); set(water, name === 'court'); set(city, name === 'tower');
  clearInterval(birdTimer);
  if (name === 'court') { chirp(); birdTimer = setInterval(() => { if (Math.random() < 0.6) chirp(); }, 1300); }
}
document.addEventListener('visibilitychange', () => { if (ctx && scape) document.hidden ? ctx.suspend() : ctx.resume(); });

// inside: 0 on the terrace, 1 behind the glass. dark: 0 day, 1 night.
export function tuneSea(inside, dark) {
  if (scape !== 'sea') return;
  seaTone.frequency.setTargetAtTime(1000 - 720 * inside, ctx.currentTime, 0.3);
  crickets.gain.setTargetAtTime(dark * (1 - inside * 0.6), ctx.currentTime, 0.5);
}

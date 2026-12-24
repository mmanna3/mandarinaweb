import { audio } from "./guitarra";

/** Una cuerda de sitar: pulsada (Karplus-Strong), con el zumbido del puente (jawari) y, si se pide, estirada hacia otra nota. */
export function cuerdaSitar(fs: number, hz: number, dura: number, { estira = 0, brillo = 1 } = {}) {
  const n = Math.floor(fs * dura), d = new Float32Array(n), max = Math.ceil(fs / hz) + 4, L = max * 2, cola = new Float32Array(L);
  let s = hz * 7.13, p = 0;
  const azar = () => { s = (s * 16807 + 11) % 2147483647; return (s / 2147483647) * 2 - 1; };
  for (let i = 0; i < max; i++) cola[i] = p = p * 0.25 + azar() * 0.75;
  let ant = 0, dc = 0;
  for (let i = max; i < n + max; i++) {
    const t = (i - max) / fs, semis = estira * Math.min(1, Math.max(0, (t - 0.09) / 0.16)), f = hz * 2 ** (semis / 12);
    // El puente curvo acorta un poquito la cuerda según cuánto vibra: de ahí sale el zumbido.
    const per = fs / f - 0.33 - Math.min(1.6, Math.abs(ant) * 2.2) * brillo, k = i - per, a = Math.floor(k), fr = k - a;
    const x = cola[((a % L) + L) % L] * (1 - fr) + cola[(((a + 1) % L) + L) % L] * fr, y = (x * 0.76 + ant * 0.24) * 0.9985;
    ant = x;
    cola[i % L] = y;
    dc += (y - dc) * 0.002;
    const z = y - dc;
    d[i - max] = Math.tanh(z * 2.6 + 1.1 * brillo * z * Math.abs(z)) * Math.min(1, t * 900) * Math.min(1, (n + max - i) / (fs * 0.12));
  }
  let pico = 0;
  for (const x of d) pico = Math.max(pico, Math.abs(x));
  for (let i = 0; i < n; i++) d[i] /= pico || 1;
  return d;
}

/** Melodía propia, en La mixolidio: [tiempo en corcheas, semitonos desde el La, estirón, volumen]. Cada vuelta dura 24 corcheas. */
const FRASES: [number, number, number, number][][] = [
  [[0, 7, 0, 1], [2, 4, 0, 0.7], [3, 5, 2, 0.9], [6, 4, 0, 0.8], [7, 2, 0, 0.6], [8, 0, 0, 0.9], [11, -2, 0, 0.6], [12, 0, 0, 1], [15, 2, 0, 0.7], [16, 4, 1, 0.9], [18, 2, 0, 0.7], [20, 0, 0, 0.9]],
  [[0, 12, 0, 1], [2, 10, 0, 0.7], [3, 9, 0, 0.7], [4, 7, 2, 0.9], [7, 5, 0, 0.6], [8, 4, 0, 0.9], [10, 5, 0, 0.6], [11, 7, 0, 0.7], [12, 10, -1, 1], [15, 7, 0, 0.7], [16, 5, 0, 0.7], [17, 4, 0, 0.7], [18, 2, 2, 0.9], [21, 0, 0, 0.8]],
];
const CORCHEA = 0.235, VUELTA = CORCHEA * 24;
const notas = new Map<string, AudioBuffer>();
const nota = (c: BaseAudioContext, hz: number, dura: number, o: { estira?: number; brillo?: number } = {}) => {
  const k = `${hz.toFixed(2)}|${dura}|${o.estira ?? 0}|${o.brillo ?? 1}|${c.sampleRate}`;
  let b = notas.get(k);
  if (!b) { const d = cuerdaSitar(c.sampleRate, hz, dura, o); b = c.createBuffer(1, d.length, c.sampleRate); b.getChannelData(0).set(d); notas.set(k, b); }
  return b;
};

/** Deja programada una vuelta: bordón, cuerdas simpáticas, melodía y una tabla suavecita. */
export function vuelta(c: BaseAudioContext, sale: AudioNode, t0: number, i: number) {
  const LA = 220, suena = (b: AudioBuffer, t: number, v: number, pan = 0) => { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(sale); s.start(t); };
  // Bordón, como una tambura: quinta, octava, octava, grave.
  for (let k = 0; k < 6; k++) [[LA * 0.75, 0], [LA, 1], [LA, 2], [LA / 2, 3]].forEach(([hz, q]) => suena(nota(c, hz, 3.2, { brillo: 1.3 }), t0 + (k * 4 + q) * CORCHEA, 0.1, -0.35));
  if (i > 0) for (const [t, semi, estira, v] of FRASES[(i - 1) % FRASES.length]) {
    const cuando = t0 + t * CORCHEA;
    suena(nota(c, LA * 2 ** (semi / 12), 2.6, { estira }), cuando, 0.34 * v, 0.15);
    suena(nota(c, LA * 2 * 2 ** (semi / 12), 1.8, { brillo: 1.4 }), cuando + 0.02, 0.035 * v, 0.5); // las simpáticas
  }
  if (i > 0) for (let k = 0; k < 24; k++) {
    const fuerte = k % 8 === 0, medio = k % 8 === 3 || k % 8 === 6;
    if (!fuerte && !medio && k % 2) continue;
    const o = c.createOscillator(), g = c.createGain(), t = t0 + k * CORCHEA;
    o.frequency.setValueAtTime(fuerte ? 78 : medio ? 128 : 330, t); o.frequency.exponentialRampToValueAtTime(fuerte ? 108 : medio ? 96 : 300, t + 0.12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(fuerte ? 0.3 : medio ? 0.18 : 0.05, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + (fuerte ? 0.5 : medio ? 0.3 : 0.09));
    o.connect(g).connect(sale); o.start(t); o.stop(t + 0.55);
  }
}

let actual: { c: AudioContext; g: GainNode; reloj: number } | null = null;
/** Empieza a sonar y sigue hasta que se lo apaga. */
export function empezarSitar() {
  const c = audio();
  if (!c || actual) return;
  const g = c.createGain(), t0 = c.currentTime + 0.12;
  g.gain.setValueAtTime(0, c.currentTime);
  g.gain.linearRampToValueAtTime(1.2, c.currentTime + 2);
  g.connect(c.destination);
  let i = 0;
  const seguir = () => { while (t0 + i * VUELTA < c.currentTime + 1.5) { vuelta(c, g, t0 + i * VUELTA, i); i++; } };
  seguir();
  actual = { c, g, reloj: window.setInterval(seguir, 400) };
}
export function apagarSitar(cola = 1.5) {
  if (!actual) return;
  const { c, g, reloj } = actual;
  actual = null;
  clearInterval(reloj);
  g.gain.cancelScheduledValues(c.currentTime);
  g.gain.setTargetAtTime(0, c.currentTime, cola / 3);
  setTimeout(() => g.disconnect(), cola * 2500);
}
export const sonandoSitar = () => !!actual;

import { audio } from "./guitarra";

let ruidoBlanco: AudioBuffer | null = null;
const ruido = (c: AudioContext) => {
  if (ruidoBlanco) return ruidoBlanco;
  const b = (ruidoBlanco = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
};
const soplo = (c: AudioContext, tipo: BiquadFilterType, hz: number, q = 0.7) => {
  const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain();
  s.buffer = ruido(c); s.loop = true;
  f.type = tipo; f.frequency.value = hz; f.Q.value = q;
  s.connect(f).connect(v).connect(c.destination);
  return { s, f, v };
};

/** Piano eléctrico: una portadora con un modulador que se apaga rápido, como los teclados de los 80. */
export function tecla(midi: number) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime, hz = 440 * 2 ** ((midi - 69) / 12), v = c.createGain(), dura = 2.4 - (midi - 48) * 0.022;
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(0.17, t + 0.006);
  v.gain.exponentialRampToValueAtTime(0.0006, t + dura);
  v.connect(c.destination);
  const brillo = Math.min(14, Math.floor(9000 / hz)); // en los agudos, sin pasarse de lo audible
  for (const [razon, indice, cae] of [[1, 1.3, 0.9], [brillo, 0.18, 0.12]]) {
    const o = c.createOscillator(), m = c.createOscillator(), g = c.createGain();
    o.frequency.value = hz;
    o.detune.value = razon === 1 ? -3 : 3;
    m.frequency.value = hz * razon;
    g.gain.setValueAtTime(hz * razon * indice, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + cae);
    m.connect(g).connect(o.frequency);
    o.connect(v);
    for (const x of [o, m]) { x.start(t); x.stop(t + dura); }
  }
}

/** Un chasquido de brasa. */
export function chispazo(fuerza: number) {
  const c = audio();
  if (!c) return;
  const { s, v } = soplo(c, "bandpass", 1200 + Math.random() * 3800, 2), t = c.currentTime;
  v.gain.setValueAtTime(0.05 + 0.22 * fuerza * Math.random(), t);
  v.gain.exponentialRampToValueAtTime(0.0005, t + 0.02 + Math.random() * 0.05);
  s.start(t, Math.random() * 1.5);
  s.stop(t + 0.1);
}

/** El rugido del fuego y el ronroneo: suenan de corrido, con un volumen que se va moviendo. */
function continuo(armar: (c: AudioContext) => AudioParam) {
  let vol: AudioParam | null = null;
  return (x: number) => {
    const c = audio();
    if (!c || (!vol && x <= 0)) return;
    vol ??= armar(c);
    vol.setTargetAtTime(x, c.currentTime, 0.2);
  };
}
export const rugido = continuo((c) => { const { s, v } = soplo(c, "lowpass", 260); v.gain.value = 0; s.start(); return v.gain; });
export const ronroneo = continuo((c) => {
  const { s, v } = soplo(c, "lowpass", 190, 1.2), t = c.createGain(), o = c.createOscillator(), g = c.createGain();
  o.frequency.value = 25; g.gain.value = 0.5; t.gain.value = 0.5;
  v.disconnect(); v.connect(t).connect(c.destination);
  o.connect(g).connect(t.gain);
  v.gain.value = 0; o.start(); s.start();
  return v.gain;
});

/** El fuego apagándose con el mate. */
export function chistido() {
  const c = audio();
  if (!c) return;
  const { s, f, v } = soplo(c, "highpass", 2600), t = c.currentTime;
  f.frequency.linearRampToValueAtTime(900, t + 1.6);
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(0.16, t + 0.05);
  v.gain.exponentialRampToValueAtTime(0.0005, t + 1.8);
  s.start(t);
  s.stop(t + 1.9);
}

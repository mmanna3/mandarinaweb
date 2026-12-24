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

/** Un golpe de ruido filtrado: con esto se arman los sonidos de papel, metal y aire. */
function roce(tipo: BiquadFilterType, desde: number, hasta: number, dura: number, vol: number, q = 0.8, grano = 0) {
  const c = audio();
  if (!c) return;
  const { s, f, v } = soplo(c, tipo, desde, q), t = c.currentTime;
  f.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  v.gain.setValueAtTime(0, t);
  v.gain.linearRampToValueAtTime(vol, t + dura * 0.25);
  if (grano) for (let x = dura * 0.25; x < dura * 0.8; x += grano) v.gain.linearRampToValueAtTime(vol * (0.15 + 0.85 * Math.random()), t + x);
  v.gain.linearRampToValueAtTime(0, t + dura);
  s.start(t, Math.random());
  s.stop(t + dura + 0.05);
}
export const destapar = () => roce("bandpass", 700, 1800, 0.25, 0.12, 2);
export const picar = () => roce("bandpass", 2100, 1500, 0.52, 0.2, 1.6, 0.022);
export const papel = () => roce("highpass", 3200, 4600, 0.7, 0.05, 0.6, 0.04);
export const encendedor = () => { roce("bandpass", 5200, 3000, 0.09, 0.4, 1.4); setTimeout(() => roce("lowpass", 500, 260, 1.3, 0.1), 130); };
export const pitada = () => { roce("bandpass", 900, 1700, 1.15, 0.06, 0.9); setTimeout(() => roce("lowpass", 1500, 380, 1.2, 0.09, 0.6), 1150); };

/** El viaje: un acorde blandito que se desafina y va y viene. */
export function viaje(dura: number) {
  const c = audio();
  if (!c) return () => {};
  const t = c.currentTime, sale = c.createGain(), f = c.createBiquadFilter(), eco = c.createDelay(1), vuelta = c.createGain(), osc: OscillatorNode[] = [];
  f.type = "lowpass"; f.Q.value = 5; f.frequency.setValueAtTime(300, t);
  for (let i = 1; i <= 6; i++) f.frequency.linearRampToValueAtTime(i % 2 ? 1900 : 480, t + (dura * i) / 6);
  sale.gain.setValueAtTime(0, t); sale.gain.linearRampToValueAtTime(0.055, t + 1.6); sale.gain.setValueAtTime(0.055, t + dura - 2); sale.gain.linearRampToValueAtTime(0, t + dura);
  eco.delayTime.value = 0.42; vuelta.gain.value = 0.55;
  f.connect(sale); f.connect(eco).connect(vuelta).connect(eco); vuelta.connect(sale); sale.connect(c.destination);
  [110, 164.8, 220, 277.2, 415.3].forEach((hz, i) => { const o = c.createOscillator(), l = c.createOscillator(), g = c.createGain(); o.type = i % 2 ? "triangle" : "sawtooth"; o.frequency.value = hz; l.frequency.value = 0.13 + i * 0.07; g.gain.value = 14 + i * 5; l.connect(g).connect(o.detune); o.connect(f); for (const x of [o, l]) { x.start(t); x.stop(t + dura + 0.1); osc.push(x); } });
  return () => { sale.gain.cancelScheduledValues(c.currentTime); sale.gain.setTargetAtTime(0, c.currentTime, 0.1); };
}

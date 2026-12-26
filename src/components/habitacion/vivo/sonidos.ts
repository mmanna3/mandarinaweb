import { audio, salida } from "./guitarra";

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
  s.connect(f).connect(v).connect(salida());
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
  v.connect(salida());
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
  v.disconnect(); v.connect(t).connect(salida());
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
  f.connect(sale); f.connect(eco).connect(vuelta).connect(eco); vuelta.connect(sale); sale.connect(salida());
  [110, 164.8, 220, 277.2, 392].forEach((hz, i) => { const o = c.createOscillator(), l = c.createOscillator(), g = c.createGain(); o.type = i % 2 ? "triangle" : "sawtooth"; o.frequency.value = hz; l.frequency.value = 0.13 + i * 0.07; g.gain.value = 14 + i * 5; l.connect(g).connect(o.detune); o.connect(f); for (const x of [o, l]) { x.start(t); x.stop(t + dura + 0.1); osc.push(x); } });
  return () => { sale.gain.cancelScheduledValues(c.currentTime); sale.gain.setTargetAtTime(0, c.currentTime, 0.1); };
}

const mas = (ms: number, f: () => void) => setTimeout(f, ms);
/** Un tono que cae: golpes, campanitas de vidrio y graznidos. */
function tono(tipo: OscillatorType, desde: number, hasta: number, dura: number, vol: number, hzFiltro = 0) {
  const c = audio();
  if (!c) return;
  const o = c.createOscillator(), v = c.createGain(), t = c.currentTime;
  o.type = tipo;
  o.frequency.setValueAtTime(desde, t); o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + 0.004); v.gain.exponentialRampToValueAtTime(0.0004, t + dura);
  if (hzFiltro) { const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = hzFiltro; f.Q.value = 3; o.connect(f).connect(v); } else o.connect(v);
  v.connect(salida());
  o.start(t); o.stop(t + dura + 0.02);
}
export const vidrio = (fuerza = 1) => { roce("highpass", 2600, 5200, 0.35, 0.4 * fuerza, 0.7); for (let i = 0; i < 14; i++) mas(i * 38 + Math.random() * 60, () => tono("sine", 2400 + Math.random() * 4200, 2200 + Math.random() * 3000, 0.12 + Math.random() * 0.2, 0.05 * fuerza)); };
export const rajadura = () => { roce("highpass", 3400, 2000, 0.08, 0.35, 1); mas(50, () => roce("bandpass", 4200, 2600, 0.05, 0.2, 2)); };
export const madera = () => { tono("triangle", 210, 90, 0.14, 0.4); roce("bandpass", 900, 420, 0.1, 0.25, 1); };
export const arrancar = () => { roce("bandpass", 1300, 2600, 0.1, 0.22, 1.4); mas(60, () => tono("triangle", 420, 160, 0.06, 0.18)); };
export const cuac = (agudo = 1) => { tono("sawtooth", 330 * agudo, 210 * agudo, 0.17, 0.5, 1150 * agudo); };
export const guillotina = () => { roce("bandpass", 3000, 6200, 0.16, 0.3, 3); mas(150, () => { tono("triangle", 150, 48, 0.3, 0.6); roce("highpass", 2600, 1500, 0.12, 0.25); }); };
/** La lluviecita de la regadera, y el agua que cae al piso. */
export const regar = () => { roce("bandpass", 2300, 1700, 1.45, 0.12, 0.7, 0.03); mas(250, () => roce("lowpass", 700, 420, 1.1, 0.08, 0.8, 0.05)); };
export const gotitas = () => { const hz = 700 + Math.random() * 900; tono("sine", hz, hz * 1.7, 0.06, 0.06); };
/** Pochi, sin paciencia. */
export const bufido = () => { roce("lowpass", 950, 420, 0.55, 0.13, 0.5); tono("triangle", 150, 92, 0.5, 0.12, 170); };
/** Dos manotazos en el aire, más tela que uña. */
export const zarpazo = () => { for (const i of [0, 1]) mas(i * 95, () => roce("lowpass", 1100 - i * 250, 320, 0.17, 0.15 - i * 0.04, 0.5)); };
export const maullido = () => { tono("sawtooth", 520, 760, 0.16, 0.22, 1300); mas(130, () => tono("sawtooth", 780, 390, 0.42, 0.26, 1150)); };
/** Allá abajo, en la calle, a alguien le cayó una mandarina en el auto. */
export const alarma = () => { for (let i = 0; i < 6; i++) mas(900 + i * 330, () => tono("square", i % 2 ? 620 : 880, i % 2 ? 610 : 870, 0.26, 0.05, 900)); };
/** Garúa contra la ventana: un susurro fino y agudo, casi sin graves. */
export const lluvia = continuo((c) => {
  const v = c.createGain(), a = soplo(c, "bandpass", 1500, 0.4), b = soplo(c, "bandpass", 5200, 0.6), o = c.createOscillator(), g = c.createGain();
  a.v.gain.value = 0.45; b.v.gain.value = 0.3; o.frequency.value = 0.09; g.gain.value = 0.1;
  for (const x of [a, b]) { x.v.disconnect(); x.v.connect(v); }
  o.connect(g).connect(b.v.gain); v.connect(salida()); v.gain.value = 0;
  a.s.start(0, 0.4); b.s.start(0, 1.1); o.start();
  return v.gain;
});
export const trueno = (vol: number) => {
  const c = audio();
  if (!c) return;
  const { s, f, v } = soplo(c, "lowpass", 170, 0.6), t = c.currentTime, dura = 3.6 + Math.random();
  f.frequency.linearRampToValueAtTime(65, t + dura);
  v.gain.setValueAtTime(0, t);
  for (let x = 0.12; x < dura - 0.5; x += 0.18 + Math.random() * 0.3) v.gain.linearRampToValueAtTime(vol * (0.35 + 0.65 * Math.random()) * (1 - x / dura), t + x);
  v.gain.linearRampToValueAtTime(0, t + dura);
  s.start(t, Math.random()); s.stop(t + dura + 0.05);
};

/** Los gajos: aparece, vuela, se encaja (cada uno un poco más agudo) y la mandarina armada. */
const campanita = (hz: number, vol = 0.16, dura = 0.7) => { tono("triangle", hz, hz * 0.995, dura, vol); tono("sine", hz * 2, hz * 1.99, dura * 0.6, vol * 0.4); };
const chasquido = (vol = 0.2) => { roce("bandpass", 700, 2300, 0.09, vol, 1.2); tono("sine", 260, 640, 0.09, vol); };
export const gajoSale = () => { chasquido(0.28); [523, 659, 784].forEach((n, i) => mas(120 + i * 95, () => campanita(n))); };
export const gajoVuela = () => roce("bandpass", 500, 1700, 0.38, 0.14, 1.4);
export const gajoEncaja = (i: number) => { chasquido(0.34); tono("triangle", 170, 80, 0.13, 0.4); mas(70, () => campanita(784 * 2 ** (Math.min(i, 12) / 12), 0.18)); };
export const mandarinaCompleta = () => { chasquido(0.4); [523, 659, 784, 1047, 1319].forEach((n, i) => mas(i * 105, () => campanita(n, 0.17, 0.9))); mas(620, () => [523, 784, 1047].forEach((n) => campanita(n, 0.12, 1.7))); };

/** Papel que se desarruga (o se vuelve a arrugar): muchos crujidos cortitos, cada vez más espaciados. */
export function arrugado(dura = 0.8) {
  const c = audio();
  if (!c) return;
  for (let i = 0; i < 26; i++) {
    const { s, v } = soplo(c, "bandpass", 1800 + Math.random() * 5200, 1.1), t = c.currentTime + dura * (i / 26) ** 1.4 + Math.random() * 0.03, largo = 0.015 + Math.random() * 0.05;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime((0.03 + Math.random() * 0.07) * (1 - i / 34), t + 0.004);
    v.gain.exponentialRampToValueAtTime(0.0004, t + largo);
    s.start(t, Math.random() * 1.5);
    s.stop(t + largo + 0.02);
  }
}

/** El mordisco de Pochi. */
export const mordisco = () => { chasquido(0.12); tono("triangle", 430, 170, 0.07, 0.14); };

/** El vinilo que sale del sobre, y la púa que se apoya: un golpecito y la fritura del surco. */
export const sacarVinilo = () => roce("bandpass", 800, 1500, 0.42, 0.08, 0.7, 0.03);
export const apoyarPua = () => { tono("sine", 120, 60, 0.09, 0.16); roce("bandpass", 2400, 2000, 0.6, 0.018, 0.5); for (let i = 0; i < 7; i++) mas(60 + Math.random() * 700, () => chispazo(0.12)); };

/** La entrada: el estuche roza a los demás al salir del mueble, viene, el disco se desliza afuera del cartón, se apoya en el plato y el estuche queda contra la pared. Todo bajito. */
export const sacarEstuche = () => { roce("bandpass", 420, 900, 0.55, 0.07, 0.8, 0.035); mas(430, () => roce("lowpass", 700, 300, 0.12, 0.09)); };
export const acercarEstuche = () => roce("lowpass", 320, 620, 0.8, 0.05, 0.5);
export const deslizarDisco = () => { roce("highpass", 2600, 4200, 0.75, 0.03, 0.6, 0.05); roce("bandpass", 900, 1500, 0.7, 0.035, 0.7, 0.04); };
export const apoyarDisco = () => { tono("sine", 150, 75, 0.12, 0.16); roce("lowpass", 900, 350, 0.16, 0.06); };
export const apoyarEstuche = () => { tono("triangle", 190, 110, 0.07, 0.08); roce("bandpass", 700, 400, 0.12, 0.07); };

/** El surco vacío: un soplido parejo y las motitas de polvo que van pasando. De 0 a 1. */
const soplido = continuo((c) => { const { s, v } = soplo(c, "bandpass", 1700, 0.35); v.gain.value = 0; s.start(); return v.gain; });
let motitas: ReturnType<typeof setTimeout> | undefined;
export const surcoVacio = (x: number) => {
  soplido(x * 0.035);
  clearTimeout(motitas);
  const crujir = () => { chispazo(x * (0.08 + 0.3 * Math.random() ** 3)); motitas = setTimeout(crujir, 40 + 300 * Math.random() ** 2); };
  if (x > 0) crujir();
};

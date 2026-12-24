/** Cuerdas pulsadas (Karplus-Strong). Cada rasguido nuevo pasa al acorde siguiente. */
const ACORDES = [
  [45, 52, 57, 60, 64, 69], // La menor
  [41, 48, 53, 57, 60, 65], // Fa
  [48, 52, 55, 60, 64, 67], // Do
  [43, 47, 50, 55, 59, 67], // Sol
];
let ctx: AudioContext | null = null, salida: AudioNode, acorde = -1, ultimo = -Infinity;
/** Qué cuerdas sonaron del acorde de ahora, y si los anteriores se tocaron todos enteros. */
let sonaron = new Set<number>(), racha = true;
const ENTERO = 3;
const notas = new Map<number, AudioBuffer>();

/** Los navegadores solo dejan sonar después de un clic o un toque. */
export function habilitarSonido() {
  if (!ctx) {
    ctx = new AudioContext();
    const caja = ctx.createBiquadFilter(), v = ctx.createGain();
    caja.type = "peaking"; caja.frequency.value = 190; caja.gain.value = 5; caja.Q.value = 0.8;
    v.gain.value = 0.32;
    caja.connect(v).connect(ctx.destination);
    salida = caja;
  }
  if (ctx.state === "suspended") void ctx.resume();
}

/** El contexto de audio, si ya se puede usar. Lo comparten todos los sonidos del cuarto. */
export const audio = () => (ctx?.state === "running" ? ctx : null);

function nota(midi: number) {
  const ya = notas.get(midi);
  if (ya) return ya;
  const fs = ctx!.sampleRate, n = Math.floor(fs * 2.6), b = ctx!.createBuffer(1, n, fs), d = b.getChannelData(0);
  const per = fs / (440 * 2 ** ((midi - 69) / 12)) - 0.5, N = Math.floor(per), fr = per - N, cola = new Float32Array(N + 1);
  let p = 0;
  for (let i = 0; i <= N; i++) cola[i] = p = p * 0.62 + (Math.random() * 2 - 1) * 0.38;
  for (let i = 0, k = 0; i < n; i++, k = (k + 1) % (N + 1)) {
    const a = cola[k], s = cola[(k + 1) % (N + 1)];
    d[i] = a * Math.min(1, (n - i) / 4000);
    cola[k] = (a * (1 - fr) * 0.5 + s * (0.5 + fr * 0.5)) * 0.9965;
  }
  notas.set(midi, b);
  return b;
}

/** Toca esas cuerdas. Devuelve si con eso se completaron los cuatro acordes seguidos. */
export function pulsar(cuerdas: number[]) {
  if (!ctx || ctx.state !== "running") return false;
  const ahora = performance.now();
  // Si se deja de tocar un rato, se empieza de nuevo por el primero.
  if (ahora - ultimo > 4000) acorde = -1;
  if (ahora - ultimo > 550) {
    racha = acorde < 0 || acorde === ACORDES.length - 1 || (racha && sonaron.size >= ENTERO);
    acorde = (acorde + 1) % ACORDES.length;
    sonaron = new Set();
  }
  const antes = sonaron.size;
  for (const c of cuerdas) sonaron.add(c);
  ultimo = ahora;
  cuerdas.forEach((c, i) => {
    const s = ctx!.createBufferSource(), v = ctx!.createGain();
    s.buffer = nota(ACORDES[acorde][c]);
    v.gain.value = 0.75 + Math.random() * 0.25;
    s.connect(v).connect(salida);
    s.start(ctx!.currentTime + i * 0.022);
  });
  return racha && acorde === ACORDES.length - 1 && antes < ENTERO && sonaron.size >= ENTERO;
}

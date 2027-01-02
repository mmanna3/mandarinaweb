import { crearRasguido } from "./rasguido";

/** Cuerdas pulsadas (Karplus-Strong). */
let ctx: AudioContext | null = null, caja: AudioNode, todo: GainNode, mudo = false;
const rasguido = crearRasguido();
const notas = new Map<number, AudioBuffer>();

/** Los navegadores solo dejan sonar después de un clic o un toque. */
export function habilitarSonido() {
  if (!ctx) {
    ctx = new AudioContext();
    const f = (caja = ctx.createBiquadFilter()) as BiquadFilterNode, v = ctx.createGain();
    todo = ctx.createGain();
    todo.gain.value = mudo ? 0 : 1;
    todo.connect(ctx.destination);
    f.type = "peaking"; f.frequency.value = 190; f.gain.value = 5; f.Q.value = 0.8;
    v.gain.value = 0.32;
    f.connect(v).connect(todo);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}
/** Por acá pasa todo lo que suena en la página: el botón de silencio lo cierra. */
export const salida = () => todo;
export function silenciar(si: boolean) { mudo = si; if (ctx) todo.gain.setTargetAtTime(si ? 0 : 1, ctx.currentTime, 0.03); }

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

/** Toca esas cuerdas. `cuando` es el momento del gesto, en milésimas. Devuelve cuántos acordes seguidos van, y si con eso se completaron los cuatro. */
export function pulsar(cuerdas: number[], cuando: number) {
  if (!ctx || ctx.state !== "running") return { van: 0, completo: false };
  const { notas: acorde, van, completo } = rasguido(cuerdas, cuando);
  cuerdas.forEach((c, i) => {
    const s = ctx!.createBufferSource(), v = ctx!.createGain();
    s.buffer = nota(acorde[c]);
    v.gain.value = 0.75 + Math.random() * 0.25;
    s.connect(v).connect(caja);
    s.start(ctx!.currentTime + i * 0.022);
  });
  return { van, completo };
}

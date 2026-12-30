import { crearPaseo } from "./vivo/paseo";

/**
 * Deslizar la foto del cuarto, mientras carga lo que se mueve o si no puede cargar: lo mismo que hace vivo/cuarto.ts, sin nada de 3D.
 * `centro` es dónde había quedado la vista.
 */
export function pasearFoto(marco: HTMLElement, camara: HTMLElement, centro?: number) {
  const paseo = crearPaseo(centro), conDedos = matchMedia("(pointer: coarse)").matches;
  let dedo: { id: number; x: number; y: number; movio: boolean; rastro: [number, number][] } | null = null, pedido = 0, antes = 0, comer = -1e9;
  const pintar = () => {
    const { offsetWidth: vw, offsetHeight: vh } = marco.parentElement!, { x, y } = paseo.recorte();
    camara.style.transform = paseo.puede() ? `translate(${(marco.offsetWidth - vw) / 2 - x}px, ${marco.offsetHeight - vh - y}px)` : "";
  };
  const medir = () => { const { offsetWidth: vw, offsetHeight: vh } = marco.parentElement!; if (!vw || !vh) return; paseo.medir(marco.offsetWidth, marco.offsetHeight, vw, vh, conDedos); pintar(); };
  const cuadro = (t: number) => { pedido = 0; const sigue = paseo.paso(Math.min(0.05, Math.max(0.001, (t - antes) / 1000))); antes = t; pintar(); if (sigue) pedido = requestAnimationFrame(cuadro); };
  const andar = () => { if (!pedido) { antes = performance.now(); pedido = requestAnimationFrame(cuadro); } };
  const abajo = (e: PointerEvent) => { if (e.pointerType !== "touch" || !e.isPrimary || !paseo.puede()) return; paseo.frenar(); dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, movio: false, rastro: [] }; };
  const mover = (e: PointerEvent) => {
    if (dedo?.id !== e.pointerId) return;
    if (!dedo.movio && Math.abs(e.clientX - dedo.x) < 8) return;
    if (!dedo.movio) marco.setPointerCapture(e.pointerId); // así no se corta si el dedo pasa por encima de otra cosa
    dedo.movio = true;
    paseo.correr(e.clientX - dedo.x, 0);
    dedo.x = e.clientX;
    dedo.rastro.push([e.timeStamp, e.clientX]);
    pintar();
  };
  const arriba = (e: PointerEvent) => {
    if (dedo?.id !== e.pointerId) return;
    const r = dedo.rastro.filter(([t]) => e.timeStamp - t < 90), s = r.length > 1 ? Math.max(0.012, (r[r.length - 1][0] - r[0][0]) / 1000) : 0;
    if (dedo.movio) comer = performance.now();
    dedo = null;
    paseo.soltar(s && (r[r.length - 1][1] - r[0][1]) / s);
    andar();
  };
  /** Si el dedo estaba deslizando, al soltarlo no abre nada. */
  const clic = (e: MouseEvent) => { if (performance.now() - comer < 350) { e.preventDefault(); e.stopPropagation(); } };
  const ro = new ResizeObserver(medir), fin = new AbortController(), o = { signal: fin.signal };
  medir();
  ro.observe(marco.parentElement!);
  marco.addEventListener("pointerdown", abajo, o);
  marco.addEventListener("pointermove", mover, o);
  marco.addEventListener("pointerup", arriba, o);
  marco.addEventListener("pointercancel", arriba, o);
  marco.addEventListener("click", clic, { ...o, capture: true });
  return { centro: () => paseo.centro()[0], destruir: () => { fin.abort(); ro.disconnect(); cancelAnimationFrame(pedido); } };
}

import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import cajas from "./munecos.json";
import type { Cuarto } from "./vivo/cuarto";
import { cuac, guillotina, madera } from "./vivo/sonidos";

interface Props {
  muerto: boolean;
  vivo: RefObject<Cuarto | null>;
}
const sitio = ([x, y, w, h]: number[]): CSSProperties => ({ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });
const PELUSAS = 9;

/**
 * El estante de los muñecos. Al tocarlo, el pato salta arriba de la guillotina, la baja, festeja,
 * se acuerda de la bomba que tiene en la mano, se cae y explota. La cabeza sigue en vivo/cuarto.ts.
 */
export function Repisa({ muerto, vivo }: Props) {
  const caja = useRef<HTMLButtonElement>(null), pato = useRef<HTMLDivElement>(null), corriendo = useRef(false), relojes = useRef<number[]>([]);
  const de = (s: string) => caja.current!.querySelector<HTMLElement>(s)!;
  const parar = () => {
    relojes.current.forEach(clearTimeout);
    relojes.current = [];
    corriendo.current = false;
    caja.current?.getAnimations({ subtree: true }).forEach((a) => a.id === "muñecos" && a.cancel());
  };
  useEffect(() => parar, []);

  // Cómo queda cuando ya pasó todo (también al recargar), y cómo vuelve al ordenar.
  useEffect(() => {
    if (corriendo.current && muerto) { corriendo.current = false; return; }
    parar();
    if (!muerto) return;
    de(".repisa__hoja").animate({ transform: "translateY(390%)" }, { duration: 1, fill: "forwards", id: "muñecos" });
    de(".repisa__leon").animate({ transform: "translate(3%, 3%) rotate(-24deg)" }, { duration: 1, fill: "forwards", id: "muñecos" });
    de(".repisa__cruces").animate({ opacity: 1 }, { duration: 1, fill: "forwards", id: "muñecos" });
  }, [muerto]);

  const actuar = () => {
    vivo.current?.acercar("repisa");
    if (muerto || corriendo.current || !vivo.current) return;
    corriendo.current = true;
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches, k = calmo ? 0.02 : 1;
    const mover = (s: string, pasos: Keyframe[], desde: number, dura: number, easing = "ease-in-out") => de(s).animate(pasos, { delay: desde * k, duration: dura * k, easing, fill: "forwards", id: "muñecos" });
    const luego = (ms: number, f: () => void) => relojes.current.push(window.setTimeout(f, ms * k));
    const T = (x: number, y: number, r = 0, sx = 1, sy = 1) => `translate(${x}%, ${y}%) rotate(${r}deg) scale(${sx}, ${sy})`;

    // Mira al león, lo piensa y salta.
    mover(".repisa__pato-cabeza", [{ transform: "rotate(0)" }, { transform: "rotate(13deg) translateX(3%)", offset: 0.3 }, { transform: "rotate(13deg) translateX(3%)", offset: 0.6 }, { transform: "rotate(-5deg)" }], 850, 1000);
    luego(1150, () => cuac(1));
    luego(1400, () => cuac(1.15));
    mover(".repisa__pato", [
      { transform: T(0, 0), easing: "ease-in" },
      { transform: T(0, 3, 0, 1.1, 0.82), offset: 0.2, easing: "ease-out" },
      { transform: T(22, -84, 14, 0.94, 1.1), offset: 0.62, easing: "ease-in" },
      { transform: T(42, -76, 0, 1, 1), offset: 0.88 },
      { transform: T(42, -73, 0, 1.18, 0.72) },
    ], 1900, 950);
    // Cae con todo su peso: baja la hoja.
    luego(2800, guillotina);
    mover(".repisa__hoja", [{ transform: "translateY(0)" }, { transform: "translateY(390%)" }], 2830, 150, "cubic-bezier(0.6, 0, 1, 0.6)");
    mover(".repisa__fondo", [{ transform: "none" }, { transform: "translateY(1.6%)" }, { transform: "translateY(-0.8%)" }, { transform: "none" }], 2970, 260);
    mover(".repisa__leon", [
      { transform: "none", easing: "ease-out" },
      { transform: "translate(7%, -52%) rotate(150deg)", offset: 0.38, easing: "ease-in" },
      { transform: "translate(5%, 3%) rotate(336deg)", offset: 0.72, easing: "ease-out" },
      { transform: "translate(4%, -9%) rotate(330deg)", offset: 0.86, easing: "ease-in" },
      { transform: "translate(3%, 3%) rotate(336deg)" },
    ], 2970, 1050, "linear");
    luego(3730, madera);
    mover(".repisa__cruces", [{ opacity: 0 }, { opacity: 1 }], 3000, 60);
    caja.current!.querySelectorAll(".repisa__pelusa").forEach((e, i) => {
      const a = (i / PELUSAS) * Math.PI - Math.PI, x = Math.cos(a) * (230 + (i % 3) * 120), y = Math.sin(a) * (260 + (i % 4) * 90);
      e.animate([{ opacity: 1, transform: "scale(0.4)" }, { opacity: 1, transform: `translate(${x}%, ${y}%) scale(1.2) rotate(${i * 50}deg)`, offset: 0.4, easing: "ease-in" }, { opacity: 0, transform: `translate(${x * 1.5}%, ${y + 520}%) scale(0.9) rotate(${i * 120}deg)` }], { delay: 2970 * k, duration: 1500 * k, easing: "ease-out", id: "muñecos" });
    });
    // Festeja.
    const F = 4100, salto = (i: number) => [{ transform: T(42, -73, 0, 1.12, 0.84) }, { transform: T(42 + (i % 2 ? 2 : -2), -88, i % 2 ? 14 : -14) }];
    mover(".repisa__pato", [{ transform: T(42, -73, 0, 1.18, 0.72) }, ...[0, 1, 2, 3].flatMap(salto), { transform: T(42, -74) }], 2850, F - 2850 + 700);
    [3300, 3650, 4000, 4350].forEach((t, i) => luego(t, () => cuac(1.1 + i * 0.12)));
    // La mecha. Mira la bomba. Nos mira. Se va de espaldas.
    const M = 4900;
    de(".repisa__chispa").animate([{ opacity: 1, scale: 0.7, rotate: "0deg" }, { opacity: 1, scale: 1.35, rotate: "70deg" }], { delay: (M - 100) * k, duration: 130, iterations: calmo ? 1 : 22, direction: "alternate", id: "muñecos" });
    mover(".repisa__pato-cabeza", [{ transform: "rotate(-5deg)" }, { transform: "rotate(24deg) translateY(5%)", offset: 0.2 }, { transform: "rotate(24deg) translateY(5%)", offset: 0.55 }, { transform: "rotate(-3deg) scale(1.08)", offset: 0.68 }, { transform: "rotate(-3deg) scale(1.08)" }], M, 1500);
    luego(M + 1050, () => cuac(0.62));
    const C = M + 1500;
    luego(C - 250, () => vivo.current?.alejar());
    mover(".repisa__pato", [
      { transform: T(42, -74) },
      { transform: T(47, -78, 24), offset: 0.22, easing: "ease-in" },
      { transform: T(66, -20, 170), offset: 0.6, easing: "linear" },
      { transform: T(80, 100, 430) },
    ], C, 950, "ease-out");
    luego(C + 940, () => {
      const p = de(".repisa__pato-cuerpo").getBoundingClientRect(), m = caja.current!.closest(".cuarto__camara")!.getBoundingClientRect();
      pato.current!.animate({ opacity: 0 }, { duration: 1, fill: "forwards", id: "muñecos" });
      vivo.current?.estallar((p.left + p.width / 2 - m.left) / m.width, (p.top + p.height / 2 - m.top) / m.height);
    });
  };

  const parte = (n: keyof typeof cajas) => <img className={`repisa__${n}`} src={`/habitacion/munecos/${n}.webp`} style={sitio(cajas[n])} alt="" />;
  return (
    <button ref={caja} type="button" className="objeto repisa" onClick={actuar} aria-label={muerto ? "Un estante con un gato, una guillotina, la cabeza de un león y una bolsa de plata" : "Un estante con muñecos: un pato con una bomba, un gato, un león en la guillotina y una bolsa de plata. Tocalo para ver qué hacen"}>
      <span className="repisa__munecos">
        {parte("leon-cuerpo")}
        {parte("hoja")}
        {parte("fondo")}
        <span className="repisa__leon repisa__capa" style={{ inset: "auto", ...sitio(cajas.leon) }}>
          <img src="/habitacion/munecos/leon.webp" style={{ inset: 0, width: "100%", height: "100%" }} alt="" />
          <svg className="repisa__cruces" viewBox="472 194 180 180" style={{ inset: 0 }}><path d="M541 274l20 20M561 274l-20 20M578 306l16 16M594 306l-16 16" /></svg>
        </span>
        {Array.from({ length: PELUSAS }, (_, i) => <i key={i} className="repisa__pelusa" />)}
        <span ref={pato} className="repisa__pato repisa__capa" style={{ transformOrigin: "19% 78%", visibility: muerto ? "hidden" : undefined }}>
          {parte("pato-cuerpo")}
          <i className="repisa__chispa" />
          {parte("pato-cabeza")}
        </span>
      </span>
      <span className="cartelito">{muerto ? "Pobre pato" : "¿Qué traman?"}</span>
    </button>
  );
}

import { useEffect, useRef, useState } from "react";
import { PIZARRON, yaPaso } from "../../data/pizarron";
import { useHoy } from "./Pizarron";
import { HOJA, HOJAS } from "./contornos";
import { aRatos } from "./latido";
import "./puerta.css";

const REDES = [
  ["spotify", "https://open.spotify.com/artist/7lo1iNrrVW77oauQUED0tF"],
  ["youtube music", "https://music.youtube.com/@mandarina.extrema"],
  ["youtube", "https://www.youtube.com/@mandarina.extrema"],
  ["instagram", "https://instagram.com/mandarina.extrema"],
] as const;

/** Se mete por la puertita: la landing se agranda desde ahí hasta que se ve el cuarto. */
async function cruzar(landing: HTMLElement) {
  // Con "Reducir movimiento" no hay viaje, solo un fundido. Lo chiquito (la puerta, la mandarina) se mueve igual.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { await landing.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: "forwards" }).finished.catch(() => {}); return; }
  const p = landing.querySelector(".puertita")!.getBoundingClientRect(), hoja = landing.getBoundingClientRect(), x = p.x - hoja.x + p.width / 2, y = p.y - hoja.y + p.height / 2;
  landing.style.transformOrigin = `${x}px ${y}px`;
  await landing.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.62 }, { transform: `translate(${hoja.width / 2 - x}px, ${hoja.height / 2 - y}px) scale(13)`, opacity: 0 }], { duration: 700, easing: "cubic-bezier(0.5, 0, 0.75, 0.6)", fill: "forwards" }).finished.catch(() => {});
}

const MARCO = "translate(75 159) scale(1.06 1.05) translate(-75 -159)";

/**
 * La puertita, torcida y con forma de mandarina: la cruza un reflejo doble, como el de un vidrio, y cada 15 segundos se abre y sale la mandarina a dar unos saltos.
 * Adentro no se ve nada: está negro. Los tiempos están en puerta.css.
 */
function Puertita({ cruza, onApoyar, onEntrar }: { cruza: boolean; onApoyar?: () => void; onEntrar: () => void }) {
  return (
    <button type="button" className={`puertita${cruza ? " puertita--cruza" : ""}`} aria-label="Entrar a la habitación" onPointerDown={onApoyar} onClick={onEntrar}>
      <svg viewBox="0 0 150 165" aria-hidden="true">
        <path d={HOJAS} fill="#fff" transform="translate(84 18) scale(0.27) translate(-440 -188)" />
        <path d={HOJA} fill="#fff" transform={MARCO} />
        <path d={HOJA} fill="#111" />
      </svg>
      <svg className="puertita__hoja" viewBox="0 0 150 165" aria-hidden="true">
        <defs>
          <clipPath id="puertita-hoja"><path d={HOJA} /></clipPath>
          <linearGradient id="puertita-luz"><stop offset="0" stopColor="#f5bf4a" stopOpacity="0" /><stop offset="0.5" stopColor="#f5bf4a" /><stop offset="1" stopColor="#f5bf4a" stopOpacity="0" /></linearGradient>
        </defs>
        <path d={HOJA} fill="#fff" stroke="none" />
        <g clipPath="url(#puertita-hoja)">
          <g className="puertita__reflejo">
            <g transform="rotate(40 75 82)" fill="url(#puertita-luz)" stroke="none">
              <rect x="49" y="-140" width="34" height="450" opacity="0.55" />
              <rect x="88" y="-140" width="9" height="450" opacity="0.6" />
            </g>
          </g>
        </g>
        <path d={HOJA} />
        <path d="M124 89q4.7.2 4.8 4.8-.1 4.7-4.8 4.8-4.7-.1-4.8-4.8.1-4.7 4.8-4.8z" fill="#fff" />
      </svg>
      <img className="puertita__mandarina" src="/habitacion/mandarina.webp" alt="" />
    </button>
  );
}

/** La web en versión quieta: las fechas, las redes y la puertita para entrar al cuarto. `enCelu`: la que se ve en el celular del cuarto (Celular.tsx). */
export function Landing({ enCelu = false, onApoyar, onEntrar }: { enCelu?: boolean; onApoyar?: () => void; onEntrar: () => void }) {
  const [cruza, setCruza] = useState(false), todo = useRef<HTMLElement>(null), hoy = useHoy();
  // Lo que rodea a la página (la barra del iPhone, el costado de la cámara) también va en blanco.
  useEffect(() => {
    if (enCelu) return;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]'), antes = meta?.content, raiz = document.documentElement;
    raiz.style.background = "#fff";
    if (meta) meta.content = "#ffffff";
    return () => { raiz.style.background = ""; if (meta && antes) meta.content = antes; };
  }, [enCelu]);
  // La puertita se mueve un rato cada tanto: mientras espera no se redibuja nada.
  useEffect(() => {
    const tramos: Record<string, readonly [number, number]> = { reflejo: [0, 1450], entornar: [5950, 9750], salir: [5950, 9400] };
    const dejar = todo.current!.getAnimations({ subtree: true }).flatMap((a) => { const t = tramos[(a as CSSAnimation).animationName]; return t ? [aRatos(a, t)] : []; });
    return () => dejar.forEach((f) => f());
  }, []);
  const yendo = useRef(false);
  const tocar = async () => {
    if (yendo.current) return;
    yendo.current = true;
    onApoyar?.(); // con el teclado no hubo dedo que se apoyara
    setCruza(true);
    await cruzar(todo.current!);
    onEntrar();
    setCruza(false);
    yendo.current = false;
  };
  // La tocaron mientras cargaba: ese toque vale.
  useEffect(() => {
    if (enCelu) return;
    const toco = window.tocoPuertita;
    window.tocoPuertita = false;
    if (toco) void tocar();
  }, []);
  return (
    <section ref={todo} className={`landing${cruza ? " landing--cruza" : ""}${enCelu ? " landing--celu" : ""}`} aria-label="Mandarina Extrema">
      <div className="landing__texto">
        <ul aria-label="Fechas y novedades">
          {PIZARRON.map(({ texto, detalle, link, fecha }) => {
            const paso = yaPaso(fecha, hoy);
            return (
              <li key={texto}>
                {link ? <a href={link} target="_blank" rel="noopener noreferrer">{texto}</a> : (
                  <span className={paso ? "landing__paso" : undefined}>
                    {texto} {detalle}
                    {paso && <><svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12Q20 8 42 11T100 8" /></svg><span className="solo-lectores"> (ya pasó)</span></>}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <nav aria-label="Redes">{REDES.map(([nombre, href]) => <a key={nombre} href={href} target="_blank" rel="noopener noreferrer">{nombre}</a>)}</nav>
      </div>
      <Puertita cruza={cruza} onApoyar={onApoyar} onEntrar={tocar} />
    </section>
  );
}

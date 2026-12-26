import { useEffect, useRef, useState } from "react";
import { PIZARRON, yaPaso } from "../../data/pizarron";
import { useHoy } from "./Pizarron";
import "./puerta.css";

const REDES = [
  ["spotify", "https://open.spotify.com/artist/7lo1iNrrVW77oauQUED0tF"],
  ["youtube music", "https://music.youtube.com/@mandarina.extrema"],
  ["youtube", "https://www.youtube.com/@mandarina.extrema"],
  ["instagram", "https://instagram.com/mandarina.extrema"],
] as const;

/** Se mete por la puertita y, con el celu parado, el cuarto aparece derecho y gira hasta quedar de costado. */
async function cruzar(landing: HTMLElement, gira: boolean) {
  // Con "Reducir movimiento" no hay viaje ni giro, solo un fundido. Lo chiquito (la puerta, la mandarina) se mueve igual.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { await landing.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: "forwards" }).finished.catch(() => {}); return; }
  const p = landing.querySelector(".puertita")!.getBoundingClientRect(), cuarto = document.querySelector<HTMLElement>(".habitacion")!;
  const x = p.x + p.width / 2, y = p.y + p.height / 2;
  landing.style.transformOrigin = `${x}px ${y}px`;
  const fin = [landing.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.62 }, { transform: `translate(${innerWidth / 2 - x}px, ${innerHeight / 2 - y}px) scale(13)`, opacity: 0 }], { duration: 700, easing: "cubic-bezier(0.5, 0, 0.75, 0.6)", fill: "forwards" })];
  if (gira) {
    // El cuarto girado mide `largo` por `corto`. En cada ángulo se agranda lo justo para que no asomen los bordes.
    const largo = cuarto.offsetWidth, corto = cuarto.offsetHeight;
    const pasos = Array.from({ length: 19 }, (_, i) => {
      const a = (i / 18) * (Math.PI / 2), s = Math.sin(a) + (largo / corto) * Math.cos(a);
      return { transform: `translate(${-corto / 2}px, ${largo / 2}px) rotate(${i * 5}deg) scale(${s}) translate(${-largo / 2}px, ${-corto / 2}px)` };
    });
    fin.push(cuarto.animate(pasos, { duration: 1000, delay: 480, easing: "cubic-bezier(0.55, 0, 0.25, 1)", fill: "backwards" }));
  }
  await Promise.all(fin.map((f) => f.finished)).catch(() => {});
}

/** El contorno de la parte naranja de la mandarina de la banda, estirado a lo alto y con la base plana. */
const HOJA = "M30 159C14.5 141 7.3 116 8 90 9.5 52 30 17.5 57 15 69 14 75.5 21.5 84 21.8 94 21.5 101 11.8 115 13.3 134 16 142.7 47 143 80 143.2 113 137 141.5 125 159 93 159.8 62 158.5 30 159z";

/** El contorno de las hojas, calcado del dibujo. */
const HOJAS = "M318 150L276 116 389 138 331 60 424 104 564 30 528 100 638 90 582 154Q505 170 440 188 380 172 318 150z";
const MARCO = "translate(75 159) scale(1.06 1.05) translate(-75 -159)";

/**
 * La puertita, torcida y con forma de mandarina: la cruza un reflejo doble, como el de un vidrio, y cada 15 segundos se abre y sale la mandarina a dar unos saltos.
 * Adentro no se ve nada: está negro. Los tiempos están en puerta.css.
 */
function Puertita({ cruza, onApoyar, onEntrar }: { cruza: boolean; onApoyar: () => void; onEntrar: () => void }) {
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

/** El botón del teléfono que bloquea la rotación: el candadito del iPhone o el celu con flechas de Android. */
function Boton() {
  const iphone = /iPhone|iPod/.test(navigator.userAgent);
  return iphone ? (
    <svg className="landing__boton" viewBox="0 0 48 48" role="img" aria-label="un candado con una flecha que le da la vuelta">
      <circle cx="24" cy="24" r="23" />
      <path d="M17.5 13.2A13 13 0 1 0 30.5 13.2M17.5 13.2l-5.2-.6M17.5 13.2l-1.8 4.9" />
      <path d="M20.5 23.5V20.3a3.5 3.5 0 0 1 7 0V23.5" />
      <rect x="18.5" y="23.5" width="11" height="8.5" rx="1.8" />
    </svg>
  ) : (
    <svg className="landing__boton" viewBox="0 0 48 48" role="img" aria-label="un celular con flechas que lo giran">
      <circle cx="24" cy="24" r="23" />
      <path transform="rotate(-45 24 24)" d="M20 13.5h8a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2z" />
      <path d="M28 7.5A17 17 0 0 1 40.5 20M28 7.5l5-1.2M28 7.5l2.7 4.3M20 40.5A17 17 0 0 1 7.5 28M20 40.5l-5 1.2M20 40.5l-2.7-4.3" />
    </svg>
  );
}

/** La web en versión quieta: las fechas, las redes y la puertita para entrar al cuarto. */
export function Landing({ lista, girada, forzable, onApoyar, onAgrandar, onEntrar }: { lista: boolean; girada: boolean; forzable: boolean; onApoyar: () => void; onAgrandar: () => void; onEntrar: () => void }) {
  const [ayuda, setAyuda] = useState(false), [cruza, setCruza] = useState(false), todo = useRef<HTMLElement>(null), papel = useRef<HTMLParagraphElement>(null), hoy = useHoy();
  const trabada = girada && !forzable;
  // Si la pantalla giró mientras se entraba, la landing sigue: vuelve a su tamaño.
  useEffect(() => { if (!cruza) todo.current?.getAnimations().forEach((a) => a.cancel()); }, [cruza]);
  // Lo que rodea a la página (la barra del iPhone, el costado de la cámara) también va en blanco.
  useEffect(() => {
    if (!lista) return;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]'), antes = meta?.content, raiz = document.documentElement;
    raiz.style.background = "#fff";
    if (meta) meta.content = "#ffffff";
    return () => { raiz.style.background = ""; if (meta && antes) meta.content = antes; };
  }, [lista]);
  const tocar = async () => {
    if (cruza) return;
    if (!trabada) {
      setCruza(true);
      onAgrandar();
      await cruzar(todo.current!, !forzable && matchMedia("(orientation: portrait) and (pointer: coarse) and (max-width: 600px)").matches);
      onEntrar();
      return setCruza(false);
    }
    // Con la rotación sin bloquear sigue tapado, y entra solo cuando la pantalla vuelve a quedar parada.
    onEntrar();
    setAyuda(true);
    papel.current?.animate([0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), 420);
  };
  return (
    <section ref={todo} className={`landing${lista ? "" : " landing--sin-saber"}${cruza ? " landing--cruza" : ""}`} aria-label="Mandarina Extrema">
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
        {trabada && (
          <p className="landing__nota" ref={papel} role="status">
            Para entrar, bloqueá la rotación del celu.
            {!ayuda && <svg className="landing__flecha" viewBox="0 0 60 70" aria-hidden="true"><path d="M6 4Q4 38 46 56M46 56L30 57M46 56L38 42" /></svg>}
            {ayuda && <span>El botoncito es parecido a este: <Boton /></span>}
          </p>
        )}
      </div>
      <Puertita cruza={cruza} onApoyar={onApoyar} onEntrar={tocar} />
    </section>
  );
}

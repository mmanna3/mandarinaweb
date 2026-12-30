import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useLectura } from "./lectura";
import type { Hoja, Pagina } from "./papeles";
import { parada } from "./pantalla";
import { Tinta } from "./Tinta";

const Cara = ({ pagina: p }: { pagina?: Pagina }) => p && (
  <div className={`tomo__texto${p.centrada ? " tomo__texto--centro" : ""}`}>
    {p.titulo && <h2><Tinta texto={p.titulo} n={0} /></h2>}
    {p.nota && <span className="tomo__nota">{p.nota}</span>}
    {p.renglones.map((v, i) => <span key={i} className="renglon"><Tinta texto={v} n={i + 1} />{"\n"}</span>)}
  </div>
);

/** `vueltas`: cuántas hojas ya se pasaron, contando la tapa. `derecha`: con el celular parado se ve una página por vez, y dice cuál. */
interface Lugar { vueltas: number; derecha: boolean }
const paginaEn = (hojas: Hoja[], { vueltas: v, derecha }: Lugar) => (derecha ? hojas[v - 1]?.[0] : hojas[v - 2]?.[1]) ?? hojas[v - 2]?.[1] ?? hojas[v - 1]?.[0];
/** Dónde quedó lo que se estaba leyendo: la última página de ese texto que no se pasa de `va`. */
function buscar(hojas: Hoja[], de: number, va = 0): Lugar {
  let lugar: Lugar = { vueltas: 1, derecha: true };
  hojas.forEach((h, i) => h.forEach((p, atras) => { if (p?.de === de && (p.va <= va + 1e-6 || p.va === 0)) lugar = { vueltas: i + 1 + atras, derecha: !atras }; }));
  return lugar;
}

/** Lo que tarda una hoja en darse vuelta (`.tomo__hoja`), y un poco más. En milésimas. */
const GIRO = 1050;

interface Props {
  hojas: Hoja[];
  nombre: string;
  /** Si viene, se abre directo en ese texto. Si no, arranca cerrado y se abre solo. */
  desde?: number;
  cerrar: string;
  onCerrar: () => void;
  /** Algo más para la página que se está leyendo. */
  pie?: (p: Pagina) => ReactNode;
}

/** Un libro que se hojea. La hoja 0 es la tapa. */
export function Tomo({ hojas, nombre, desde, cerrar, onCerrar, pie }: Props) {
  const { k, tipo } = useLectura(), [lugar, setLugar] = useState<Lugar>(() => (desde === undefined ? { vueltas: 0, derecha: true } : buscar(hojas, desde)));
  // Solo están armadas las páginas que se ven y, mientras una hoja gira, las que destapa: en el iPhone cada página son 7 MB, y el libro tiene decenas.
  const [venia, setVenia] = useState(lugar.vueltas), primera = Math.min(venia, lugar.vueltas), tope = Math.max(venia, lugar.vueltas);
  useEffect(() => { const t = setTimeout(() => setVenia(lugar.vueltas), GIRO); return () => clearTimeout(t); }, [lugar.vueltas]);
  const { vueltas, derecha } = lugar, ultima = hojas.length + (hojas[hojas.length - 1][1] ? 1 : 0), actual = vueltas ? paginaEn(hojas, lugar) : undefined;
  // Al cambiar la letra cambian las páginas: se sigue en la misma parte del texto.
  const [antes, setAntes] = useState(hojas), [cambios, setCambios] = useState(0);
  if (antes !== hojas) {
    setAntes(hojas);
    setCambios(cambios + 1);
    const p = vueltas ? paginaEn(antes, lugar) : undefined;
    if (p) { const l = buscar(hojas, p.de, p.va); setLugar(l); setVenia(l.vueltas); }
  }
  const pasar = useCallback((n: number) => setLugar(({ vueltas: v, derecha: d }) => {
    if (parada() && n > 0 && !d && v <= hojas.length) return { vueltas: v, derecha: true };
    if (parada() && n < 0 && d && v > 1 && hojas[v - 2][1]) return { vueltas: v, derecha: false };
    const va = Math.min(ultima, Math.max(1, v + n));
    return va === v ? { vueltas: v, derecha: d } : { vueltas: va, derecha: n < 0 || !hojas[va - 2]?.[1] };
  }), [hojas, ultima]);
  useEffect(() => { const t = setTimeout(() => setLugar((l) => ({ ...l, vueltas: Math.max(1, l.vueltas) })), 650); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); else if (e.key === "ArrowRight") pasar(1); else if (e.key === "ArrowLeft") pasar(-1); };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar, pasar]);

  return (
    <div className="escritos" role="dialog" aria-modal="true" aria-label={nombre} onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <button type="button" className="redondo" onClick={() => pasar(-1)} disabled={vueltas < 2} aria-label="Hoja anterior">‹</button>
      <div key={cambios} className={`tomo${vueltas ? " tomo--abierto" : ""}${derecha ? "" : " tomo--izquierda"}${cambios ? " tomo--quieto" : ""}`} style={{ "--k": k } as CSSProperties} data-tipo={tipo}>
        <div className="tomo__contratapa" />
        {/* La hoja `i` se da vuelta sobre el lomo; las que ya pasaron quedan apiladas a la izquierda. */}
        {[null, ...hojas].map((hoja, i) => {
          const pasada = i < vueltas, frente = i >= primera && i <= tope, dorso = i < tope && (i >= primera - 1 || !i); // la tapa abierta asoma por los bordes
          return (
            <div key={i} className={`tomo__hoja${i ? "" : " tomo__hoja--tapa"}${pasada ? " esta-pasada" : ""}`} style={{ "--z": pasada ? i : 500 - i } as CSSProperties} onClick={() => pasar(pasada ? -1 : 1)}>
              {frente && <div className="tomo__cara" aria-hidden={i !== vueltas}>{hoja ? <Cara pagina={hoja[0]} /> : <img src="/libros/escritos.webp" alt="" />}</div>}
              {dorso && <div className="tomo__cara tomo__cara--atras" aria-hidden={i !== vueltas - 1}>{hoja && <Cara pagina={hoja[1]} />}</div>}
            </div>
          );
        })}
      </div>
      <button type="button" className="redondo" onClick={() => pasar(1)} disabled={parada() ? vueltas >= ultima && (derecha || vueltas > hojas.length) : vueltas >= ultima} aria-label="Hoja siguiente">›</button>
      <button type="button" className="cerrar" onClick={onCerrar} aria-label={cerrar} autoFocus>×</button>
      {actual && pie?.(actual)}
    </div>
  );
}

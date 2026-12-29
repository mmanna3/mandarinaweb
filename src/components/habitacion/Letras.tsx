import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { LETRAS, anio, type Letra } from "./datos";
import { useLectura } from "./lectura";
import { caja, useParada } from "./pantalla";
import { enHojas, entra, paginar } from "./papeles";
import { Tomo } from "./Tomo";
import { Tinta } from "./Tinta";
import type { ConMusica } from "./useMusica";

interface Props {
  musica: ConMusica;
  /** Si viene, se abre directo en esa letra. */
  inicial: string | null;
  onCerrar: () => void;
}

/** Dónde cae cada hoja (en % de la pantalla) y cuánto se tuerce. */
const LUGARES = [
  [16, 27, -7], [35, 23, 4], [55, 26, -3], [75, 23, 6],
  [25, 52, 5], [45, 50, -5], [65, 52, 3], [84, 50, -6],
  [15, 77, -3], [36, 78, 6], [56, 77, -4], [76, 78, 5],
] as const;
/** Lo mismo con el celular parado: tres por fila. */
const PARADAS = [[19, 18, -5], [50, 16, 4], [81, 19, -3], [20, 39, 5], [51, 37.5, -4], [81, 40, 3], [19, 60.5, -3], [50, 59, 5], [80, 61.5, -5], [20, 82, 4], [51, 80.5, -3], [81, 83, 4]] as const;

const SUAVE = "cubic-bezier(.2,.8,.2,1)";

export function Letras({ musica, inicial, onCerrar }: Props) {
  // La que suena va primera, arriba a la izquierda. El orden queda fijo mientras están abiertas.
  const [letras] = useState(() => { const suena = musica.actual?.cancion; return [...LETRAS].sort((a, b) => +(b.cancion === suena) - +(a.cancion === suena)); });
  const [indice, setIndice] = useState<number | null>(() => {
    const i = letras.findIndex((l) => l.cancion === inicial);
    return i < 0 ? null : i;
  });
  const hojas = useRef<(HTMLButtonElement | null)[]>([]);
  // Con el celular parado se leen como el libro de la biblioteca: de a una página, y al terminar una canción sigue la otra.
  const parado = useParada(), { k, tipo } = useLectura();
  const libro = useMemo(() => (parado ? enHojas(paginar(letras, entra(k, tipo)).map((p) => (p.titulo ? { ...p, nota: anio(letras[p.de].fecha) } : p))) : null), [parado, letras, k, tipo]);

  useEffect(() => {
    if (indice !== null) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [indice, onCerrar]);

  return (
    <div className="letras" role="dialog" aria-modal="true" aria-label="Letras de Mandarina Extrema">
      <div className="letras__fondo" onClick={onCerrar} />
      {indice === null && (
        <button type="button" className="cerrar" onClick={onCerrar} aria-label="Volver a la habitación" autoFocus>
          ×
        </button>
      )}

      <div className={`hojas${indice !== null ? " hojas--lejos" : ""}`} inert={indice !== null}>
        {letras.map((l, i) => {
          const [x, y, giro] = LUGARES[i % LUGARES.length], [px, py] = PARADAS[i % PARADAS.length];
          return (
            <button
              key={l.cancion}
              type="button"
              ref={(el) => {
                hojas.current[i] = el;
              }}
              className="hoja"
              style={{ "--ax": x, "--ay": y, "--px": px, "--py": py, "--giro": `${giro}deg`, "--i": i } as CSSProperties}
              onClick={() => setIndice(i)}
              aria-label={`Leer ${l.titulo}`}
            >
              <span className="hoja__papel">
                <strong>{l.titulo}</strong>
                <span className="hoja__versos" aria-hidden="true">
                  {l.estrofas.flat().slice(0, 6).map((v, n) => (
                    <span key={n}>{v}</span>
                  ))}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {indice !== null && libro && (
        <Tomo
          hojas={libro}
          desde={indice}
          nombre={`Letras, desde ${letras[indice].titulo}`}
          cerrar="Dejar la hoja en el piso"
          onCerrar={() => setIndice(null)}
          pie={({ de }) => <button type="button" className="cuaderno__play tomo__play" onClick={() => musica.motor?.reproducir([letras[de].tema])}>{musica.sonando && musica.actual?.cancion === letras[de].cancion ? "❚❚ pausar" : "▶︎ escucharla"}</button>}
        />
      )}
      {indice !== null && !libro && (
        <Cuaderno
          letra={letras[indice]}
          origen={() => (hojas.current[indice] ? caja(hojas.current[indice]) : undefined)}
          musica={musica}
          onIr={(n) => setIndice((indice + n + letras.length) % letras.length)}
          onCerrar={() => setIndice(null)}
        />
      )}
    </div>
  );
}

/** Reparte las estrofas en dos páginas parejas, sin cortar ninguna. */
function paginas(estrofas: string[][]): string[][][] {
  const alto = (es: string[][]) => es.reduce((n, e) => n + e.length + 1, 0);
  if (alto(estrofas) <= 17) return [estrofas];
  let mejor = 1;
  const peor = (c: number) => Math.max(alto(estrofas.slice(0, c)), alto(estrofas.slice(c)));
  for (let c = 1; c < estrofas.length; c++) if (peor(c) < peor(mejor)) mejor = c;
  return [estrofas.slice(0, mejor), estrofas.slice(mejor)];
}

interface CuadernoProps {
  letra: Letra;
  origen: () => ReturnType<typeof caja> | undefined;
  musica: ConMusica;
  onIr: (n: number) => void;
  onCerrar: () => void;
}

function Cuaderno({ letra, origen, musica, onIr, onCerrar }: CuadernoProps) {
  const ref = useRef<HTMLElement>(null), { k, tipo } = useLectura();
  const cerrando = useRef(false);
  const hojas = paginas(letra.estrofas);
  const renglones = Math.max(...hojas.map((h) => h.reduce((n, e) => n + e.length + 1, 0)));
  const suena = musica.sonando && musica.actual?.cancion === letra.cancion;

  /** La posición de la hoja en el piso, para que el cuaderno salga de ahí y vuelva ahí. */
  const desdeLaHoja = useCallback((): Keyframe => {
    const o = origen();
    const c = caja(ref.current!);
    if (!o) return { opacity: 0, transform: "translateY(40px)" };
    const dx = o.x + o.ancho / 2 - (c.x + c.ancho / 2);
    const dy = o.y + o.alto / 2 - (c.y + c.alto / 2);
    return { opacity: 0.2, transform: `translate(${dx}px, ${dy}px) rotate(-5deg) scale(${o.alto / c.alto})` };
  }, [origen]);

  useLayoutEffect(() => {
    const a = ref.current!.animate([desdeLaHoja(), { opacity: 1, transform: "none" }], { duration: 620, easing: SUAVE });
    return () => a.cancel();
    // Solo al abrir o cambiar de letra.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letra.cancion]);

  const guardar = useCallback(() => {
    if (cerrando.current) return;
    cerrando.current = true;
    const a = ref.current!.animate([{ opacity: 1, transform: "none" }, desdeLaHoja()], {
      duration: 340,
      easing: "cubic-bezier(.5,0,.8,.4)",
      fill: "forwards",
    });
    a.onfinish = onCerrar;
  }, [desdeLaHoja, onCerrar]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") guardar();
      else if (e.key === "ArrowLeft") onIr(-1);
      else if (e.key === "ArrowRight") onIr(1);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [guardar, onIr]);

  let n = 0;
  return (
    <div className="lectura" onClick={(e) => e.target === e.currentTarget && guardar()}>
      <button type="button" className="redondo" onClick={() => onIr(-1)} aria-label="Letra anterior">
        ‹
      </button>
      <article
        ref={ref}
        className={`cuaderno${hojas.length > 1 ? " cuaderno--doble" : ""}${k > 1.2 ? " cuaderno--grande" : ""}`}
        data-tipo={tipo}
        style={{ "--k": k, "--renglones": renglones, "--largo": Math.max(...letra.estrofas.flat().map((v) => v.length)) } as CSSProperties}
        aria-label={letra.titulo}
      >
        <button type="button" className="cuaderno__cerrar" onClick={guardar} aria-label="Dejar la hoja en el piso" autoFocus>
          ×
        </button>
        <div className="cuaderno__hojas" key={letra.cancion}>
          {hojas.map((estrofas, p) => (
            <div className="pagina" key={p}>
              <div className="pagina__cabeza">
                {p === 0 ? (
                  <h2>{letra.titulo}</h2>
                ) : (
                  <span />
                )}
                {p === hojas.length - 1 && <span className="pagina__anio">{anio(letra.fecha)}</span>}
              </div>
              {estrofas.map((versos, e) => (
                <p key={e}>
                  {versos.map((v, i) => (
                    <span key={i} style={{ "--n": n, "--corre": `${(n++ * 53) % 3}px` } as CSSProperties}>
                      <Tinta texto={v} n={e * 9 + i} />
                    </span>
                  ))}
                </p>
              ))}
            </div>
          ))}
        </div>
        <button type="button" className="cuaderno__play" onClick={() => musica.motor?.reproducir([letra.tema])}>
          {suena ? "❚❚ pausar" : "▶︎ escucharla"}
        </button>
      </article>
      <button type="button" className="redondo" onClick={() => onIr(1)} aria-label="Letra siguiente">
        ›
      </button>
    </div>
  );
}

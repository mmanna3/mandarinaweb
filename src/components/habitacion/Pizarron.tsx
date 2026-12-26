import { useEffect, useState } from "react";
import { PIZARRON, yaPaso } from "../../data/pizarron";

/** El día en que se compiló la página: el primer dibujo tiene que ser igual en el servidor y en el navegador. */
const COMPILADO = new Date(__COMPILADO__);

export function useHoy() {
  const [hoy, setHoy] = useState(COMPILADO);
  useEffect(() => setHoy(new Date()), []);
  return hoy;
}

/** Lo escrito con tiza, encima del pizarrón dibujado. */
export function Pizarron() {
  const hoy = useHoy();
  return (
    <ul className="pizarron" aria-label="Fechas y novedades">
      {PIZARRON.filter((r) => !r.soloLanding).map(({ texto, detalle, link, fecha }) => {
        const tachado = yaPaso(fecha, hoy);
        const contenido = (
          <>
            <span className="tiza__texto">{texto}</span>
            {detalle && <span className="tiza__detalle">{detalle}</span>}
            {tachado && (
              <svg className="tiza__tachado" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 15C20 10 42 16 63 11S90 12 100 8M1 33C20 30 42 35 72 29" />
              </svg>
            )}
            {tachado && <span className="solo-lectores"> (ya pasó)</span>}
          </>
        );
        return (
          <li key={texto} className={tachado ? "es-pasado" : ""}>
            {link ? (
              <a className="tiza" href={link} target="_blank" rel="noopener noreferrer">
                {contenido}
              </a>
            ) : (
              <span className="tiza">{contenido}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

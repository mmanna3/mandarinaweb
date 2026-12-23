import { PIZARRON } from "../../data/pizarron";

/** Lo escrito con tiza, encima del pizarrón dibujado. */
export function Pizarron() {
  return (
    <ul className="pizarron" aria-label="Fechas y novedades">
      {PIZARRON.map(({ texto, detalle, link, tachado }) => {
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

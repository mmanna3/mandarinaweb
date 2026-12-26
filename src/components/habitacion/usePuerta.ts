import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

/** Los mismos tamaños que en "Celular", en habitacion.css. */
const CELULAR = "(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 500px)";
/** La landing se puede abrir desde cualquier aparato con esta dirección: mandarinaextrema.com.ar/#pizarron */
const HASH = "#pizarron";

const oirCelular = (f: () => void) => { const m = matchMedia(CELULAR); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
const oirHash = (f: () => void) => { window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); };

/** En el celular primero está la landing, y al cuarto se entra por la puertita. Adentro, el teléfono se puede usar parado o acostado. */
export function usePuerta() {
  const celular = useSyncExternalStore(oirCelular, () => matchMedia(CELULAR).matches, () => false);
  const conHash = useSyncExternalStore(oirHash, () => location.hash === HASH, () => false);
  const [entro, setEntro] = useState(false), [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  const entrar = useCallback(() => {
    if (location.hash === HASH) { history.replaceState(null, "", location.pathname + location.search); window.dispatchEvent(new HashChangeEvent("hashchange")); }
    setEntro(true);
  }, []);

  const tapa = conHash || (celular && !entro);
  // El primer dibujo se hace sin saber en qué aparato es: hasta saberlo, puerta.css la muestra solo en el celular.
  return { landing: tapa || !montado, tapa, entrar };
}

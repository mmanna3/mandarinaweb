import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

/** La landing también se puede abrir desde adentro con esta dirección: mandarinaextrema.com.ar/#pizarron */
const HASH = "#pizarron";

const oirHash = (f: () => void) => { window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); };

/** Primero está la landing, y al cuarto se entra por la puertita: ese toque es el que deja sonar la música. */
export function usePuerta() {
  const conHash = useSyncExternalStore(oirHash, () => location.hash === HASH, () => false), [entro, setEntro] = useState(false);
  const entrar = useCallback(() => {
    if (location.hash === HASH) { history.replaceState(null, "", location.pathname + location.search); window.dispatchEvent(new HashChangeEvent("hashchange")); }
    setEntro(true);
  }, []);
  // Las pruebas que no son sobre la puertita entran directo.
  useEffect(() => { if (__PRUEBAS__ && (window as { sinPuerta?: boolean }).sinPuerta) setEntro(true); }, []);
  return { tapa: conHash || !entro, entrar };
}

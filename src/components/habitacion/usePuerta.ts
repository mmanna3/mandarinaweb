import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

// En el celular el cuarto se mira acostado. El navegador no dice si la rotación está bloqueada, pero se nota: si al acostarlo
// la pantalla gira, no lo está. Donde se puede (Android) se entra a pantalla completa, y ahí queda acostada a la fuerza.

/** Los mismos tamaños que en "Celular", en habitacion.css. */
const CELULAR = "(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 500px)";
/** La landing se puede abrir desde cualquier aparato con esta dirección: mandarinaextrema.com.ar/#pizarron */
const HASH = "#pizarron";

const useMedia = (q: string) => useSyncExternalStore(
  useCallback((f) => { const m = matchMedia(q); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, [q]),
  () => matchMedia(q).matches, () => false,
);
const oirCompleta = (f: () => void) => { document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); };
const oirHash = (f: () => void) => { window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); };
type Orientacion = ScreenOrientation & { lock?: (o: string) => Promise<void> };

/** En el celular primero está la landing, y al cuarto se entra por la puertita. */
export function usePuerta() {
  const celular = useMedia(CELULAR), acostada = useMedia("(orientation: landscape)");
  const completa = useSyncExternalStore(oirCompleta, () => !!document.fullscreenElement, () => false);
  const conHash = useSyncExternalStore(oirHash, () => location.hash === HASH, () => false);
  const [entro, setEntro] = useState(false), [forzable, setForzable] = useState(false), [montado, setMontado] = useState(false);
  useEffect(() => { setForzable(!!document.fullscreenEnabled && "lock" in screen.orientation); setMontado(true); }, []);

  const entrar = useCallback(() => {
    if (location.hash === HASH) { history.replaceState(null, "", location.pathname + location.search); window.dispatchEvent(new HashChangeEvent("hashchange")); }
    setEntro(true);
  }, []);
  /** Va en el mismo toque: después el navegador ya no lo permite. */
  const agrandar = useCallback(() => {
    if (!celular || !forzable || document.fullscreenElement) return;
    // Si no la deja, queda como en el iPhone.
    document.documentElement.requestFullscreen({ navigationUI: "hide" }).then(() => (screen.orientation as Orientacion).lock?.("landscape")).catch(() => {});
  }, [celular, forzable]);

  const girada = celular && acostada && !completa, tapa = conHash || girada || (celular && !entro);
  // El primer dibujo se hace sin saber en qué aparato es: hasta saberlo, puerta.css la muestra solo en el celular.
  return { landing: tapa || !montado, tapa, girada, forzable, entrar, agrandar };
}

import { useEffect, useState } from "react";
import { nivelDeHoy, salud } from "./salud";

/** Para entender qué pasa en un teléfono ajeno: se abre con mandarinaextrema.com.ar/?diagnostico y se le saca una captura. No manda nada a ningún lado. */
export function Diagnostico({ cuarto }: { cuarto: string }) {
  const [datos, setDatos] = useState<string[] | null>(null);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("diagnostico")) return;
    const c = document.createElement("canvas"), g = c.getContext("webgl2"), si = (q: string) => (matchMedia(q).matches ? "sí" : "no");
    setDatos([
      `versión ${__COMPILADO__.slice(0, 16)}`, navigator.userAgent,
      `pantalla ${innerWidth}×${innerHeight} ×${devicePixelRatio} · dedos ${si("(pointer: coarse)")} · menos movimiento ${si("(prefers-reduced-motion: reduce)")}`,
      `3D ${g ? `sí (texturas de ${g.getParameter(g.MAX_TEXTURE_SIZE)})` : "NO"} · wasm ${typeof WebAssembly === "object" ? "sí" : "NO"} · nivel ${nivelDeHoy()}`,
    ]);
    g?.getExtension("WEBGL_lose_context")?.loseContext();
  }, []);
  if (!datos) return null;
  return <pre className="diagnostico">{[...datos, `cuarto: ${cuarto}`, ...salud().fallas].join("\n")}</pre>;
}

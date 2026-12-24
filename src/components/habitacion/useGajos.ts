import { useCallback, useEffect, useState } from "react";
import { LOGROS, PORROS, type Logro } from "../../data/logros";

const CLAVE = "mandarina:gajos:v1";
interface Guardado {
  /** Los gajos ganados, en orden. */
  ganados: Logro[];
  /** De esos, cuántos ya se mostraron. Los demás esperan su animación, aunque se haya cerrado la página. */
  vistos: number;
  porros: number;
}
const leer = (): Guardado => {
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE) ?? "null"), ganados: Logro[] = [];
    if (Array.isArray(d?.ganados)) for (const { id } of [...LOGROS].sort((a, b) => d.ganados.indexOf(a.id) - d.ganados.indexOf(b.id))) if (d.ganados.includes(id)) ganados.push(id);
    const n = (x: unknown, tope: number) => (Number.isInteger(x) ? Math.min(tope, Math.max(0, x as number)) : 0);
    return { ganados, vistos: n(d?.vistos, ganados.length), porros: n(d?.porros, 1e6) };
  } catch { return { ganados: [], vistos: 0, porros: 0 }; }
};

/** Los gajos ganados. Quedan guardados en el navegador hasta que se ordena la habitación. */
export function useGajos() {
  const [estado, setEstado] = useState<Guardado>({ ganados: [], vistos: 0, porros: 0 });
  // Siempre se parte de lo guardado: puede haber otra pestaña abierta.
  const cambiar = useCallback((f: (d: Guardado) => Guardado) => {
    const d = f(leer());
    try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch { /* sin guardar, igual se ven hasta cerrar la página */ }
    setEstado(d);
  }, []);
  const conGajo = (d: Guardado, id: Logro) => (d.ganados.includes(id) ? d : { ...d, ganados: [...d.ganados, id] });
  const gano = useCallback((id: Logro) => cambiar((d) => conGajo(d, id)), [cambiar]);
  const fumo = useCallback(() => cambiar((d) => { const n = { ...d, porros: d.porros + 1 }; return n.porros >= PORROS ? conGajo(n, "porros") : n; }), [cambiar]);
  /** El gajo que se estaba mostrando ya se encajó. */
  const visto = useCallback(() => cambiar((d) => ({ ...d, vistos: Math.min(d.ganados.length, d.vistos + 1) })), [cambiar]);
  const borrar = useCallback(() => cambiar(() => ({ ganados: [], vistos: 0, porros: 0 })), [cambiar]);

  useEffect(() => {
    setEstado(leer());
    if (import.meta.env.DEV) Object.assign(window, { gajos: { ganar: gano, fumar: fumo, ver: leer, borrar } });
  }, []);
  return { ...estado, total: LOGROS.length, pendiente: estado.ganados[estado.vistos] as Logro | undefined, gano, fumo, visto, borrar };
}

import { useCallback, useEffect, useState } from "react";
import { LOGROS, type Logro } from "../../data/logros";
import { conGajo, conPorro, conVisto, interpretar, VACIO, type Guardado } from "./gajos";

const CLAVE = "mandarina:gajos:v1";
const leer = () => { try { return interpretar(localStorage.getItem(CLAVE)); } catch { return VACIO; } };

/** Los gajos ganados. Quedan guardados en el navegador hasta que se toca "Empezar de nuevo". */
export function useGajos() {
  const [estado, setEstado] = useState(VACIO);
  // Siempre se parte de lo guardado: puede haber otra pestaña abierta.
  const cambiar = useCallback((f: (d: Guardado) => Guardado) => {
    const d = f(leer());
    try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch { /* sin guardar, igual se ven hasta cerrar la página */ }
    setEstado(d);
  }, []);
  const gano = useCallback((id: Logro) => cambiar((d) => conGajo(d, id)), [cambiar]);
  const fumo = useCallback(() => cambiar(conPorro), [cambiar]);
  /** El gajo que se estaba mostrando ya se encajó. */
  const visto = useCallback(() => cambiar(conVisto), [cambiar]);
  const borrar = useCallback(() => cambiar(() => VACIO), [cambiar]);

  useEffect(() => {
    setEstado(leer());
    if (__PRUEBAS__) Object.assign(window, { gajos: { ganar: gano, fumar: fumo, ver: leer, borrar } });
  }, []);
  return { ...estado, total: LOGROS.length, pendiente: estado.ganados[estado.vistos] as Logro | undefined, gano, fumo, visto, borrar };
}

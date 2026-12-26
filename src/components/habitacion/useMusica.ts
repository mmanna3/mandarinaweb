import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Tema } from "./datos";
import { crearMusica, type Musica } from "./musica";

const NADA: Musica = { actual: null, disco: null, fase: "nada", puesto: false, error: false, mudo: false, volumen: 1 };
type Motor = ReturnType<typeof crearMusica>;

/** `onEntera` avisa cuando un tema se escuchó de punta a punta, sin adelantarlo. */
export function useMusica(onEntera: (t: Tema) => void) {
  const [motor, setMotor] = useState<Motor | null>(null), avisar = useRef(onEntera);
  avisar.current = onEntera;
  useEffect(() => {
    const m = crearMusica();
    m.alTerminar((t) => avisar.current(t));
    setMotor(m);
    if (__PRUEBAS__) Object.assign(window, { musica: m });
    return m.destruir;
  }, []);
  const estado = useSyncExternalStore(motor?.oir ?? (() => () => {}), motor?.estado ?? (() => NADA), () => NADA);
  return { ...estado, motor, sonando: estado.fase === "suena" || estado.fase === "pua" };
}
export type ConMusica = ReturnType<typeof useMusica>;

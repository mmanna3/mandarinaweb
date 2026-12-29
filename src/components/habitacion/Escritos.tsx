import { useMemo } from "react";
import { useLectura } from "./lectura";
import { hojasDelLibro } from "./papeles";
import { Tomo } from "./Tomo";

/** El libro de los escritos propios, con las tres mandarinas en la tapa. */
export function Escritos({ onCerrar }: { onCerrar: () => void }) {
  const { k, tipo } = useLectura(), hojas = useMemo(() => hojasDelLibro(k, tipo), [k, tipo]);
  return <Tomo hojas={hojas} nombre="Libro de escritos" cerrar="Volver a la habitación" onCerrar={onCerrar} />;
}

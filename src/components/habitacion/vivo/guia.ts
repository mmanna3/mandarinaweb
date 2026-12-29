/** Lo que se puede tocar, en el orden en que conviene descubrirlo. `discos` son los del mueble; `mandarinas`, las del piso; `fotos`, las de la pared; `cuadro`, el de la mandarina en la biblioteca. */
export const ORDEN = ["letras", "tocadiscos", "bollos", "porro", "discos", "planta", "luz", "mandarinas", "mate", "fotos", "munecos", "cuadro"] as const;
export type Que = (typeof ORDEN)[number];
/** `costado`: las flechitas que dicen que hay más cuarto. */
export type Senal = Que | "costado";

/** Segundos: hasta la primera señal, y de que empieza una a que empieza la otra. */
export const ESPERA = 6, CADA = 5;
/** Cuánto dura cada una: el brillo y las flechitas. */
const BRILLO = 1.5, FLECHAS = 7;

/**
 * Qué se le señala a quien no toca nada. De a una cosa por vez, rotando siempre entre lo que todavía no usó.
 * Las flechitas van al final de la vuelta, o antes si ya tocó algo. No sabe nada de la página ni de three.js. `sabe` es lo que ya usó, también otro día.
 */
export function crearGuia(sabe: Set<string>) {
  let falta = ESPERA, toco = false, actual: { que: Senal; queda: number } | null = null;
  /** Cuántas veces se señaló cada cosa, y en qué turno fue la última. */
  const veces = new Map<Senal, number>(), ultima = new Map<Senal, number>(), van = (q: Senal) => veces.get(q) ?? 0, turno = (q: Senal) => ultima.get(q) ?? 0;
  let turnos = 0;
  return {
    actual: () => actual,
    /** Hizo algo: se vuelve a esperar. `algo`: tocó una cosa, y no la pared. */
    interrumpir(algo = false) { toco ||= algo; actual = null; falta = ESPERA; },
    aprendio(que: string) { if (actual?.que === que) actual = null; const nuevo = !sabe.has(que); sabe.add(que); return nuevo; },
    /** `seVe` dice qué está a la vista; "costado", si hay más cuarto. Devuelve si cambió algo. */
    paso(dt: number, seVe: (q: Senal) => boolean) {
      falta -= dt;
      if (actual) {
        if ((actual.queda -= dt) > 0) return false;
        actual = null;
        return true;
      }
      if (falta > 0) return false;
      const quedan = ([...ORDEN, "costado"] as Senal[]).filter((q) => !sabe.has(q) && seVe(q));
      if (!quedan.length) { falta = 1; return false; }
      const que = toco && !van("costado") && quedan.includes("costado") ? "costado" : quedan.reduce((a, b) => (turno(b) < turno(a) ? b : a));
      veces.set(que, van(que) + 1);
      ultima.set(que, ++turnos);
      actual = { que, queda: que === "costado" ? FLECHAS : BRILLO };
      falta = Math.max(CADA, actual.queda + 1);
      return true;
    },
  };
}

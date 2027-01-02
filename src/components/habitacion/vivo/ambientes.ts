import * as THREE from "three";

type Color = [number, number, number];
const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as Color;

/** Lo propio de algunas canciones, además de los colores. Las frutillas y el plato volador van en la ventana; la tele la pone la página (Pelicula.tsx). */
type Propio = "frutillas" | "ovni" | "fugaz" | "baila" | "tele";
export interface Ambiente { /** Lo que pinta la luz: blanco es la de siempre. */ luz: Color; /** El color que queda en el aire, hasta en lo más oscuro. */ aire: Color; /** El cielo: arriba, al medio y sobre los techos. */ cielo: [Color, Color, Color] | null; propio?: Propio }

const de = (luz: string, aire: string, cielo: string, propio?: Propio): Ambiente => ({ luz: hex(luz), aire: hex(aire), cielo: cielo.split(" ").map(hex) as [Color, Color, Color], propio });
const SIEMPRE: Ambiente = { luz: [1, 1, 1], aire: [0, 0, 0], cielo: null };

/** La luz y el cielo de cada canción. Lo claro u oscuro del cielo lo pone la hora del día: de acá sale solo el color. */
export const AMBIENTES: Record<string, Ambiente> = {
  "alien": de("#b4e4b8", "#03120a", "#0d3330 #1f7558 #a6e07c", "ovni"),
  "las-palabras": de("#b2cff0", "#030912", "#1a3b62 #3f749e #c9dde2"),
  "cheesecake": de("#ffdcd6", "#0e0508", "#6a4464 #c9838f #ffe2bc"),
  "cancion-para-desayunar": de("#ffecb8", "#0d0800", "#6396bd #f0bd8c #ffe5a4"),
  "recoleta": de("#f6b4a8", "#120205", "#4a1230 #97283e #ea8e5c"),
  "oda-en-mi-menor": de("#c6c5e2", "#060612", "#2c2b4c #605d80 #bcacba"),
  "epilogo": de("#f4b6da", "#10040e", "#481452 #aa3682 #f79c88"),
  "carita-de-hada": de("#dfeca4", "#060b00", "#264a24 #72984a #ece290"),
  "el-rap": de("#a2e0cf", "#00100e", "#08393f #127568 #74d6ae"),
  "ella-bailaba": de("#ffcf90", "#100700", "#4a2434 #b0602e #ffc368", "baila"),
  "la-forma-del-fondo": de("#b9dba4", "#040c03", "#143a22 #42834b #ccd88e"),
  "camilita": de("#e4c8f2", "#0a0512", "#3c2e6c #9069ae #f2bbc8"),
  "algun-domingo": de("#ffdcb0", "#0c0600", "#53789e #dcaa80 #ffd99e"),
  "frases-y-fresas": de("#ffbcc2", "#120309", "#56193f #c04462 #ffb292"),
  "temporada-de-frutillas": de("#ffb8ab", "#120302", "#5a1426 #c83e3e #ffab86", "frutillas"),
  "himno-de-nosotros": de("#b0c0f6", "#04061a", "#131a58 #3541a0 #aa94d6", "fugaz"),
  "cine": de("#8799a4", "#020709", "#0e2428 #24504f #76978a", "tele"),
};

/** Segundos que tarda el cuarto en pasar de una canción a otra. */
export const VIRA = 6;
const mezcla = (a: Color, b: Color, k: number) => a.map((x, i) => x + (b[i] - x) * k) as Color;
const suave = (k: number) => k * k * (3 - 2 * k);

/** Lleva el cuarto de a poco hacia el color de la canción que suena; sin música, vuelve al de siempre. */
export function crearAmbiente(u: { tono: { value: THREE.Vector3 }; aire: { value: THREE.Vector3 }; baila: { value: THREE.Vector4 } }) {
  const pinta = { /** Cuánto manda el color de la canción en el cielo, de 0 a 1. */ k: 0, cielo: AMBIENTES.alien.cielo! };
  let va = SIEMPRE, t = 1, de = { luz: va.luz, aire: va.aire, cielo: pinta.cielo, k: 0, baila: 0 };
  return {
    pinta,
    poner(cancion: string | null) {
      const nuevo = (cancion && AMBIENTES[cancion]) || SIEMPRE;
      if (nuevo === va) return;
      de = { luz: u.tono.value.toArray(), aire: u.aire.value.toArray(), cielo: pinta.cielo, k: pinta.k, baila: u.baila.value.w };
      va = nuevo; t = 0;
    },
    propio: () => va.propio,
    /** Devuelve si está cambiando. */
    paso(dt: number) {
      if (t >= 1) return false;
      t = Math.min(1, t + dt / VIRA);
      const s = suave(t);
      u.tono.value.fromArray(mezcla(de.luz, va.luz, s)); u.aire.value.fromArray(mezcla(de.aire, va.aire, s));
      // Si el cielo estaba en el de siempre, toma el color de entrada y lo que crece es cuánto se ve.
      const meta = va.cielo ?? de.cielo, desde = de.k ? de.cielo : meta;
      pinta.cielo = meta.map((c, i) => mezcla(desde[i], c, s)) as typeof pinta.cielo;
      pinta.k = de.k + (+!!va.cielo - de.k) * s;
      u.baila.value.w = de.baila + (+(va.propio === "baila") - de.baila) * s;
      return true;
    },
  };
}

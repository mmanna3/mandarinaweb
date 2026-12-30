import discosJson from "../../data/discos.json";

export interface Tema {
  /** Id de la pista en Spotify. */
  id: string;
  titulo: string;
  artista: string;
  /** Lo que dura el archivo de la web, en milésimas. */
  ms: number;
  /** El archivo, en public/musica (lo hace arte/musica-web.mjs). */
  audio: string;
  /** Id en YouTube Music. */
  youtube: string;
  /** Identifica la canción aunque tenga varias versiones; es el nombre del .txt de su letra. */
  cancion: string;
  /** El videoclip, si tiene. */
  video?: string;
}

export interface Disco {
  /** Id del álbum en Spotify; también es el nombre de la tapa en /public/tapas. */
  id: string;
  titulo: string;
  fecha: string;
  /** Color promedio del borde izquierdo de la tapa: el que "dobla" hacia el lomo. */
  borde: string;
  bordeTexto: string;
  fondo: string;
  temas: Tema[];
}

export interface Letra {
  cancion: string;
  titulo: string;
  fecha: string;
  /** Una lista de versos por estrofa. */
  estrofas: string[][];
  tema: Tema;
}

export const DISCOS = discosJson as Disco[];

const archivos = import.meta.glob<string>("../../data/letras/*.txt", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Las letras de las canciones publicadas, de la más nueva a la más vieja. El título es la primera línea del archivo. */
export const LETRAS: Letra[] = Object.entries(archivos)
  .flatMap(([ruta, texto]) => {
    const cancion = ruta.split("/").pop()!.replace(".txt", "");
    const disco = DISCOS.find((d) => d.temas.some((t) => t.cancion === cancion));
    if (!disco) return [];
    const [titulo, ...resto] = texto.trim().split("\n");
    const estrofas = resto
      .join("\n")
      .trim()
      .split(/\n\s*\n/)
      .map((e) => e.split("\n").map((v) => v.trim()));
    const tema = disco.temas.find((t) => t.cancion === cancion)!;
    return [{ cancion, titulo, fecha: disco.fecha, estrofas, tema }];
  })
  .sort((a, b) => b.fecha.localeCompare(a.fecha));

export const tieneLetra = (cancion: string) => LETRAS.some((l) => l.cancion === cancion);
export const tapa = (d: Disco) => `/tapas/${d.id}.jpg`;
/** La misma, en 360 puntos (`arte/tapas.mjs`): la que alcanza cuando se ve chica en un teléfono. */
export const tapaChica = (d: Disco) => `/tapas/chicas/${d.id}.webp`;
export const anio = (fecha: string) => fecha.slice(0, 4);
/** Segundos → "2:56". */
export const minutos = (seg: number) => { const s = Math.max(0, Math.round(seg)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

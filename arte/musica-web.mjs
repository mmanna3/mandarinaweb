// Hace las copias livianas de los másters (masters/, que no se sube) para que suenen en la web: public/musica/*.m4a.
// Recorta los silencios de las puntas, baja los temas más fuertes al volumen de los demás y los pasa a AAC.
// Necesita ffmpeg en una Mac (usa el codificador de Apple). Uso: node arte/musica-web.mjs
import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";

const correr = promisify(execFile), raiz = new URL("..", import.meta.url).pathname;
const DISCOS = `${raiz}src/data/discos.json`, SALIDA = `${raiz}public/musica/`;
/** Volumen al que quedan todos (LUFS). Solo se baja: subirlos aplastaría la mezcla. */
const VOLUMEN = -14;

/** Nombre en la web → [máster, ids de los temas de Spotify que son esa grabación]. */
const TEMAS = {
  "alien": ["Alien.mp3", "0LLwxEMCeF9CcLBBBHlJ4y"],
  "las-palabras": ["Las palabras.mp3", "5Y7T47H9y0LoovZpgusS8J"],
  "cheesecake": ["Cheesecake.wav", "7uX6anoWZF8CJzrsaUJGhr"],
  "cancion-para-desayunar-single": ["Canción para desayunar.mp3", "5AhoC5P737wtVwDU2dBkbr"],
  "recoleta-single": ["Mandarina Extrema - Recoleta.mp3", "6gDtO1AgtFul0s4832eGsI"],
  "oda-en-mi-menor-single": ["ODA EN MI MENOR.mp3", "2YXNUPl39k4AtmD3KIgnCS"],
  "epilogo": ["Mandarina Extrema - Epílogo.wav", "5o5nrNtWkMdhDKxAmGJtp5"],
  "carita-de-hada": ["carita-de-hada.mp3", "4OW5n0shGuKwxwxSY0ZS6l"],
  "el-rap": ["el-rap.mp3", "33FVC1GaFR2NEwqUqvWyxe"],
  "la-forma-del-fondo": ["disco/forma-del-fondo.mp3", "0x3A14vWNXZooqj6JUosCW"],
  "camilita": ["disco/camilita.mp3", "6Pwr1OmUODw96bzHcMvDP5"],
  "recoleta": ["disco/recoleta.mp3", "1MumpxJNaWfzWP7HCuKK5c"],
  "cancion-para-desayunar": ["disco/canción para desayunar.mp3", "0Fs2ZoQI33FNBLb0amhrB8"],
  "algun-domingo": ["disco/algún domingo.mp3", "5wgqfAtTgZ2IkCwfDW0RyA"],
  "ella-bailaba": ["disco/ella bailaba.mp3", "2tRzVTAlT1XN3XhGFzsS0c", "5GHOt8TZZeNbE1sdfVGPxp"],
  "oda-en-mi-menor": ["disco/oda en mi menor.mp3", "75eC59R2OduAYwdSTrqySt"],
  "frases-y-fresas": ["disco/frases y fresas.mp3", "4DZjukxjfBhhJpQI7Yy6wi"],
  "temporada-de-frutillas": ["Temporada de frutillas.wav", "4Brn29grRifb6or1xmiXpi"],
  "himno-de-nosotros": ["Himno-de-nosotros.mp3", "53UNp5BLZR8Ao5XVy0P62x"],
  "cine": ["Cine.mp3", "2iRsHo8vxIDb3xT43FBJxw"],
};

const dura = async (f) => +(await correr("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f])).stdout;

async function convertir([nombre, [master, ...ids]]) {
  const de = `${raiz}masters/${master}`, a = `${SALIDA}${nombre}.m4a`, total = await dura(de);
  const { stderr } = await correr("ffmpeg", ["-nostdin", "-hide_banner", "-i", de, "-vn", "-af", "silencedetect=n=-55dB:d=0.4,ebur128=peak=true", "-f", "null", "-"], { maxBuffer: 1e9 });
  const volumen = +stderr.match(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s)/)[1];
  const silencios = [...stderr.matchAll(/silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map((m) => [+m[1], +m[2]]);
  // Queda un respiro en cada punta.
  const primero = silencios.find(([x]) => x < 0.05), ultimo = silencios.findLast(([, y]) => y > total - 0.1);
  const desde = primero ? Math.max(0, primero[1] - 0.15) : 0, hasta = ultimo ? Math.min(total, ultimo[0] + 0.7) : total;
  const baja = Math.min(0, VOLUMEN - volumen);
  await correr("ffmpeg", ["-nostdin", "-y", "-v", "error", "-i", de, "-vn", "-map_metadata", "-1", "-map_chapters", "-1", "-af", `atrim=${desde}:${hasta},asetpts=PTS-STARTPTS,volume=${baja.toFixed(2)}dB`, "-c:a", "aac_at", "-b:a", "160k", "-movflags", "+faststart", a]);
  const ms = Math.round((await dura(a)) * 1000);
  console.log(nombre.padEnd(32), `${(ms / 1000).toFixed(1)} s (era ${total.toFixed(1)}, corta ${desde.toFixed(2)} y ${(total - hasta).toFixed(2)})`, `${baja.toFixed(1)} dB`, `${(statSync(a).size / 1e6).toFixed(1)} MB`);
  return ids.map((id) => [id, { audio: nombre, ms }]);
}

mkdirSync(SALIDA, { recursive: true });
const cola = Object.entries(TEMAS), datos = [];
await Promise.all(Array.from({ length: 5 }, async () => { for (let t; (t = cola.shift()); ) datos.push(...(await convertir(t))); }));

const porId = new Map(datos), discos = JSON.parse(readFileSync(DISCOS, "utf8"));
for (const t of discos.flatMap((d) => d.temas)) { if (!porId.has(t.id)) throw new Error(`Falta el audio de ${t.titulo}`); Object.assign(t, porId.get(t.id)); }
writeFileSync(DISCOS, `${JSON.stringify(discos, null, 2)}\n`);

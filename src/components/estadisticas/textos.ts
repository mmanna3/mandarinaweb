/** Cómo se dice cada dato. */
const paises = new Intl.DisplayNames("es", { type: "region" });
export const pais = (c: string) => { try { return /^[A-Z]{2}$/.test(c) ? (paises.of(c) ?? c) : ""; } catch { return c; } };
/** "AR|Buenos Aires|La Plata" → "La Plata, Buenos Aires". El país va solo si no es Argentina o no hay nada más fino. */
export function lugar(p: string, provincia: string, ciudad: string) {
  const fino = [ciudad, provincia].filter((x, i, a) => x && a.indexOf(x) === i);
  return [...fino, ...(p === "AR" && fino.length ? [] : [pais(p)])].filter(Boolean).join(", ") || "No se sabe";
}
export const duracion = (s: number) => (s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
export const NOMBRES: Record<string, Record<string, string>> = {
  tipo: { celular: "Celular", compu: "Compu", tableta: "Tableta" },
  cuarto: { anda: "Anduvo en 3D", foto: "Quedó la foto", cargando: "No llegó a cargar" },
  dura: { 0: "Menos de 1 min", 1: "De 1 a 5 min", 2: "De 5 a 15 min", 3: "Más de 15 min" },
};
const ZONA = "America/Argentina/Buenos_Aires";
/** El año se dice solo si no es este. */
const año = (ms: number) => new Date(ms).toLocaleDateString("es-AR", { timeZone: ZONA, year: "numeric" });
const conAño = (ms: number) => (año(ms) === año(Date.now()) ? undefined : "numeric");
export const momento = (ms: number) => new Date(ms).toLocaleString("es-AR", { timeZone: ZONA, day: "numeric", month: "short", year: conAño(ms), hour: "2-digit", minute: "2-digit", hour12: false });
/** "2027-12-29" → "29 dic"; un mes, "2027-12" → "dic 2027" */
export const fecha = (d: string) => {
  const mes = d.length === 7, t = Date.parse(`${mes ? `${d}-01` : d}T12:00Z`);
  return new Date(t).toLocaleDateString("es-AR", { timeZone: "UTC", day: mes ? undefined : "numeric", month: "short", year: mes ? "numeric" : conAño(t) });
};
/** "2027-12-29" → "29/12/2027": para lo que se guarda y se lee años después. */
export const entera = (d: string) => d.split("-").reverse().join("/");
/** Día y hora como los entiende una planilla. */
export const partes = (ms: number) => new Date(ms - 3 * 36e5).toISOString().slice(0, 19).split("T") as [string, string];
export const cuantas = (n: number, una: string, varias: string) => `${n.toLocaleString("es-AR")} ${n === 1 ? una : varias}`;

import type { Base, Lugar } from "./tipos";
import { aparato, dia, DIA, leerFalla, type Visita } from "./visita";

/** Se arma sola la primera vez. Para sumar una columna más adelante: un ALTER TABLE a mano, en la consola de D1, y acá. */
const ESQUEMA = [
  `CREATE TABLE IF NOT EXISTS visitantes (n INTEGER PRIMARY KEY AUTOINCREMENT, codigo TEXT NOT NULL UNIQUE, primera INTEGER NOT NULL, ultima INTEGER NOT NULL, veces INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS visitas (id TEXT PRIMARY KEY, visitante INTEGER NOT NULL, vez INTEGER NOT NULL, orden INTEGER NOT NULL, dia TEXT NOT NULL, empezo INTEGER NOT NULL,
    version TEXT NOT NULL, entro INTEGER NOT NULL, cuarto TEXT NOT NULL, nivel INTEGER NOT NULL, carga INTEGER, dura INTEGER NOT NULL, pantalla TEXT NOT NULL,
    tipo TEXT NOT NULL, sistema TEXT NOT NULL, navegador TEXT NOT NULL, pais TEXT NOT NULL, provincia TEXT NOT NULL, ciudad TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS visitas_dia ON visitas (dia)`,
  `CREATE INDEX IF NOT EXISTS visitas_visitante ON visitas (visitante)`,
  `CREATE TABLE IF NOT EXISTS fallas (visitante INTEGER NOT NULL, cuando INTEGER NOT NULL, que TEXT NOT NULL, aparato TEXT NOT NULL, version TEXT NOT NULL, PRIMARY KEY (visitante, cuando, que))`,
];
const armadas = new WeakMap<Base, Promise<unknown>>();
export function armar(b: Base) {
  let p = armadas.get(b);
  if (!p) armadas.set(b, (p = b.batch(ESQUEMA.map((s) => b.prepare(s))).catch((e) => { armadas.delete(b); throw e; })));
  return p;
}

const nuevoCodigo = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
export const esCodigo = (x: string | undefined): x is string => !!x && /^[0-9a-f]{32}$/.test(x);

/** Guarda la visita, o la pone al día. Devuelve el código de quien visita, para su cookie. */
export async function anotar(b: Base, v: Visita, quien: { codigo?: string; ua: string; lugar: Lugar }, ahora: number): Promise<string> {
  await armar(b);
  const a = aparato(quien.ua, v.tactil);
  // Si la visita ya está, manda ella: dos envíos seguidos pueden salir antes de que llegue la primera cookie.
  const ya = await b.prepare(`SELECT p.n, p.codigo FROM visitas v JOIN visitantes p ON p.n = v.visitante WHERE v.id = ?`).bind(v.id).first<{ n: number; codigo: string }>();
  let n = ya?.n;
  const codigo = ya?.codigo ?? (esCodigo(quien.codigo) ? quien.codigo : nuevoCodigo());
  const cambios = [];
  if (ya) cambios.push(
    b.prepare(`UPDATE visitas SET orden = ?, entro = ?, cuarto = ?, nivel = ?, carga = ?, dura = ? WHERE id = ? AND orden < ?`).bind(v.orden, +v.entro, v.cuarto, v.nivel, v.carga, v.dura, v.id, v.orden),
    b.prepare(`UPDATE visitantes SET ultima = ? WHERE n = ?`).bind(ahora, ya.n),
  );
  else {
    const p = (await b.prepare(`INSERT INTO visitantes (codigo, primera, ultima, veces) VALUES (?1, ?2, ?2, 1) ON CONFLICT (codigo) DO UPDATE SET ultima = ?2, veces = veces + 1 RETURNING n, veces`).bind(codigo, ahora).first<{ n: number; veces: number }>())!;
    n = p.n;
    cambios.push(b.prepare(`INSERT INTO visitas (id, visitante, vez, orden, dia, empezo, version, entro, cuarto, nivel, carga, dura, pantalla, tipo, sistema, navegador, pais, provincia, ciudad)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`)
      .bind(v.id, p.n, p.veces, v.orden, dia(ahora), ahora - v.dura * 1000, v.version, +v.entro, v.cuarto, v.nivel, v.carga, v.dura, v.pantalla, a.tipo, a.sistema, a.navegador, quien.lugar.pais, quien.lugar.provincia, quien.lugar.ciudad));
  }
  // El teléfono manda siempre sus últimas fallas: la que ya estaba no se repite.
  for (const f of v.fallas.map((t) => leerFalla(t, ahora))) if (f) cambios.push(b.prepare(`INSERT INTO fallas (visitante, cuando, que, aparato, version) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`).bind(n, f.cuando, f.que, `${a.sistema} · ${a.navegador}`, v.version));
  await b.batch(cambios);
  return codigo;
}

const LUGAR = `pais || '|' || provincia || '|' || ciudad`;
const DURA = `CASE WHEN dura < 60 THEN '0' WHEN dura < 300 THEN '1' WHEN dura < 900 THEN '2' ELSE '3' END`;
export interface Cuenta { dato: string; valor: string; cuenta: number }
export interface UnaVisita { visitante: number; vez: number; empezo: number; version: string; entro: number; cuarto: string; nivel: number; carga: number | null; dura: number; pantalla: string; tipo: string; sistema: string; navegador: string; pais: string; provincia: string; ciudad: string }
export interface Estadisticas {
  desde: string; hasta: string;
  resumen: { visitas: number; visitantes: number; vuelven: number; entraron: number; fallas: number; siempre: number };
  /** Por día ("2027-01-01"), o por mes ("2027-01") si son muchos. */
  dias: { dia: string; visitas: number; visitantes: number }[];
  cuentas: Cuenta[];
  fallas: { visitante: number; cuando: number; que: string; aparato: string; version: string }[];
  visitantes: { n: number; primera: number; ultima: number; veces: number; visitas: UnaVisita[] }[];
}
const LISTADOS = 60;
/** Con más días que estos, las barras van por mes: una por día no entraría en un celular. */
const POR_DIA = 120;

/** `cuantos` días, o desde la primera visita. */
export async function estadisticas(b: Base, cuantos: number | "siempre", ahora: number): Promise<Estadisticas> {
  await armar(b);
  const hasta = dia(ahora), desde = cuantos === "siempre" ? (await b.prepare(`SELECT MIN(dia) AS dia FROM visitas`).first<{ dia: string | null }>())?.dia ?? hasta : dia(ahora - (cuantos - 1) * DIA);
  const fechas = Array.from({ length: Math.round((Date.parse(hasta) - Date.parse(desde)) / DIA) + 1 }, (_, i) => new Date(Date.parse(desde) + i * DIA).toISOString().slice(0, 10));
  const corte = fechas.length > POR_DIA ? 7 : 10, en = (sql: string) => b.prepare(sql).bind(desde);
  const contar = (dato: string, valor: string) => `SELECT '${dato}' AS dato, ${valor} AS valor, COUNT(*) AS cuenta FROM visitas WHERE dia >= ?1 GROUP BY valor`;
  const ultimos = `SELECT visitante FROM visitas WHERE dia >= ?1 GROUP BY visitante ORDER BY MAX(empezo) DESC LIMIT ${LISTADOS}`;
  const [resumen, dias, cuentas, cuantas, fallas, personas, visitas] = (await b.batch<unknown>([
    en(`SELECT COUNT(*) AS visitas, COUNT(DISTINCT visitante) AS visitantes, COUNT(DISTINCT CASE WHEN dia > (SELECT date(primera / 1000 - 10800, 'unixepoch') FROM visitantes WHERE n = visitante) THEN visitante END) AS vuelven, COALESCE(SUM(entro), 0) AS entraron, (SELECT COUNT(*) FROM visitas) AS siempre FROM visitas WHERE dia >= ?1`),
    en(`SELECT substr(dia, 1, ${corte}) AS dia, COUNT(*) AS visitas, COUNT(DISTINCT visitante) AS visitantes FROM visitas WHERE dia >= ?1 GROUP BY 1`),
    en([contar("tipo", "tipo"), contar("sistema", "sistema"), contar("navegador", "navegador"), contar("cuarto", "cuarto"), contar("dura", DURA)].join(" UNION ALL ")),
    b.prepare(`SELECT COUNT(*) AS fallas FROM fallas WHERE cuando >= ?`).bind(Date.parse(`${desde}T03:00Z`)),
    b.prepare(`SELECT visitante, cuando, que, aparato, version FROM fallas WHERE cuando >= ? ORDER BY cuando DESC LIMIT ${LISTADOS}`).bind(Date.parse(`${desde}T03:00Z`)),
    en(`SELECT n, primera, ultima, veces FROM visitantes WHERE n IN (${ultimos}) ORDER BY ultima DESC`),
    en(`SELECT visitante, vez, empezo, version, entro, cuarto, nivel, carga, dura, pantalla, tipo, sistema, navegador, pais, provincia, ciudad FROM visitas WHERE dia >= ?1 AND visitante IN (${ultimos}) ORDER BY empezo DESC LIMIT 600`),
  ])).map((r) => r.results);
  // Aparte: una consulta de D1 no une más de cinco partes.
  const lugares = (await en(contar("lugar", LUGAR)).all<Cuenta>()).results;
  const porDia = new Map((dias as Estadisticas["dias"]).map((d) => [d.dia, d])), vistas = visitas as UnaVisita[];
  return {
    desde, hasta,
    resumen: { ...(resumen[0] as Omit<Estadisticas["resumen"], "fallas">), ...(cuantas[0] as { fallas: number }) },
    dias: [...new Set(fechas.map((d) => d.slice(0, corte)))].map((d) => porDia.get(d) ?? { dia: d, visitas: 0, visitantes: 0 }),
    cuentas: [...(cuentas as Cuenta[]), ...lugares], fallas: fallas as Estadisticas["fallas"],
    visitantes: (personas as Omit<Estadisticas["visitantes"][number], "visitas">[]).map((p) => ({ ...p, visitas: vistas.filter((v) => v.visitante === p.n) })),
  };
}

/** Todo lo guardado, de a tandas, para la planilla. `v` y `f`: hasta dónde se trajo de las visitas y de las fallas. */
export interface Tanda { visitas: (UnaVisita & { r: number })[]; fallas: (Estadisticas["fallas"][number] & { r: number })[]; sigue: { v: number; f: number } | null }
export async function tanda(b: Base, v: number, f: number, cuantas = 2000): Promise<Tanda> {
  await armar(b);
  const [visitas, fallas] = (await b.batch<unknown>([
    b.prepare(`SELECT rowid AS r, visitante, vez, empezo, version, entro, cuarto, nivel, carga, dura, pantalla, tipo, sistema, navegador, pais, provincia, ciudad FROM visitas WHERE rowid > ? ORDER BY rowid LIMIT ?`).bind(v, cuantas),
    b.prepare(`SELECT rowid AS r, visitante, cuando, que, aparato, version FROM fallas WHERE rowid > ? ORDER BY rowid LIMIT ?`).bind(f, cuantas),
  ])).map((x) => x.results) as [Tanda["visitas"], Tanda["fallas"]];
  return { visitas, fallas, sigue: visitas.length === cuantas || fallas.length === cuantas ? { v: visitas.at(-1)?.r ?? v, f: fallas.at(-1)?.r ?? f } : null };
}

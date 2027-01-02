/** Lo que se usa de Cloudflare, y nada más: sus tipos completos chocan con los del navegador. */
export interface Consulta { bind(...v: unknown[]): Consulta; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
export interface Base { prepare(sql: string): Consulta; batch<T>(c: Consulta[]): Promise<{ results: T[] }[]> }
interface Freno { limit(q: { key: string }): Promise<{ success: boolean }> }
export interface Entorno {
  ASSETS: { fetch(r: Request): Promise<Response> };
  BASE?: Base;
  FRENO_VISITAS?: Freno;
  FRENO_CLAVE?: Freno;
  /** La palabra para entrar a /estadisticas. Es un secreto de Cloudflare. */
  CLAVE?: string;
}
export interface Lugar { pais: string; provincia: string; ciudad: string }

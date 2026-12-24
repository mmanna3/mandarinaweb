/**
 * Los logros: cada uno da un gajo, y con todos se arma la mandarina.
 * Para sumar uno, agregalo acá y llamá a `gano(id)` cuando pase (ver README, "Gajos").
 * El contador y el tamaño de los gajos salen de cuántos haya en esta lista.
 */
export const LOGROS = [
  { id: "dia", nombre: "Estar despierto un día completo" },
  { id: "porros", nombre: "Fumar 3 porros" },
  { id: "pochi", nombre: "Hacer enojar a La Pochi" },
  { id: "mate", nombre: "Volcar el mate" },
] as const;
export type Logro = (typeof LOGROS)[number]["id"];

export const PORROS = 3;

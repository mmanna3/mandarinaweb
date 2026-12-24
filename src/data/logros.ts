/**
 * Los logros: cada uno da un gajo, y con todos se arma la mandarina.
 * Para sumar uno, agregalo acá y llamá a `gano(id)` cuando pase (ver README, "Gajos").
 * El contador y el tamaño de los gajos salen de cuántos haya en esta lista.
 */
export const LOGROS = [
  { id: "pochi", nombre: "Hacer enojar a La Pochi" },
  { id: "porros", nombre: "Fumar 2 porros" },
  { id: "dia", nombre: "Estar despierto un día completo" },
  { id: "mate", nombre: "Volcar el mate" },
  { id: "fuego", nombre: "Apagar el fuego con el mate" },
  { id: "cortinas", nombre: "Quemar las cortinas" },
  { id: "desayuno", nombre: "Escuchar Canción para desayunar" },
  { id: "sensei", nombre: "Tocar El Sensei" },
  { id: "serpiente", nombre: "Cortar las cabezas de la serpiente" },
] as const;
export type Logro = (typeof LOGROS)[number]["id"];

export const PORROS = 2;
/** Cuánta tela hay que quemar, de 0 a 1. */
export const CORTINAS = 0.6;

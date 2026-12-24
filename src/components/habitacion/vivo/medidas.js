/** Medidas compartidas entre la escena que dibuja el fondo (arte/) y lo que se mueve en la web. En metros. */
export const CAM = { fov: 36, pos: [-0.35, 2.15, 6.05], mira: [-0.1, 1.02, 0], cerca: 0.1, lejos: 30 };
export const CUARTO = { izq: -2.75, der: 2.6, alto: 3 };
export const BIB = { x: 2.02, z: 0.03, ancho: 1.0, alto: 2.12, fondo: 0.32, filas: 5, base: 0.087, paso: 0.404 };
/** Ancho ocupado a la derecha de cada estante (de abajo hacia arriba): cámara vieja y portarretrato. */
export const OCUPADO = [0, 0.2, 0, 0.32, 0];
/** Frascos entre los libros: `antesDe` es el libro que queda a su derecha; `x` es relativo al centro de la biblioteca;
 * `vista` es su parte de la imagen, que además se dibuja 8 veces más grande para cuando se los mira de cerca. */
export const FRASCOS = [
  { cepa: 'limon', estante: 1, antesDe: 'cartero', x: -0.172, r: 0.057, alto: 0.238, vista: [0.764, 0.572, 0.032, 0.078] },
  { cepa: 'violeta', estante: 0, antesDe: 'jobs', x: -0.126, r: 0.076, alto: 0.262, vista: [0.763, 0.661, 0.0385, 0.087] },
];
export const CENICERO = { x: 0.62, z: 1.87, r: 0.088 };
export const VENTANA = { x: -1.5, barral: 2.5, z: 0.2, piso: 0.05, afuera: 1.24, abierta: 0.8 };
export const SILLON = { x: -1.42, z: 0.34, ancho: 1.95, fondo: 0.86, asiento: 0.46, respaldo: 0.88, brazo: 0.63 };
export const MUEBLE = { x: 0.62, z: 0.06, ancho: 1.72, alto: 0.93, fondo: 0.44 };
export const TELE = { x: -2.08, z: 1.52, giro: 0.42 };
/** La planta va arriba de la biblioteca. */
export const FICUS = { x: 2.27, y: 2.12, z: 0.18, escala: 0.46 };
/** Teclado: `alto` es la cara de las teclas; `zTeclas`, el centro de las blancas hacia quien toca. */
export const TECLADO = { x: 2.3, z: 1.37, giro: -Math.PI / 2 + 0.12, largo: 0.98, alto: 0.78, blancas: 29, zTeclas: 0.078, largoBlanca: 0.135, largoNegra: 0.085 };
/** El mate, donde antes estaba la taza. */
export const MATE = { x: -1.05, z: 1.36 };
/** Dónde se echa Pochi en el sillón. */
export const POCHI = { x: -1.13, y: 0.47, z: 0.98, giro: 0.12 };
export const MONSTERA = { x: -0.2, z: 0.72 };
/** Los vidrios: ancho total, altura de abajo, del travesaño y de arriba. */
export const VIDRIOS = { ancho: 2.06, abajo: 0.1, medio: 1.92, arriba: 2.4 };
export const GUITARRA = { x: 2.6 - 0.04, y: 1.72, z: 0.82, giro: -Math.PI / 2, escala: 1.12 };
/** Parte de la imagen (en fracciones: x, y, ancho, alto) que además se dibuja al doble, para cuando la vista se acerca a la biblioteca. */
export const DETALLE = [0.56, 0.12, 0.44, 0.74];
/** Mapa de profundidad: 1/distancia entre estos dos valores, en 13 bits. */
export const PROF = { min: 1 / 8, max: 1 / 2.5 };
/** Grilla con la luz que llega a cada punto del cuarto, en seis direcciones. */
export const LUZ = { n: [46, 24, 28], min: [-2.72, 0.03, 0.03], max: [2.57, 2.7, 3.0], tope: 4 };
/** Grilla de lo que se puede quemar: celdas de 5 cm desde el rincón izquierdo del fondo. */
export const QUEMA = { n: [107, 30, 48], celda: 0.05, min: [-2.75, 0, 0] };

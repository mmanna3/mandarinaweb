/** Medidas compartidas entre la escena que dibuja el fondo (arte/) y lo que se mueve en la web. En metros. */
export const CAM = { fov: 36, pos: [-0.35, 2.15, 6.05], mira: [-0.1, 1.02, 0], cerca: 0.1, lejos: 30 };
export const CUARTO = { izq: -2.75, der: 2.6, alto: 3 };
export const BIB = { x: 2.02, z: 0.03, ancho: 1.0, alto: 2.12, fondo: 0.32, filas: 5, base: 0.087, paso: 0.404 };
/** Ancho ocupado a la derecha de cada estante (de abajo hacia arriba): cámara vieja y portarretrato. */
export const OCUPADO = [0, 0.2, 0, 0.32, 0];
export const VENTANA = { x: -1.5, barral: 2.5, z: 0.2, piso: 0.05, afuera: 1.24, abierta: 0.8 };
export const SILLON = { x: -1.42, z: 0.34, ancho: 1.95, fondo: 0.86, asiento: 0.46, respaldo: 0.88, brazo: 0.63 };
export const MUEBLE = { x: 0.62, z: 0.06, ancho: 1.72, alto: 0.93, fondo: 0.44 };
export const TELE = { x: -2.08, z: 1.52, giro: 0.42 };
export const FICUS = { x: 2.3, z: 1.12 };
export const MONSTERA = { x: -0.2, z: 0.72 };
export const GUITARRA = { x: 2.6 - 0.04, y: 1.72, z: 0.82, giro: -Math.PI / 2, escala: 1.12 };
/** Parte de la imagen (en fracciones: x, y, ancho, alto) que además se dibuja al doble, para cuando la vista se acerca a la biblioteca. */
export const DETALLE = [0.56, 0.12, 0.44, 0.74];
/** Mapa de profundidad: 1/distancia entre estos dos valores, en 13 bits. */
export const PROF = { min: 1 / 8, max: 1 / 2.5 };
/** Grilla con la luz que llega a cada punto del cuarto, en seis direcciones. */
export const LUZ = { n: [46, 24, 28], min: [-2.72, 0.03, 0.03], max: [2.57, 2.7, 3.0], tope: 4 };

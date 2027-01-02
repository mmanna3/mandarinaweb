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
/** En la punta de atrás de la alfombra, adentro de lo que se ve con el teléfono parado. */
export const CENICERO = { x: 1.0, z: 0.87, r: 0.088 };
/** El cuaderno abierto de las letras, en el piso: el centro, su giro y su escala. */
export const CUADERNO = { x: 0.37, z: 1.68, giro: 0.07, escala: 1.42 };
/** La montaña de bollos de papel, entre la maceta y el cenicero: el centro de cada uno. El primero es el de arriba de todo; el último rodó un poco. */
export const BOLLOS = [[0.36, 0.152, 0.94], [0.3, 0.068, 0.905], [0.415, 0.068, 0.9], [0.36, 0.068, 1.005], [0.53, 0.068, 0.985]];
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
/** Lo pintado del cuadro de Los Beatles (el marco está en el fondo), apenas adelante para poder moverlo. */
export const BEATLES = { x: 0.08, y: 1.87, z: 0.066, giro: -0.012, lado: 0.497 };
/** La mandarina grande que se pela con los gajos, en la alfombra. `r`: radio de la fruta. */
export const MANDARINON = { x: -0.1, z: 1.13, r: 0.145 };
/** Dónde se echa Pochi en el sillón. */
export const POCHI = { x: -1.13, y: 0.47, z: 0.98, giro: 0.12 };
export const MONSTERA = { x: -0.2, z: 0.72 };
/** Las hojas que se arrancan: hacia dónde salen, cuánto se abren, a qué altura, largo, giro propio y color. */
export const HOJAS = [[-0.9, 0.2, 0.5, 0.27, 0.356, 0.088, 0], [0.3, 0.17, 0.36, 0.27, 0.172, -0.063, 0], [0.75, 0.2, 0.52, 0.25, 0.398, -0.152, 3], [-0.2, 0.08, 0.68, 0.27, 0.463, 0.056, 1], [-2.6, 0.12, 0.66, 0.22, 0.266, 0.19, 1], [-1.9, 0.16, 0.68, 0.22, 0.464, 0.004, 2], [0.35, 0.17, 0.2, 0.22, 0.228, 0.004, 1], [-0.55, 0.2, 0.22, 0.23, 0.201, -0.128, 3]];
export const VERDES = ['#4d5e23', '#5f6d2b', '#3d4f20', '#6f7a34'];
export const LAMPARA = { x: 1.29, y: 0.95, z: 0.26, r: 0.135, alto: 0.17 };
/** El estante de los muñecos: la altura de la tabla y su centro, sobre la pared izquierda. */
export const REPISA = { y: 1.62, z: 1.02, escala: 1.12 };
/** Qué va dónde sobre esa tabla (ver munecos.ts). Van en diagonal, mirando a cámara: así se ven todos aunque el estante esté de costado. */
export const LUGARES_ESTANTE = {
  guillotina: [0.13, 0.2, -1.1], bolsa: [0.39, 0.25, -1.1],
  sitio: { leon: [0.3, 0.12, -0.9], gato: [-0.13, 0.13, -1], pato: [-0.37, 0.09, -0.9] },
  caida: { leon: [0.05, 0.31, -1.6], gato: [-0.13, 0.27, -0.6], pato: [-0.3, 0.2, -1.6] },
};
/** El tocadiscos: dónde está su origen y su escala; lo demás, en sus propias medidas (sin escalar). El disco y el brazo se mueven en la web
 * (tocadiscos.ts). `vista` es su parte de la imagen, que además se dibuja `aumento` veces más grande para cuando se lo mira de cerca. */
export const TOCADISCOS = { x: MUEBLE.x - 0.51, y: MUEBLE.alto + 0.02, z: MUEBLE.z + 0.235, escala: 1.34, disco: [-0.06, 0.111, 0], radio: 0.151, eje: [0.185, 0.15, -0.115], brazo: 0.242, vista: [0.44, 0.4, 0.2, 0.2], aumento: 4 };
/** El celular, acostado arriba del mueble entre el tocadiscos y las mandarinas, con la pantalla para arriba. */
export const CELULAR = { x: 0.72, y: 0.95, z: 0.36, giro: 0.8, ancho: 0.115, alto: 0.235, grosor: 0.014 };
/** El portarretrato de la mandarina, en la biblioteca. */
export const PORTA = { x: 2.02 + 0.315, y: 0.087 + 3 * 0.404 + 0.107, z: 0.03 + 0.22, giro: [-0.1, -0.12, 0] };
/** Los vidrios: ancho total, altura de abajo, del travesaño y de arriba. */
export const VIDRIOS = { ancho: 2.06, abajo: 0.1, medio: 1.92, arriba: 2.4 };
/** Fotitos de la pared: lugar, giro y recorte cuadrado (x, y, lado, en fracciones del ancho). */
export const FOTOS = [
  { id: 'sesion', x: 0, y: 1.38, giro: -0.08, corte: [0.36, 0.02, 0.36] },
  { id: 'masalla', x: 0.17, y: 1.35, giro: 0.06, corte: [0.45, 0.03, 0.5] },
  { id: 'desayuno', x: 0.34, y: 1.39, giro: -0.04, corte: [0.14, 0.05, 0.6] },
];
export const GUITARRA = { x: 2.6 - 0.04, y: 1.72, z: 0.82, giro: -Math.PI / 2, escala: 1.12 };
/** Parte de la imagen (en fracciones: x, y, ancho, alto) que además se dibuja al doble, para cuando la vista se acerca a la biblioteca. */
export const DETALLE = [0.56, 0.12, 0.44, 0.74];
/** Mapa de profundidad: 1/distancia entre estos dos valores, en 13 bits. */
export const PROF = { min: 1 / 8, max: 1 / 2.5 };
/** Grilla con la luz que llega a cada punto del cuarto, en seis direcciones. */
export const LUZ = { n: [46, 24, 28], min: [-2.72, 0.03, 0.03], max: [2.57, 2.7, 3.0], tope: 4 };
/** Grilla de lo que se puede quemar: celdas de 5 cm desde el rincón izquierdo del fondo. */
export const QUEMA = { n: [107, 46, 48], celda: 0.05, min: [-2.75, 0, 0] };
/** Las estrellas que titilan en el cielo de la ventana: lugar (en una imagen de 1440 × 810) y tamaño. */
export const ESTRELLAS = [
  [246, 146, 4], [249, 207, 5], [321, 172, 3.5], [322, 199, 4.5], [335, 143, 5.5], [372, 178, 4], [391, 141, 6.5], [418, 203, 3.5], [441, 160, 5], [470, 190, 4], [474, 134, 3.5], [516, 174, 6], [548, 146, 4], [574, 197, 5], [612, 158, 4],
  [252, 262, 5], [284, 240, 3.5], [306, 292, 4], [331, 251, 6], [369, 244, 4.5], [394, 283, 3.5], [427, 247, 6], [452, 291, 4], [481, 256, 4], [521, 238, 4.5], [578, 236, 5.5], [604, 291, 3.5],
];

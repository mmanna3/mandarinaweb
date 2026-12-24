import * as THREE from "three";
import { esculpir, fundir, huevo, pata } from "./pochi";
import { juntar, pintar, tubo, type Punto } from "./piezas";

/** Los muñecos del estante y su guillotina, en metros. Los usan el cuarto (cuarto.ts) y el primer plano (guillotina.ts). */
export type Quien = "leon" | "gato" | "pato";
/** En este orden pasan por la guillotina. */
export const TURNO: Quien[] = ["leon", "gato", "pato"];
export const ESTANTE = { largo: 1.0, fondo: 0.36, grueso: 0.028 };
/** Hoja arriba, hoja abajo, y dónde queda el cuello. */
export const HOJA = { arriba: 0.272, abajo: 0.128 };

const C = {
  tabla: "#8a5430", canto: "#6f4024", fierro: "#4a3a2a", poste: "#9c6434", posteOscuro: "#70421f", acero: "#b9ae92", filo: "#e6dcc0", soga: "#cda868",
  relleno: "#f0e2bf", ojo: "#17100c", brillo: "#fff6dc", crema: "#ecd6a4",
  leon: "#cf9240", melena: "#8e4a1e", melena2: "#a85e28", camisa: "#a5452a", gato: "#c27433", raya: "#7f431c", chaleco: "#4d5a4c", moño: "#a5452a",
  pato: "#5f7d5a", patoClaro: "#8fa271", pico: "#cf7a2c", saco: "#6a3323", corbata: "#d1a545", vidrio: "#b87a22", etiqueta: "#ecd6a4", bolsa: "#b79a62", plata: "#75854f",
};
const bola = (c: Punto, r: Punto, color: string | ((p: THREE.Vector3) => string), n = 18) => pintar(new THREE.SphereGeometry(1, n, Math.round(n * 0.7)).scale(...r).translate(...c), color);
const caja = (c: Punto, m: Punto, color: string) => pintar(new THREE.BoxGeometry(...m).translate(...c), color);
const hilo = (ps: Punto[], r: number, color: string, n = 10) => pintar(tubo(ps, r, n, 6), color);
const lados = [-1, 1] as const;

/** Los ojos de botón; sin cabeza en su lugar, dos cruces cosidas. */
const ojos = (x: number, y: number, z: number, r: number, muerta: boolean) => lados.flatMap((s) => muerta
  ? lados.map((k) => pintar(new THREE.BoxGeometry(r * 2.7, r * 0.6, 0.004).rotateZ(k * 0.78).rotateY(s * 0.3).translate(s * x, y, z + 0.004), C.ojo))
  : [bola([s * x, y, z], [r, r * 1.12, r * 0.65], C.ojo, 16), bola([s * x + r * 0.32, y + r * 0.42, z + r * 0.56], [r * 0.3, r * 0.3, r * 0.2], C.brillo, 8)]);
/** El cuello, y el relleno que asoma si está cortado. */
const cuello = (color: string, muerta: boolean) => muerta ? [-0.012, 0.012, 0].map((x, i) => bola([x, -0.001 - i * 0.004, i * 0.006 - 0.004], [0.017, 0.013, 0.016], C.relleno, 10)) : [pintar(new THREE.CylinderGeometry(0.023, 0.024, 0.03, 14).translate(0, 0.002, -0.008), color)];

/** Las cabezas nacen en el cuello y miran hacia +z. */
const cabezas: Record<Quien, (muerta: boolean) => THREE.BufferGeometry[]> = {
  leon: (m) => [
    ...Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * 6.283; return pintar(new THREE.SphereGeometry(1, 12, 9).scale(0.031, 0.02, 0.022).rotateZ(a).translate(Math.cos(a) * 0.055, 0.06 + Math.sin(a) * 0.052, -0.008), i % 2 ? C.melena : C.melena2); }),
    ...Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 6.283 + 0.2; return pintar(new THREE.SphereGeometry(1, 12, 9).scale(0.029, 0.021, 0.024).rotateZ(a).translate(Math.cos(a) * 0.04, 0.06 + Math.sin(a) * 0.038, -0.03), i % 2 ? C.melena2 : C.melena); }),
    bola([0, 0.06, -0.022], [0.045, 0.043, 0.035], C.melena),
    pintar(esculpir(fundir(0.018, huevo([0, 0.058, 0.004], [0.047, 0.043, 0.035]), huevo([0.014, 0.043, 0.03], [0.019, 0.016, 0.016]), huevo([-0.014, 0.043, 0.03], [0.019, 0.016, 0.016])), [0, 0.054, 0.006], () => false, 44, 30), (p) => (Math.hypot(p.x / 0.03, (p.y - 0.042) / 0.018) < 1 && p.z > 0.025 ? C.crema : C.leon)),
    ...lados.flatMap((s) => [bola([s * 0.043, 0.095, 0.004], [0.017, 0.017, 0.009], C.leon), bola([s * 0.043, 0.095, 0.01], [0.01, 0.01, 0.006], C.crema)]),
    bola([0, 0.054, 0.044], [0.0095, 0.0065, 0.006], "#4a2413"), hilo([[-0.013, 0.036, 0.0445], [-0.006, 0.033, 0.047], [0, 0.038, 0.047], [0.006, 0.033, 0.047], [0.013, 0.036, 0.0445]], 0.0013, C.ojo),
    ...ojos(0.021, 0.068, 0.0365, 0.0078, m), ...cuello(C.leon, m),
  ],
  gato: (m) => [
    pintar(esculpir(fundir(0.02, huevo([0, 0.058, 0], [0.063, 0.05, 0.046]), huevo([0.028, 0.045, 0.016], [0.03, 0.027, 0.03]), huevo([-0.028, 0.045, 0.016], [0.03, 0.027, 0.03])), [0, 0.054, 0], () => false, 60, 40), (p) => {
      if (Math.hypot(p.x / 0.032, (p.y - 0.038) / 0.017) < 1 && p.z > 0.02) return C.crema;
      const raya = (p.y > 0.078 && Math.abs(Math.abs(p.x) - 0.017) < 0.0045) || (p.y > 0.074 && Math.abs(p.x) < 0.004) || (Math.abs(p.x) > 0.045 && Math.abs(Math.sin(p.y * 210)) > 0.8);
      return raya ? C.raya : C.gato;
    }),
    ...lados.flatMap((s) => [pintar(new THREE.ConeGeometry(0.023, 0.044, 16, 4).scale(1, 1, 0.5).rotateZ(-s * 0.32).translate(s * 0.043, 0.112, -0.002), C.gato), pintar(new THREE.ConeGeometry(0.014, 0.029, 12, 2).scale(1, 1, 0.4).rotateZ(-s * 0.32).translate(s * 0.0425, 0.109, 0.0075), C.crema)]),
    bola([0, 0.05, 0.0475], [0.0062, 0.0045, 0.004], "#7c3323"), hilo([[-0.012, 0.037, 0.0465], [-0.006, 0.034, 0.048], [0, 0.041, 0.0485], [0.006, 0.034, 0.048], [0.012, 0.037, 0.0465]], 0.0012, C.ojo),
    ...lados.flatMap((s) => [0, 1].map((k) => hilo([[s * 0.03, 0.041 - k * 0.007, 0.043], [s * 0.052, 0.043 - k * 0.011, 0.042], [s * 0.074, 0.044 - k * 0.016, 0.034]], 0.0007, C.crema, 6))),
    ...ojos(0.025, 0.064, 0.0425, 0.0085, m), ...cuello(C.gato, m),
  ],
  pato: (m) => [
    pintar(esculpir(fundir(0.02, huevo([0, 0.06, 0], [0.048, 0.05, 0.045]), huevo([0, 0.04, 0.012], [0.042, 0.03, 0.036])), [0, 0.055, 0], () => false, 46, 32), (p) => (p.z > 0.018 && p.y < 0.052 ? C.patoClaro : C.pato)),
    ...[-0.3, 0.1, 0.5].map((a, i) => pintar(new THREE.ConeGeometry(0.008, 0.036, 8).rotateZ(-a).translate(a * 0.03, 0.118 - Math.abs(i - 1) * 0.003, -0.006), C.pato)),
    pintar(new THREE.SphereGeometry(1, 22, 12).scale(0.027, 0.0095, 0.03).rotateX(0.12).translate(0, 0.05, 0.052), C.pico), pintar(new THREE.SphereGeometry(1, 20, 10).scale(0.021, 0.006, 0.022).rotateX(0.32).translate(0, 0.036, 0.046), "#a75a1f"),
    ...lados.map((s) => bola([s * 0.008, 0.0575, 0.066], [0.0022, 0.0014, 0.002], "#6b3512", 8)),
    ...ojos(0.022, 0.075, 0.0375, 0.0078, m), ...cuello(C.pato, m),
  ],
};

/** Los cuerpos, sentados: apoyan en y = 0 y el cuello queda en y = CUELLO. */
export const CUELLO = 0.128;
const cuerpo = (piel: string, ropa: string, extra: THREE.BufferGeometry[], pie: string, brazos: number[] = [-1, 1]) => [
  pintar(esculpir(fundir(0.02, huevo([0, 0.058, 0], [0.048, 0.056, 0.04]), huevo([0, 0.1, -0.002], [0.034, 0.03, 0.028])), [0, 0.062, 0], () => false, 46, 32), (p) => (p.y < 0.034 ? piel : ropa)),
  ...lados.flatMap((s) => [
    pintar(esculpir(pata([s * 0.027, 0.024, 0.02], [s * 0.043, 0.021, 0.084], 0.021, 0.018), [s * 0.035, 0.022, 0.05], () => false, 26, 18), piel),
    bola([s * 0.044, 0.026, 0.09], [0.021, 0.025, 0.013], pie), bola([s * 0.044, 0.022, 0.102], [0.009, 0.009, 0.0035], C.crema, 10), ...[-1, 0, 1].map((k) => bola([s * 0.044 + k * 0.01, 0.039 - Math.abs(k) * 0.003, 0.1], [0.0042, 0.0042, 0.003], C.crema, 8)),
  ]),
  ...brazos.flatMap((s) => [pintar(esculpir(pata([s * 0.036, 0.1, 0], [s * 0.062, 0.05, 0.03], 0.017, 0.0145), [s * 0.05, 0.075, 0.015], () => false, 26, 18), ropa), bola([s * 0.064, 0.042, 0.035], [0.017, 0.016, 0.017], pie, 14)]),
  ...extra,
];
const boton = (y: number, z: number, color: string) => bola([0, y, z], [0.0038, 0.0038, 0.002], color, 8);
const cuerpos: Record<Quien, () => THREE.BufferGeometry[]> = {
  leon: () => cuerpo(C.leon, C.camisa, [boton(0.088, 0.036, C.corbata), boton(0.068, 0.0415, C.corbata), boton(0.048, 0.041, C.corbata)], C.leon),
  gato: () => cuerpo(C.gato, C.chaleco, [...lados.map((s) => pintar(new THREE.ConeGeometry(0.0095, 0.021, 10).scale(1, 1, 0.6).rotateZ(s * 1.571).translate(s * 0.0105, 0.107, 0.031), C.moño)), bola([0, 0.107, 0.033], [0.0045, 0.0045, 0.004], C.moño, 8), boton(0.08, 0.039, C.crema), boton(0.06, 0.0415, C.crema)], C.gato),
  pato: () => cuerpo(C.pico, C.saco, [pintar(new THREE.SphereGeometry(1, 14, 10).scale(0.015, 0.032, 0.006).translate(0, 0.082, 0.0345), C.crema), pintar(new THREE.SphereGeometry(1, 10, 8).scale(0.0055, 0.024, 0.004).translate(0, 0.082, 0.0405), C.corbata)], C.pico, [1]),
};
/** El brazo del pato con la botella de whisky. Nace en el hombro, para poder empinarla. */
export const HOMBRO: Punto = [-0.036, 0.1, 0];
const brazoPato = () => {
  const b = new THREE.LatheGeometry([[0, 0], [0.0165, 0], [0.018, 0.003], [0.018, 0.0125], [0.0181, 0.013], [0.0181, 0.0345], [0.018, 0.035], [0.018, 0.042], [0.0145, 0.052], [0.0068, 0.06], [0.0062, 0.077], [0, 0.077]].map(([x, y]) => new THREE.Vector2(x, y)), 22);
  const botella = [pintar(b, (p) => (p.y > 0.0128 && p.y < 0.0348 ? C.etiqueta : C.vidrio)), pintar(new THREE.CylinderGeometry(0.0076, 0.0076, 0.011, 14).translate(0, 0.079, 0), "#2a1a10"), pintar(new THREE.CylinderGeometry(0.0184, 0.0184, 0.0035, 22, 1, true).translate(0, 0.029, 0), C.camisa), pintar(new THREE.CylinderGeometry(0.0184, 0.0184, 0.0018, 22, 1, true).translate(0, 0.0185, 0), C.camisa)];
  for (const g of botella) g.rotateX(0.12).translate(-0.03, -0.062, 0.062);
  return [pintar(esculpir(pata([0, 0, 0], [-0.026, -0.04, 0.034], 0.017, 0.0145), [-0.013, -0.02, 0.017], () => false, 26, 18), C.saco), bola([-0.029, -0.046, 0.045], [0.016, 0.015, 0.016], C.patoClaro, 14), ...botella];
};
const muñon = () => [[-0.012, 0, 0.004], [0.012, 0.002, 0], [0, 0.007, -0.006], [0.002, 0.009, 0.008]].map(([x, y, z]) => bola([x, CUELLO - 0.004 + y, z], [0.016, 0.014, 0.015], C.relleno, 10));

const guillotina = () => {
  const muesca = new THREE.Shape(); muesca.moveTo(-0.078, 0).lineTo(0.078, 0).lineTo(0.078, 0.122).lineTo(0.03, 0.122).absarc(0, 0.122, 0.03, 0, Math.PI, true).lineTo(-0.078, 0.122).lineTo(-0.078, 0);
  return [
    caja([0, 0.009, -0.03], [0.235, 0.018, 0.17], C.posteOscuro), caja([0, 0.032, -0.105], [0.09, 0.02, 0.1], C.poste),
    ...lados.flatMap((s) => [caja([s * 0.09, 0.19, 0], [0.024, 0.35, 0.034], C.poste), caja([s * 0.0765, 0.19, 0], [0.004, 0.33, 0.01], C.posteOscuro), pintar(new THREE.BoxGeometry(0.016, 0.1, 0.014).rotateX(0.62).translate(s * 0.09, 0.052, -0.05), C.posteOscuro)]),
    caja([0, 0.372, 0], [0.226, 0.03, 0.046], C.poste), caja([0, 0.392, 0], [0.09, 0.012, 0.036], C.posteOscuro), ...lados.map((s) => bola([s * 0.09, 0.372, 0.024], [0.0055, 0.0055, 0.003], C.acero, 8)),
    pintar(new THREE.ExtrudeGeometry(muesca, { depth: 0.014, bevelEnabled: false, curveSegments: 20 }).translate(0, 0.012, 0.006), C.poste),
    hilo([[0.086, 0.388, 0.02], [0.112, 0.36, 0.022], [0.108, 0.24, 0.02], [0.113, 0.12, 0.022], [0.106, 0.05, 0.02]], 0.0028, C.soga, 20),
  ];
};
const hoja = () => {
  const f = new THREE.Shape(); f.moveTo(-0.073, 0.022).lineTo(0.073, 0).lineTo(0.073, 0.062).lineTo(-0.073, 0.062).lineTo(-0.073, 0.022);
  return [pintar(new THREE.ExtrudeGeometry(f, { depth: 0.005, bevelEnabled: false }).translate(0, 0, -0.0025), (p) => (p.y < 0.03 - (p.x + 0.073) * 0.15 ? C.filo : C.acero)), caja([0, 0.07, 0], [0.148, 0.02, 0.018], C.posteOscuro), hilo([[0, 0.078, 0], [0, 0.088, 0]], 0.0035, C.soga, 2)];
};
const bolsa = () => [
  pintar(esculpir(fundir(0.03, huevo([0, 0.055, 0], [0.062, 0.056, 0.052]), huevo([0, 0.105, 0], [0.026, 0.03, 0.024])), [0, 0.06, 0], () => false, 40, 28), C.bolsa),
  pintar(new THREE.CylinderGeometry(0.033, 0.017, 0.028, 16, 1, true).translate(0, 0.146, 0), C.bolsa), pintar(new THREE.TorusGeometry(0.02, 0.0045, 8, 20).rotateX(1.571).translate(0, 0.13, 0), C.camisa),
  ...[-0.35, 0, 0.4].map((a, i) => pintar(new THREE.BoxGeometry(0.028, 0.046, 0.002).rotateZ(-a).translate(a * 0.035, 0.165, (i - 1) * 0.007), i === 1 ? "#8d9a62" : C.plata)),
  hilo([[0.017, 0.073, 0.052], [0, 0.08, 0.0535], [-0.016, 0.071, 0.052], [0, 0.057, 0.0545], [0.016, 0.043, 0.0525], [0, 0.034, 0.052], [-0.017, 0.041, 0.051]], 0.0032, C.ojo, 26), hilo([[0, 0.09, 0.0505], [0, 0.057, 0.0555], [0, 0.024, 0.0475]], 0.0026, C.ojo, 10),
];
const estante = () => [
  caja([0, -ESTANTE.grueso / 2, ESTANTE.fondo / 2], [ESTANTE.largo, ESTANTE.grueso, ESTANTE.fondo], C.tabla), caja([0, -ESTANTE.grueso / 2, ESTANTE.fondo + 0.002], [ESTANTE.largo + 0.004, ESTANTE.grueso + 0.004, 0.006], C.canto),
  ...lados.flatMap((s) => { const x = s * ESTANTE.largo * 0.36; return [caja([x, -0.13, 0.008], [0.022, 0.22, 0.014], C.fierro), caja([x, -0.036, 0.13], [0.022, 0.014, 0.25], C.fierro), pintar(new THREE.BoxGeometry(0.016, 0.3, 0.012).rotateX(0.84).translate(x, -0.13, 0.115), C.fierro)]; }),
];

/** Dónde va cada cosa sobre la tabla: x a lo largo, z hacia afuera de la pared, y para dónde mira. */
export interface Lugares { guillotina: number[]; bolsa: number[]; sitio: Record<Quien, number[]>; caida: Record<Quien, number[]> }
export interface Muneco { grupo: THREE.Group; cabeza: THREE.Group; brazo: THREE.Group | null; cortar: (si: boolean) => void }

/** Arma todo. `malla` hace cada pieza con el material que corresponda a esa escena. */
export function crearMunecos(malla: (g: THREE.BufferGeometry, padre: THREE.Object3D) => THREE.Mesh, lugares: Lugares, conEstante = true) {
  const grupo = new THREE.Group(), armazon = new THREE.Group(), filo = new THREE.Group(), plata = new THREE.Group();
  const poner = (gs: THREE.BufferGeometry[], padre: THREE.Object3D) => malla(juntar(gs), padre);
  if (conEstante) poner(estante(), grupo);
  grupo.add(armazon, plata); armazon.add(filo);
  poner(guillotina(), armazon); poner(hoja(), filo); poner(bolsa(), plata);
  const en = (o: THREE.Object3D, [x, z, giro]: number[]) => { o.position.set(x, 0, z); o.rotation.y = giro; };
  en(armazon, lugares.guillotina); en(plata, lugares.bolsa);
  const quienes = Object.fromEntries(TURNO.map((q) => {
    const g = new THREE.Group(), cabeza = new THREE.Group();
    grupo.add(g, cabeza);
    poner(cuerpos[q](), g);
    const relleno = poner(muñon(), g), viva = poner(cabezas[q](false), cabeza), muerta = poner(cabezas[q](true), cabeza);
    let brazo: THREE.Group | null = null;
    if (q === "pato") { brazo = new THREE.Group(); brazo.position.set(...HOMBRO); g.add(brazo); poner(brazoPato(), brazo); }
    return [q, { grupo: g, cabeza, brazo, cortar: (si: boolean) => { relleno.visible = muerta.visible = si; viva.visible = !si; } }];
  })) as Record<Quien, Muneco>;

  // ───── Poses ───── (posición y giro del cuerpo y de la cabeza)
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Y = V(0, 1, 0), giroDe = (x: number, y: number, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, "YXZ"));
  const desdeArmazon = (p: THREE.Vector3) => p.applyAxisAngle(Y, lugares.guillotina[2]).add(V(lugares.guillotina[0], 0, lugares.guillotina[1]));
  const cuerpoEn = {
    sitio: (q: Quien) => { const [x, z, a] = lugares.sitio[q]; return { p: V(x, 0, z), q: giroDe(0, a) }; },
    cepo: () => ({ p: desdeArmazon(V(0, 0.052, -0.118)), q: giroDe(1, lugares.guillotina[2]) }),
  };
  const cabezaEn = {
    /** Sobre los hombros de un cuerpo que está en esa pose. */
    puesta: ({ p, q }: { p: THREE.Vector3; q: THREE.Quaternion }) => ({ p: V(0, CUELLO, 0).applyQuaternion(q).add(p), q: q.clone() }),
    cepo: () => ({ p: desdeArmazon(V(0, 0.128, 0.047)), q: giroDe(0.12, lugares.guillotina[2]) }),
    /** Caída sobre la tabla, de costado. */
    caida: (q: Quien) => { const [x, z, a] = lugares.caida[q], w = giroDe(-0.15, a, a > lugares.guillotina[2] ? -1.35 : 1.35); return { p: V(x, 0.052, z).sub(V(0, 0.058, 0).applyQuaternion(w)), q: w }; },
  };
  const llevar = (o: THREE.Object3D, { p, q }: { p: THREE.Vector3; q: THREE.Quaternion }) => { o.position.copy(p); o.quaternion.copy(q); };
  /** El pato empina la botella: `k` va de 0 (en la mano, quieto) a 1 (en el pico). */
  const boca = V(0.034, 0.068, 0.08), pico = V(-0.03, 0.025, 0.072), empinada = new THREE.Quaternion().setFromUnitVectors(Y, V(0.85, -0.3, -0.38).normalize()), hombro = V(...HOMBRO), cero = new THREE.Quaternion();
  const tomar = (k: number) => { const b = quienes.pato.brazo!; b.quaternion.slerpQuaternions(cero, empinada, k); b.position.copy(hombro).addScaledVector(boca.clone().sub(pico.clone().applyQuaternion(empinada)), k); };
  /** Deja todo como queda después de `n` cortes. */
  const dejar = (n: number) => {
    filo.position.y = n ? HOJA.abajo : HOJA.arriba;
    TURNO.forEach((q, i) => {
      const m = quienes[q], cepo = i === Math.max(0, n - 1), pose = cepo ? cuerpoEn.cepo() : cuerpoEn.sitio(q);
      m.cortar(i < n);
      llevar(m.grupo, pose); llevar(m.cabeza, i < n ? cabezaEn.caida(q) : cepo ? cabezaEn.cepo() : cabezaEn.puesta(pose));
    });
  };
  dejar(0);
  return { grupo, armazon, filo, quienes, cuerpoEn, cabezaEn, llevar, dejar, tomar };
}

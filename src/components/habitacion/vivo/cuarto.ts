import type { Collider, ColliderDesc, RigidBody } from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { alCompas, latir } from "../latido";
import { crearFondo } from "./fondo";
import { crearFisica } from "./fisica";
import { almohadon, cortina, mandarina, ruido } from "./formas.js";
import { crearFuego, crearMapaTela, type Quemable } from "./fuego";
import { habilitarSonido, pulsar } from "./guitarra";
import { ESPERA } from "./rasguido";
import { dibujarLomos, ESCRITOS, geometriaLibro, LIBROS, lugares, type Libro } from "./libros";
import { BEATLES, BIB, CAM, BOLLOS, CELULAR, CENICERO, CUADERNO, FRASCOS, LAMPARA, MANDARINON, MATE, MONSTERA, MUEBLE, POCHI, PORTA, SILLON, TECLADO, TOCADISCOS, VENTANA, VIDRIOS, CUARTO, REPISA, LUGARES_ESTANTE } from "./medidas.js";
import { BAJO, geometriaCelular, geometriaLampara, geometriaPorta, GOLPES, hojasMonstera, peluche, texturaCelular } from "./objetos";
import { crearParticulas } from "./particulas";
import { geometriaMate, geometriaPorro, pintar as colorear, PORRO, texturaMate } from "./piezas";
import { crearChicas, type Ataque } from "./chicas";
import { crearPochi } from "./pochi";
import { aLaMitad, crearComposicion, crearMaterial, crearUniformes, soltarCopia } from "./sombreado";
import { acercarEstuche, apoyarDisco, apoyarEstuche, deslizarDisco, sacarEstuche, alarma, arrancar, arrugado, bufido, lluvia as sonarLluvia, madera, maullido, mordisco, rajadura, tecla as sonarTecla, trueno, vidrio, zarpazo } from "./sonidos";
import { CORTINAS, type Logro } from "../../../data/logros";
import { crearMunecos } from "./munecos";
import { crearAmbiente } from "./ambientes";
import { crearCielo } from "./cielo";
import { punto as enPagina } from "../pantalla";
import { crearVidrios } from "./ventana";
import { crearDibujado } from "./dibujado";
import { crearViaje, type Viaje } from "./viaje";
import { conDedos, crearNitidez, muestras } from "./nitidez";
import { crearGuia, type Que, type Senal } from "./guia";
import { crearPaseo } from "./paseo";
import { crearTocadiscos, type Desde, type Lugar, type Puesto } from "./tocadiscos";
import { dibujarTapas, geometriaVinilo, VINILOS } from "./vinilos";
import { crearCuadros } from "./cuadros";
import { crearMandarinon } from "./mandarinon";
import { crearRegadera, REBALSA } from "./regadera";
import { crearYerba } from "./yerba";

const CLAVE = "mandarina:habitacion:v1";
/** Lo que la persona ya hizo alguna vez: no se le enseña de nuevo (ver guia.ts). */
const CLAVE_SABE = "mandarina:sabe:v1";
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const FRENTE = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), -Math.PI / 2); // la tapa hacia quien mira
/** Lo que hace falta para seguir jugando: nunca puede quedar donde no se lo ve. */
const CLAVES = new Set(["mate", "porro", ...BOLLOS.map((_, i) => `bollo${i || ""}`), "lampara", "celu", ESCRITOS]);
const suave = (t: number) => t * t * (3 - 2 * t);
const limitar = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** El centro del disco puesto. */
/** Cada cuánto se dibuja con todo quieto, en milésimas: el cuarto, el disco visto de cerca, y si en la pantalla no hay nada que se mueva solo. Es lo que más pesa en la batería. */
const REPOSO = { compu: { cuarto: 50, disco: 33, nada: 100 }, celu: { cuarto: 83, disco: 50, nada: 125 } };
/** Lo que se mueve solo, en cajas: Pochi echada, el tocadiscos y el cielo de la ventana. */
const CAJAS = {
  pochi: [[POCHI.x - 0.36, POCHI.y - 0.03, POCHI.z - 0.28], [POCHI.x + 0.36, POCHI.y + 0.46, POCHI.z + 0.3]],
  disco: [[TOCADISCOS.x - 0.24 * TOCADISCOS.escala, TOCADISCOS.y + 0.09 * TOCADISCOS.escala, TOCADISCOS.z - 0.18 * TOCADISCOS.escala], [TOCADISCOS.x + 0.22 * TOCADISCOS.escala, TOCADISCOS.y + 0.19 * TOCADISCOS.escala, TOCADISCOS.z + 0.18 * TOCADISCOS.escala]],
  cielo: [[VENTANA.x - VIDRIOS.ancho / 2, VIDRIOS.abajo, 0], [VENTANA.x + VIDRIOS.ancho / 2, VIDRIOS.arriba, 0]],
  /** La parte de la cortina donde baila la sombra, alrededor de ella. */
  baila: [[-0.55, SILLON.respaldo - 0.1, VENTANA.z - 0.1], [0.55, VENTANA.barral, VENTANA.z + 0.15]],
};
/** Un pedazo de la pantalla, en píxeles de la página: izquierda, arriba, derecha y abajo. */
type Zona = [number, number, number, number];
const LUGAR_DISCO = new THREE.Vector3(TOCADISCOS.x + TOCADISCOS.disco[0] * TOCADISCOS.escala, TOCADISCOS.y + 0.12, TOCADISCOS.z);
/** A qué parte de la imagen se acerca la vista: ancho, centro y alto que tiene que entrar. */
type Foco = { w: number; x: number; y: number[] };
const FOCOS = { biblioteca: { w: 0.4, x: 0.795, y: [0.19, 0.79] }, teclado: { w: 0.22, x: 0.91, y: [0.53, 0.75] }, guitarra: { w: 0.36, x: 0.925, y: [0.1, 0.49] }, tocadiscos: { w: 0.235, x: 0.535, y: [0.4, 0.59] }, /** Corrido a la izquierda: al lado va el reproductor. */ reproductor: { w: 0.28, x: 0.599, y: [0.4, 0.59] } };
/** Lo mismo, con la pantalla parada. El reproductor va abajo, así que el tocadiscos queda en la parte de arriba. */
const FOCOS_PARADA: Record<keyof typeof FOCOS, Foco> = { biblioteca: { w: 0.19, x: 0.82, y: [0.19, 0.79] }, teclado: { w: 0.17, x: 0.92, y: [0.53, 0.75] }, guitarra: { w: 0.13, x: 0.927, y: [0.1, 0.49] }, tocadiscos: { w: 0.152, x: 0.535, y: [0.4, 0.59] }, reproductor: { w: 0.164, x: 0.535, y: [0.53, 0.73] } };
const DISCOS = new Set(["tocadiscos", "reproductor"]);
/** Dónde está la guitarra en la imagen: el mástil y la caja. */
const enGuitarra = ([x, y]: number[]) => (x > 0.918 && x < 0.958 && y > 0.1 && y < 0.31) || (x > 0.898 && x < 0.96 && y >= 0.3 && y < 0.485);

type Material = ReturnType<typeof crearMaterial>;
interface Pose { p: THREE.Vector3; q: THREE.Quaternion }
/** `guardado`: los libros, vinilos y hojas tienen un lugar propio y ahí no son cuerpos; `oculto` es lo que todavía no apareció. */
type Clase = "libro" | "vinilo" | "hoja" | "oculto" | "cosa";
interface Movil extends Quemable {
  id: string;
  libro?: Libro;
  clase: Clase;
  /** Lo que se lee al pasar por encima. */
  ficha?: { titulo: string; autor: string };
  /** El id en Spotify, si es un disco de la banda. */
  album?: string;
  /** La imagen de la tapa, que se carga recién cuando se lo agarra. */
  tapa?: string;
  malla: THREE.Mesh;
  mat: Material;
  cuerpo: RigidBody;
  hogar: Pose;
  /** Un libro guardado no tiene cuerpo activo: queda fijo en su estante. */
  estado: "guardado" | "suelto" | "agarrado" | "mano" | "afuera" | "escena"; // `escena`: el estuche del primer disco, que se mueve solo
  viaje?: Pose & { t: number; dura: number; /** Cuánto sale hacia adelante por el camino, para esquivar un mueble. */ arco: number };
  /** Si es el estuche que está a la vista, su lugar en el mueble. */
  estante?: Pose;
  sale: number;
  antes: THREE.Vector3;
  aplaste: number;
  vAplaste: number;
  /** Cuánto se levantó porque la están por agarrar, de 0 a 1, y cuánto le queda de sacudirse. */
  alza: number;
  sacude: number;
  conTapa?: boolean;
}

export interface Estado {
  sobre: { titulo: string; autor: string; x: number; y: number } | null;
  mano: { titulo: string; autor: string; disco: boolean; /** Si es de la banda, el id del álbum. */ album?: string; /** Es el libro de los escritos, que se puede abrir. */ escritos: boolean } | null;
  acercado: boolean;
  /** Está frente a la guitarra o el teclado. */
  instrumento: boolean;
  fuego: boolean;
  sinLampara: boolean;
  celuRoto: boolean;
  /** Al entrar, el primer disco está en primer plano. */
  presenta: boolean;
  noche: boolean;
  /** Está el cuarto derretido. */
  viajando: boolean;
  /** El cuarto está en líneas: no se puede tocar nada. */
  dibujado: boolean;
  /** Hay algo agarrado con el mouse. */
  agarrando: boolean;
  /** Lo que se le está señalando a quien no toca nada. `cenicero`: el porro está en su lugar, y brillan juntos. */
  senal: { que: Senal; cenicero: boolean; lados: readonly [boolean, boolean] } | null;
  /** Quiso llevarse algo y se le movió el cuarto. */
  consejo: boolean;
}

export interface Opciones {
  marco: HTMLElement; // el cuarto entero, en 16:9
  camara: HTMLElement; // lo que se agranda al acercarse
  lienzo: HTMLCanvasElement;
  /** Donde se pinta lo que no se mueve (fondo.ts), abajo de `lienzo`. */
  detras: HTMLCanvasElement;
  cuerdas: [number[], number[]][];
  onEstado: (e: Estado) => void;
  onCuerdas: (c: number[], van: number) => void;
  /** Esquinas de la tecla tocada, en % de la imagen. */
  onTecla: (esquinas: number[][]) => void;
  onFrasco: (cepa: string) => void;
  /** Tocaron la mandarina grande; recibe cuántas tiras le faltan. */
  onMandarina: (peladas: number) => void;
  /** Tocaron el estante de los muñecos. */
  onEstante: (cortados: number) => void;
  /** Tocaron un bollo de papel, que está en ese punto de la pantalla. */
  onBollo: (x: number, y: number) => void;
  /** Un bollo se terminó de quemar en ese punto de la pantalla. */
  onQuemado: (x: number, y: number) => void;
  /** Se tocó el celular, que está en ese lugar de la pantalla. */
  onCelular: (x: number, y: number) => void;
  /** Se ganó un gajo (ver data/logros.ts). */
  onLogro: (id: Logro) => void;
  /** Se ordenó la habitación: los gajos vuelven a cero. */
  onOrdenar: () => void;
  /** Hacia dónde se estaba mirando, de 0 a 1. */
  centro?: () => number | undefined;
  /** Para equipos con poca memoria: menos puntos, menos suavizado y sombras más chicas. */
  liviano?: boolean;
}

export async function crearCuarto({ marco, camara, lienzo, detras, cuerdas, onEstado, onCuerdas, onTecla, onFrasco, onMandarina, onEstante, onBollo, onQuemado, onCelular, onLogro, onOrdenar, centro, liviano = false }: Opciones) {
  // Si pidió "Reducir movimiento", se calma lo que sacude toda la vista (la cámara, el viaje, los relámpagos). Las cosas del cuarto se mueven igual.
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let armado = false;
  const fondo = crearFondo(detras, () => armado && despertar());
  const [, u, lomos, texMate, pelMandarina, logo, mascaraCielo, ciudad] = await Promise.all([fondo.empezar(), crearUniformes(conDedos()), dibujarLomos(conDedos()), texturaMate(), peluche("/habitacion/mandarina.webp", 0.17, 0.03), new THREE.TextureLoader().loadAsync("/habitacion/mandarina.webp"), ...["mascara-cielo", "ciudad"].map((n) => new THREE.TextureLoader().loadAsync(`/habitacion/${n}.webp`))]);
  if (conDedos()) Object.assign(ciudad, { image: aLaMitad(ciudad.image as HTMLImageElement) });
  for (const t of [ciudad, mascaraCielo, texMate, pelMandarina.mapa]) soltarCopia(t);
  const r = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: true }); // guarda lo dibujado: en reposo se rehace solo un pedazo
  r.setClearColor(0, 0);
  r.autoClear = true;
  mascaraCielo.generateMipmaps = ciudad.generateMipmaps = ciudad.flipY = false;
  mascaraCielo.minFilter = ciudad.minFilter = THREE.LinearFilter;
  mascaraCielo.format = THREE.RedFormat;
  soltarCopia(lomos.textura);
  const ambiente = crearAmbiente(u), cielo = crearCielo(mascaraCielo, ciudad, calmo, ambiente.pinta);

  const cam = new THREE.PerspectiveCamera(CAM.fov, 16 / 9, CAM.cerca, CAM.lejos);
  cam.position.fromArray(CAM.pos);
  cam.lookAt(V().fromArray(CAM.mira));
  cam.updateMatrixWorld();
  const camEntera = cam.clone(); // sin acercar, para ubicar cosas en la imagen
  const enImagen = (p: THREE.Vector3) => { const q = p.clone().project(camEntera); return [(q.x + 1) * 50, (1 - q.y) * 50]; };
  const dirDe = (fx: number, fy: number) => { const t = Math.tan((CAM.fov * Math.PI) / 360); return V(((fx * 2 - 1) * t * 16) / 9, (1 - fy * 2) * t, -1).applyQuaternion(cam.quaternion); };

  // ───── Encuadre ─────
  let Wc = 1, Hc = 1, vw = 1, vh = 1;
  const base = { x: 0, y: 0, w: 1, h: 1 }, origen = { x: 0, y: 0 }; // `base`: lo que se ve sin acercarse a nada; `origen`: lo que se ve sin mover la imagen
  /** Se maneja con los dedos: el cuarto se desliza y se pellizca. */
  const dedosSolo = conDedos();
  const paseo = crearPaseo(centro?.());
  /** Cuánto se inclina el cuarto mientras se desliza, en grados: como si se girara la cabeza. Quieto está siempre derecho. */
  let inclina = 0, centroAntes = 0;
  const INCLINA = { porPantalla: 2.4, tope: 5 };
  const parada = () => vw < vh, focoDe = (n: keyof typeof FOCOS): Foco => (parada() ? FOCOS_PARADA : FOCOS)[n];
  const vista = { x: 0, y: 0, w: 1, k: 0 }; // k: 0 toda la habitación, 1 la biblioteca
  const mira = { w: 1, x: 0.5, a: 0, b: 1 }; // el encuadre de cerca: va de un lugar a otro sin saltar
  let foco: keyof typeof FOCOS = "biblioteca", acercado = false, paneo = 0.4, paneoY = 0.4;
  const tColor = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: liviano ? 2 : muestras() });
  const tTrazos = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  tTrazos.depthTexture = new THREE.DepthTexture(4, 4);
  /** Si la placa no da abasto, lo que se mueve se dibuja con menos resolución: es mejor eso que verlo a los saltos. */
  const nitidez = crearNitidez(), puntos = () => Math.min(devicePixelRatio || 1, liviano ? 1.5 : 2);
  let puntosFondo = 1;
  const medir = () => {
    const { offsetWidth: w, offsetHeight: h } = marco.parentElement!;
    if (w < 1 || h < 1) return; // escondida o a medio acomodar: no hay dónde dibujar
    [vw, vh] = [w, h];
    suelto = false; // los lienzos quedan vacíos
    [Wc, Hc] = [marco.offsetWidth, marco.offsetHeight];
    Object.assign(origen, { x: (Wc - vw) / 2, y: Hc - vh });
    paseo.medir(Wc, Hc, vw, vh, dedosSolo);
    r.setPixelRatio(puntos() * nitidez.nivel());
    r.setSize(vw, vh, false);
    r.getDrawingBufferSize(u.res.value);
    tColor.setSize(u.res.value.x, u.res.value.y);
    tTrazos.setSize(u.res.value.x, u.res.value.y);
    puntosFondo = fondo.medir(Wc, vw, vh, devicePixelRatio || 1);
    encuadrar();
    despertar();
  };
  const encuadrar = () => {
    Object.assign(base, paseo.recorte());
    const F = mira, w1 = Math.min(vw, Wc * F.w), h1 = (w1 * vh) / vw, [a, b] = [F.a * Hc, F.b * Hc], k = suave(vista.k);
    const x1 = limitar(Wc * F.x - w1 / 2, 0, Wc - w1), y1 = b - a > h1 ? a + (b - a - h1) * paneo : limitar((a + b - h1) / 2, 0, Math.max(0, Hc - h1));
    const w = base.w * (w1 / base.w) ** k, q = base.w === w1 ? k : (base.w - w) / (base.w - w1);
    Object.assign(vista, { w, x: base.x + (x1 - base.x) * q, y: base.y + (y1 - base.y) * q });
    const h = (w * vh) / vw, s = vw / w;
    const tx = origen.x - vista.x * s, ty = origen.y - vista.y * s;
    const cx = origen.x + vw / 2, cy = origen.y + vh / 2, giro = inclina ? `translate(${cx}px, ${cy}px) perspective(${vw * 2.6}px) rotateY(${inclina}deg) scale(${1 + Math.abs(inclina) * 0.0048}) translate(${-cx}px, ${-cy}px) ` : "";
    camara.style.transform = inclina || Math.abs(tx) + Math.abs(ty) + Math.abs(s - 1) * 100 > 0.01 ? `${giro}translate(${tx}px, ${ty}px) scale(${s})` : "";
    camara.classList.toggle("de-lejos", w > Wc + 1 || h > Hc + 1);
    Object.assign(lienzo.style, { left: `${vista.x}px`, top: `${vista.y}px`, width: `${w}px`, height: `${h}px` });
    cam.setViewOffset(Wc, Hc, vista.x, vista.y, w, h);
    u.vista.value.set(vista.x / Wc, vista.y / Hc, w / Wc, h / Hc);
    composicion.uniforms.esc.value = (u.res.value.x * Wc) / (w * 2560);
  };
  const rayo = new THREE.Raycaster();
  /** De la posición del puntero al lugar en la imagen, de 0 a 1. */
  const lugar = (e: { clientX: number; clientY: number }) => {
    const [x, y] = enPagina(e);
    return [(vista.x + (x / vw) * vista.w) / Wc, (vista.y + (y / vw) * vista.w) / Hc];
  };
  const apuntar = ([x, y]: number[]) => { const d = dirDe(x, y).normalize(); rayo.set(cam.position, d); return d; };
  const enPantalla = (p: THREE.Vector3) => { const q = p.clone().project(cam); return [((q.x + 1) / 2) * vw, ((1 - q.y) / 2) * vh]; };

  // ───── Escena ─────
  const escena = new THREE.Scene(), moviles: Movil[] = [], porMalla = new Map<THREE.Object3D, Movil>();
  const composicion = crearComposicion(u, tColor.texture, tTrazos.texture, tTrazos.depthTexture, cielo.u, cam);
  const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), composicion), escCuadro = new THREE.Scene().add(cuadro), camCuadro = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  cuadro.frustumCulled = false;

  const sol = new THREE.OrthographicCamera(-3.6, 3.6, 2.6, -2.6, 0.5, 9), LADO_SOL = liviano || conDedos() ? 1024 : 2048, tSol = new THREE.WebGLRenderTarget(LADO_SOL, LADO_SOL, { format: THREE.RedFormat }); // solo importa la profundidad
  tSol.depthTexture = new THREE.DepthTexture(LADO_SOL, LADO_SOL, THREE.UnsignedShortType);
  sol.position.set(1.6, 4.6, 5);
  sol.lookAt(0, 0.7, 0.7);
  sol.updateMatrixWorld();
  sol.updateProjectionMatrix();
  u.tSombra.value = tSol.depthTexture;
  u.mSombra.value.multiplyMatrices(sol.projectionMatrix, sol.matrixWorldInverse);
  const matSol = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });

  medir0();
  function medir0() { const p = marco.parentElement!; [Wc, Hc, vw, vh] = [marco.offsetWidth, marco.offsetHeight, p.offsetWidth, p.offsetHeight]; }
  // Con tope: en una ventana muy angosta, las paredes empujaban el porro prendido fuera del cenicero.
  const borde = (dedosSolo ? 0 : limitar((Wc - vw) / 2 / Wc, 0, 0.27)) + 0.015;
  const fis = await crearFisica({ ojo: cam.position, izq: dirDe(borde, 0.8), der: dirDe(1 - borde, 0.8) });
  const { RAPIER, mundo } = fis;

  let id = 0;
  const tela = (color: string) => {
    const c = document.createElement("canvas"), g = c.getContext("2d")!;
    c.width = c.height = 256;
    g.fillStyle = color;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 4) { g.fillStyle = `rgba(20,8,0,${0.05 + 0.08 * Math.random()})`; g.fillRect(i, 0, 2, 256); g.fillRect(0, i, 256, 2); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return soltarCopia(t);
  };
  const rejilla = (nu: number, nv: number, f: (a: number, b: number) => number[], fuv = (a: number, b: number) => [a, b]) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], n = (nu + 1) * (nv + 1);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(...f(i / nu, j / nv)); uv.push(...fuv(i / nu, j / nv)); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; idx.push(a, a + 1, c + 1, a, c + 1, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("tipo", new THREE.Float32BufferAttribute(new Float32Array(n), 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  /** Las normales tienen que mirar hacia afuera; si no, la luz sale de atrás. */
  const haciaAfuera = (g: THREE.BufferGeometry) => {
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) if (p.getX(i) * n.getX(i) + p.getY(i) * n.getY(i) + p.getZ(i) * n.getZ(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    const ix = g.index!.array as Uint16Array;
    const [a, b, c] = [ix[600], ix[601], ix[602]].map((i) => V().fromBufferAttribute(p, i));
    if (b.clone().sub(a).cross(c.clone().sub(a)).dot(a) < 0) for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
    return g;
  };

  const agregar = (nombre: string, geo: THREE.BufferGeometry, mat: Material, forma: ColliderDesc, hogar: Pose, dens: number, libro?: Libro, radio = 0.1, dura = 0, clase: Clase = libro ? "libro" : "cosa") => {
    const plano = clase === "libro" || clase === "vinilo";
    const malla = new THREE.Mesh(geo, mat.solido);
    const cuerpo = mundo.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(hogar.p.x, hogar.p.y, hogar.p.z).setRotation(hogar.q).setCcdEnabled(true).setLinearDamping(0.15).setAngularDamping(plano ? 0.6 : 1.1));
    mundo.createCollider(forma.setDensity(dens).setFriction(0.75).setRestitution(plano ? 0.08 : 0.25), cuerpo);
    if (clase !== "cosa") cuerpo.setEnabled(false); else cuerpo.sleep();
    const m: Movil = { id: nombre, radio, dura, libro, clase, ficha: libro?.titulo ? { titulo: libro.titulo, autor: libro.autor } : undefined, tapa: libro && `/libros/${libro.id}.webp`, malla, mat, cuerpo, hogar, estado: clase === "cosa" ? "suelto" : "guardado", sale: 0, antes: V(), aplaste: 0, vAplaste: 0, alza: 0, sacude: 0 };
    malla.position.copy(hogar.p);
    malla.quaternion.copy(hogar.q);
    malla.visible = clase !== "oculto";
    escena.add(malla);
    moviles.push(m);
    porMalla.set(malla, m);
    return m;
  };

  const sitio = lugares();
  for (const l of LIBROS) agregar(l.id, geometriaLibro(l, lomos.donde.get(l.id)!), crearMaterial(u, ++id, { color: l.color, lomos: lomos.textura }), RAPIER.ColliderDesc.cuboid(l.grosor / 2, l.alto / 2, l.ancho / 2), { p: sitio.get(l.id)!, q: new THREE.Quaternion() }, 0.5, l, 0.12, 22);

  const geoAlm = haciaAfuera(rejilla(48, 32, almohadon(0.4, 0.17), almohadon(0.4, 0.17, true)));
  const nube = new Float32Array(geoAlm.attributes.position.array.filter((_, i) => Math.floor(i / 3) % 7 === 0)).map((x) => x * 0.93);
  ([[-0.6, "#a14a20", 0.1], [-0.24, "#d39a35", -0.12], [0.62, "#e3cfa0", -0.2]] as const).forEach(([x, c, rz], i) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.18, 0, rz, "ZXY"));
    agregar(`almohadon${i}`, geoAlm, crearMaterial(u, ++id, { mapa: tela(c) }), RAPIER.ColliderDesc.convexHull(nube)!, { p: V(SILLON.x + x, SILLON.asiento + 0.21, SILLON.z + 0.47), q }, 0.12, undefined, 0.17, 20);
  });
  const R = 0.047, geoMan = haciaAfuera(rejilla(40, 26, mandarina(R)));
  const bol = [MUEBLE.x + 0.4, MUEBLE.alto + 0.02, MUEBLE.z + 0.29];
  [[bol[0] - 0.048, bol[1] + 0.075, bol[2] + 0.01], [bol[0] + 0.045, bol[1] + 0.075, bol[2] + 0.035], [bol[0] + 0.012, bol[1] + 0.075, bol[2] - 0.05], [bol[0], bol[1] + 0.14, bol[2] + 0.005], [1.24, 0.062, 1.27], [-1.3, 0.047, 1.72]].forEach((p, i) =>
    agregar(`mandarina${i}`, geoMan, crearMaterial(u, ++id, { color: "#d96c12" }), RAPIER.ColliderDesc.ball(R * 0.93), { p: V(...p), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 0.7 - 1, i * 2, 0.3)) }, 0.8));
  const geoBol = haciaAfuera(rejilla(36, 26, (a, b) => {
    const t = a * 2 * Math.PI, f = b * Math.PI, d = [Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)], k = 0.055 * (1 + 0.3 * ruido(d[0] * 2.5, d[1] * 2.5, d[2] * 2.5) + 0.1 * ruido(d[0] * 7, d[1] * 7, d[2] * 7));
    return d.map((x) => x * k);
  }));
  const bollos = BOLLOS.map(([x, y, z], i) => agregar(`bollo${i || ""}`, geoBol, crearMaterial(u, ++id, { color: ["#e6d3a3", "#dcc693", "#ead9ae"][i % 3] }), RAPIER.ColliderDesc.ball(0.05), { p: V(x, y, z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 1.7, i * 2.3, i)) }, 0.05, undefined, 0.06, 7));
  const mate = agregar("mate", geometriaMate(), crearMaterial(u, ++id, { mapa: texMate }), RAPIER.ColliderDesc.roundCylinder(0.05, 0.036, 0.01), { p: V(MATE.x, 0.08, MATE.z), q: new THREE.Quaternion() }, 1.4);
  const porro = agregar("porro", geometriaPorro(), crearMaterial(u, ++id, {}), RAPIER.ColliderDesc.cuboid(PORRO.largo / 2, 0.0098, 0.0098), { p: V(CENICERO.x + 0.066, 0.06, CENICERO.z + 0.03), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -0.42, 0)) }, 0.6, undefined, 0.03);
  // Choca como una cajita y no como un cilindro: si no, rueda para siempre.
  porro.cuerpo.setAngularDamping(5);
  porro.cuerpo.setLinearDamping(0.8);
  porro.mat.propios.ascua.value = 1;
  const RIGIDOS = new Set(["mate", "porro", "lampara", "celu"]);

  // El tocadiscos. El disco que se elige viene desde donde se lo ve en la página, de frente y de ese tamaño.
  const tocadiscos = crearTocadiscos(u, () => ++id, escena, ([x, y, d]) => {
    const lejos = (2 * TOCADISCOS.radio * TOCADISCOS.escala * Hc * vw) / (vista.w * 2 * d * Math.tan((CAM.fov * Math.PI) / 360));
    return { p: cam.position.clone().addScaledVector(dirDe((vista.x + (x / vw) * vista.w) / Wc, (vista.y + (y / vw) * vista.w) / Hc), lejos), q: cam.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1), Math.PI / 2)) };
  });
  tocadiscos.alDespertar(despertar);

  // Los vinilos, con su lugar en el mueble.
  const tapas = soltarCopia(dibujarTapas());
  for (const v of VINILOS) {
    const m = agregar(v.id, geometriaVinilo(v), crearMaterial(u, ++id, { mapa: tapas }), RAPIER.ColliderDesc.cuboid(v.grosor / 2, v.alto / 2, v.ancho / 2), { p: v.p, q: new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), v.giro) }, 0.35, undefined, 0.15, 17, "vinilo");
    Object.assign(m, { ficha: v.titulo && { titulo: v.titulo, autor: "Mandarina Extrema" }, tapa: v.tapa, album: v.album });
  }
  hojasMonstera().forEach((h, i) => {
    const m = agregar(`hoja${i}`, h.geo, crearMaterial(u, ++id, {}), RAPIER.ColliderDesc.cuboid(h.tam.x * 0.36, 0.008, h.tam.z * 0.42), { p: h.p, q: h.q }, 0.06, undefined, 0.11, 8, "hoja");
    m.cuerpo.setLinearDamping(2.6);
    m.cuerpo.setAngularDamping(2.2);
  });
  const lampara = agregar("lampara", geometriaLampara(), crearMaterial(u, ++id, {}), RAPIER.ColliderDesc.cylinder(0.0225, 0.085), { p: V(LAMPARA.x, LAMPARA.y + BAJO + 0.004, LAMPARA.z), q: new THREE.Quaternion() }, 1.6);
  const globo = mundo.createCollider(RAPIER.ColliderDesc.ball(LAMPARA.r).setTranslation(0, LAMPARA.alto - BAJO, 0).setDensity(0.12).setFriction(0.6).setRestitution(0.2), lampara.cuerpo);
  lampara.cuerpo.collider(0).setTranslationWrtParent({ x: 0, y: 0.0225 - BAJO, z: 0 });
  const formaLampara = [lampara.malla.geometry, geometriaLampara(true)];
  const formaCelu = [geometriaCelular(), geometriaCelular(true)], { ancho: cw, alto: ch, grosor: cg } = CELULAR;
  const celu = agregar("celu", formaCelu[0], crearMaterial(u, ++id, { mapa: soltarCopia(await texturaCelular()) }), RAPIER.ColliderDesc.cuboid(cw / 2, ch / 2, cg / 2), { p: V(CELULAR.x, CELULAR.y + cg / 2 + 0.001, CELULAR.z), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, CELULAR.giro, 0, "YXZ")) }, 1.2);
  let lamparaRota = false, prendida = true, celuRoto = false;
  // Lo que aparece después: la mandarinita del cuadro.
  const deTrapo = (n: string, p: Awaited<ReturnType<typeof peluche>>, donde: THREE.Vector3) => agregar(n, p.geo, crearMaterial(u, ++id, { mapa: p.mapa }), RAPIER.ColliderDesc.roundCuboid(p.medio[0] * 0.62, p.medio[1] * 0.62, p.medio[2] * 0.6, 0.012), { p: donde, q: new THREE.Quaternion() }, 0.4, undefined, 0.08, 14, "oculto");
  const mandarinita = deTrapo("mandarinita", pelMandarina, V(PORTA.x, PORTA.y, BIB.z + BIB.fondo + 0.09));

  const pochi = crearPochi(u, () => ++id);
  escena.add(pochi.grupo);
  // El portarretrato: no se agarra, se rompe.
  logo.colorSpace = THREE.SRGBColorSpace;
  const cartulina = (() => { const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = 700; c.height = 520; g.fillStyle = "#e9d7ab"; g.fillRect(0, 0, 700, 520); g.drawImage(logo.image as HTMLImageElement, 70, 78, 560, 362); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return soltarCopia(t); })();
  const formasPorta = Array.from({ length: GOLPES }, (_, i) => geometriaPorta(i)), matPorta = crearMaterial(u, ++id, { mapa: cartulina });
  const porta = { golpes: 0, tiembla: 0, mat: matPorta, malla: new THREE.Mesh(formasPorta[0], matPorta.solido) };
  porta.malla.position.set(PORTA.x, PORTA.y, PORTA.z);
  escena.add(porta.malla);
  const mandarinon = crearMandarinon(u, ++id);
  escena.add(mandarinon.malla);
  const cuadros = crearCuadros(u, ++id, matPorta.propios.mapa, calmo);
  escena.add(cuadros.malla);
  const ponerPorta = () => { porta.malla.visible = porta.golpes < GOLPES; if (porta.malla.visible) porta.malla.geometry = formasPorta[porta.golpes]; porta.malla.rotation.set(PORTA.giro[0], PORTA.giro[1], Math.sin(porta.tiembla * 40) * porta.tiembla * 0.2 - porta.golpes * 0.02); };
  ponerPorta();
  // El estante de los muñecos, en la pared izquierda. Cada pieza lleva su propio contorno.
  const piezasEstante: { malla: THREE.Mesh; mat: ReturnType<typeof crearMaterial> }[] = [];
  const munecos = crearMunecos((g, padre) => { const mat = crearMaterial(u, ++id, {}), malla = new THREE.Mesh(g, mat.solido); padre.add(malla); piezasEstante.push({ malla, mat }); return malla; }, LUGARES_ESTANTE);
  munecos.grupo.position.set(CUARTO.izq + 0.004, REPISA.y, REPISA.z); munecos.grupo.rotation.y = Math.PI / 2; munecos.grupo.scale.setScalar(REPISA.escala);
  escena.add(munecos.grupo);
  let cortados = 0;
  const cajaEstante = new THREE.Box3().setFromObject(munecos.grupo);
  const vidrios = crearVidrios(u, () => ++id);
  escena.add(vidrios.grupo);
  const part = crearParticulas(u, cam);
  const chicas = crearChicas(u, () => ++id, (p) => part.emitir("vapor", p, 0.02, 0.9, V(0, 0.22, 0), 0.06));
  escena.add(chicas.grupo);

  // Todo se acomoda solo una vez, antes de mostrarse; ese es su lugar de siempre.
  for (const m of moviles) if (m.clase === "cosa") m.cuerpo.wakeUp();
  for (let i = 0; i < 240; i++) mundo.step();
  for (const m of moviles) if (m.clase === "cosa") {
    m.hogar = { p: V().copy(m.cuerpo.translation() as THREE.Vector3), q: new THREE.Quaternion().copy(m.cuerpo.rotation() as THREE.Quaternion) };
    m.cuerpo.setLinvel(V(), false);
    m.cuerpo.setAngvel(V(), false);
    m.cuerpo.sleep();
  }

  // ───── Cortinas ─────
  const NB = 30;
  const cortinas = [-1, 1].map((lado) => {
    const c = { lado, meta: 0, fila: 12, x: new Float32Array(NB + 1), v: new Float32Array(NB + 1), malla: null as unknown as THREE.Mesh, mat: crearMaterial(u, ++id, { mapa: tela("#a8692f"), pliegues: true, quema: crearMapaTela() }) };
    c.malla = new THREE.Mesh(rejilla(110, NB, cortina(lado)), c.mat.solido);
    c.malla.position.x = VENTANA.x;
    c.malla.frustumCulled = false;
    escena.add(c.malla);
    return c;
  });
  type Cortina = (typeof cortinas)[number];
  const coser = (c: Cortina) => {
    const p = c.malla.geometry.attributes.position, f = cortina(c.lado, (b: number) => c.x[Math.round(b * NB)]);
    for (let j = 0, i = 0; j <= NB; j++) for (let k = 0; k <= 110; k++, i++) p.setXYZ(i, ...(f(k / 110, j / NB) as [number, number, number]));
    p.needsUpdate = true;
    c.malla.geometry.computeVertexNormals();
    u.tapada.value = limitar((cortinas[0].x[15] + cortinas[1].x[15]) / 2, 0, 1);
  };

  // ───── Fuego, mate y porro ─────
  const fuego = crearFuego({ u, part, objetos: moviles, telas: cortinas, alConsumirse: (id) => { const b = bollos.find((m) => m.id === id); if (b && !atras) { const [x, y] = enPantalla(b.malla.position); onQuemado(x, y); } } });
  /** El fuego se está apagando con el mate o con el agua de la planta. */
  let conMate = false;
  let encendido = true, carga = 1, paradoDesde = 0;
  const yerba = crearYerba(u, ++id, fis, (p) => {
    if (fuego.apagar(p) && !fuePochi) conMate = true;
    if (encendido && p.distanceTo(brasa()) < 0.09) { encendido = false; porro.mat.propios.ascua.value = 0; for (let i = 0; i < 5; i++) part.emitir("vapor", brasa(), 0.02, 1, V(0, 0.3, 0), 0.08); }
  });
  escena.add(yerba.malla);
  const forma = (g: THREE.BufferGeometry, c: string) => colorear(g, c);
  /** Pedacitos de vidrio, del globo de la lámpara y de madera. */
  const astillas = {
    vidrio: crearYerba(u, ++id, fis, undefined, forma(new THREE.TetrahedronGeometry(0.02).scale(1, 0.25, 0.7), "#c9d8cc")),
    globo: crearYerba(u, ++id, fis, undefined, forma(new THREE.TetrahedronGeometry(0.022).scale(1, 0.3, 0.8), "#e6d5ab")),
    madera: crearYerba(u, ++id, fis, undefined, forma(new THREE.BoxGeometry(0.05, 0.007, 0.01), "#a8652f")),
  };
  const pedacitos = Object.values(astillas), azar = (x = 1) => (Math.random() - 0.5) * x;
  for (const x of pedacitos) escena.add(x.malla);
  const esparcir = (que: (typeof pedacitos)[number], n: number, p: THREE.Vector3, tam: number, v: THREE.Vector3, abre: number) => { for (let i = 0; i < n; i++) que.soltar(p.clone().add(V(azar(tam), azar(tam), azar(tam * 0.4))), v.clone().add(V(azar(abre), azar(abre), azar(abre)))); };

  const regadera = crearRegadera(u, () => ++id, part, (nivel) => {
    if (nivel === REBALSA && fuego.apagar(V(MONSTERA.x, 0.05, MONSTERA.z + 0.2))) conMate = true;
    guardarEstado();
  });
  escena.add(regadera.grupo);
  const regar = () => { regadera.regar(); despertar(); };

  // ───── El mate, a mano cuando hay fuego ─────
  /** Mientras haya fuego y no lo agarren, el mate se sacude y brilla; `cuenta` va hasta la próxima sacudida. */
  let llamaMate: { cuenta: number; late: number } | null = null, habiaFuego = false, mateTraido = false;
  /** Lo pone en el piso, al lado de lo que se quema y donde se lo vea. */
  const traerMate = () => {
    const c = fuego.centro(), aLaVista = (p: THREE.Vector3) => { const [x, y] = enPantalla(p); return x > vw * 0.12 && x < vw * 0.88 && y > vh * 0.15 && y < vh * 0.93; };
    const ya = mate.malla.position;
    if (aLaVista(ya) && Math.abs(ya.x - c.x) < 0.75 && ya.y < 0.3) return;
    const libre = (p: THREE.Vector3) => moviles.every((m) => m === mate || !m.malla.visible || m.malla.position.y > 0.35 || m.malla.position.distanceTo(p) > m.radio + 0.1) && !(Math.abs(p.x - CUADERNO.x) < 0.46 && Math.abs(p.z - CUADERNO.z) < 0.3);
    const lugares: THREE.Vector3[] = [];
    for (const z of [1.55, 1.75, 1.95, 1.4]) for (const d of [0.42, -0.42, 0.6, -0.6, 0.8, -0.8, 1.05, -1.05, 1.4, -1.4]) lugares.push(V(limitar(c.x + d, -1.45, 1.6), 0.08, z));
    const p = lugares.find((q) => aLaVista(q) && libre(q)) ?? lugares.find(aLaVista);
    if (!p) return;
    mateTraido = true;
    viajar(mate, 0.7, 0.35);
    mate.estado = "suelto";
    mate.cuerpo.setEnabled(true); mate.cuerpo.setLinvel(V(), false); mate.cuerpo.setAngvel(V(), false);
    mate.cuerpo.setTranslation(p, true); mate.cuerpo.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    guardarEstado();
  };
  const ofrecerMate = (dt: number) => {
    const hay = fuego.hay(), enUso = agarre?.m === mate;
    if (hay && !habiaFuego && !enUso) llamaMate = { cuenta: 0.6, late: 9 };
    if (!hay && habiaFuego) { llamaMate = null; mate.mat.propios.resalta.value = 0; if (mateTraido && !enUso) devolver(mate); mateTraido = false; }
    habiaFuego = hay;
    if (!llamaMate) return;
    if (inactivo()) return;
    if (enUso) { llamaMate = { cuenta: 2.5, late: 9 }; return; } // si lo deja y sigue el fuego, se le ofrece de nuevo
    llamaMate.late += dt;
    if (!mate.viaje && (llamaMate.cuenta -= dt) < 0) { traerMate(); llamaMate = { cuenta: 1.9, late: 0 }; mate.sacude = 1; }
    if (mate !== sobre) mate.mat.propios.resalta.value = 0.5 + 1.9 * Math.sin(Math.PI * Math.min(1, llamaMate.late / 1.3));
  };

  // ───── Lámpara ─────
  const enCasa = () => lampara.malla.position.distanceTo(lampara.hogar.p) < 0.07 && V(0, 1, 0).applyQuaternion(lampara.malla.quaternion).y > 0.95;
  const alumbra = () => prendida && !lamparaRota;
  const romperLampara = (sonar = true) => {
    lamparaRota = true;
    lampara.malla.geometry = formaLampara[1];
    globo.setEnabled(false);
    if (!sonar) return;
    const p = lampara.malla.position.clone();
    vidrio(1);
    esparcir(astillas.globo, 70, p, 0.2, V().copy(lampara.cuerpo.linvel() as THREE.Vector3).multiplyScalar(0.3).add(V(0, 0.9, 0.2)), 2.4);
    for (let i = 0; i < 5; i++) part.emitir("chispa", p, 0.012, 0.5 + Math.random() * 0.4, V(azar(1.4), 1 + Math.random(), azar(0.6)));
    guardarEstado();
  };
  /** Se le raja la pantalla, pero anda. */
  const romperCelu = (sonar = true) => {
    celuRoto = true;
    celu.malla.geometry = formaCelu[1];
    if (!sonar) return;
    rajadura();
    esparcir(astillas.globo, 9, celu.malla.position.clone(), 0.05, V(0, 0.9, 0.2), 1.3);
    guardarEstado();
  };
  const arreglarCelu = () => { celuRoto = false; celu.malla.geometry = formaCelu[0]; };
  const arreglarLampara = () => { lamparaRota = false; prendida = true; lampara.malla.geometry = formaLampara[0]; globo.setEnabled(true); };

  // ───── Ventana ─────
  let rafaga = 0;
  const salirVolando = (m: Movil) => { m.estado = "afuera"; m.malla.visible = false; m.cuerpo.setEnabled(false); alarma(); guardarEstado(); };
  const tapado = (x: number, y: number) => cortinas.some((c) => { const d = (x - VENTANA.x) * c.lado, b = limitar((VENTANA.barral - y) / (VENTANA.barral - VENTANA.piso), 0, 1); return d > VENTANA.abierta * (1 - c.x[Math.round(b * NB)]) && d < VENTANA.afuera; });
  /** Las mandarinas pasan por donde ya no hay vidrio. */
  const pasar = (m: Movil) => {
    if (!m.id.startsWith("mandarina") || m === mandarinita) return;
    const p = m.cuerpo.translation(), v = m.cuerpo.linvel();
    if (p.z < 0.13 && v.z < -1.2 && vidrios.en(p.x, p.y)?.estado === 2 && !tapado(p.x, p.y)) salirVolando(m);
  };
  const pegar = (m: Movil, antes: THREE.Vector3) => {
    const p = m.cuerpo.translation(), v = m.cuerpo.linvel();
    if (antes.z > -1.6 || v.z < antes.z * 0.5 || p.z > 0.3 || tapado(p.x, p.y)) return;
    const roto = vidrios.golpear(p.x, p.y, -antes.z);
    if (!roto) return;
    if (roto.estado === 1) { rajadura(); guardarEstado(); return; }
    vidrio(1.2);
    const c = V((roto.x0 + roto.x1) / 2, (roto.y0 + roto.y1) / 2, 0.08);
    for (let i = 0; i < 90; i++) astillas.vidrio.soltar(c.clone().add(V(azar(roto.x1 - roto.x0), azar(Math.min(1.1, roto.y1 - roto.y0)), azar(0.04))).lerp(V(p.x, p.y, 0.08), Math.random() * 0.6), V(azar(1.6), azar(1.4), 0.5 + Math.random() * 1.6));
    rafaga = 3.5;
    if (m.id.startsWith("mandarina") && m !== mandarinita) salirVolando(m); else guardarEstado();
  };

  // ───── Cuadro de la mandarina ─────
  const golpearPorta = () => {
    if (porta.golpes >= GOLPES) return;
    porta.golpes++; porta.tiembla = 0.4;
    const p = porta.malla.position.clone().add(V(0, 0, 0.12));
    p.z = BIB.z + BIB.fondo + 0.04;
    if (porta.golpes < GOLPES) { rajadura(); if (porta.golpes > 1) madera(); esparcir(astillas.vidrio, 5 * porta.golpes, p, 0.12, V(0, 0.5, 0.7), 1); }
    else {
      vidrio(0.8); madera();
      esparcir(astillas.vidrio, 26, p, 0.2, V(0, 0.8, 0.9), 1.8);
      esparcir(astillas.madera, 16, p, 0.22, V(0, 0.8, 0.8), 1.6);
      aparecer(mandarinita, mandarinita.hogar.p, V(-0.5, 2.1, 0.9), V(1, 3, 2));
    }
    ponerPorta();
    guardarEstado();
  };
  function aparecer(m: Movil, p: THREE.Vector3, v: THREE.Vector3, giro: THREE.Vector3) {
    m.estado = "suelto"; m.viaje = undefined; m.malla.visible = true;
    m.cuerpo.setEnabled(true); m.cuerpo.setGravityScale(1, true);
    m.cuerpo.setTranslation(p, true); m.cuerpo.setRotation(new THREE.Quaternion(), true);
    m.cuerpo.setLinvel(v, true); m.cuerpo.setAngvel(giro, true);
    m.malla.position.copy(p);
    despertar();
  }
  function brasa() { return V(PORRO.brasa, 0, 0).applyQuaternion(porro.malla.quaternion).add(porro.malla.position); }
  const porCollider = new Map(moviles.map((m) => [m.cuerpo.collider(0).handle, m]));
  const quemar = (dt: number) => {
    if (!encendido || porro.estado === "guardado") return false;
    const p = brasa(), h = mundo.castRay(new RAPIER.Ray(p, V(0, -1, 0)), 0.03, true, undefined, undefined, undefined, undefined, (c: Collider) => { const m = porCollider.get(c.handle); return !!m && m.dura > 0; });
    if (h) return fuego.apoyar(p, dt, porCollider.get(h.collider.handle)!);
    // Apoyado contra el frente de un mueble: prende el lomo que toca o, si no hay ninguno, la tabla.
    const contra = moviles.find((m) => m.estado === "guardado" && m.dura > 0 && m.malla.visible && (() => { const q = m.malla.position, g = m.malla.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!, dz = p.z - (q.z + b.max.z); return m.clase !== "hoja" ? Math.abs(p.x - q.x) < b.max.x + 0.004 && Math.abs(p.y - q.y) < b.max.y && dz > -0.05 && dz < 0.09 : p.distanceTo(q) < 0.1; })());
    const enMueble = (Math.abs(p.x - BIB.x) < BIB.ancho / 2 + 0.03 && p.z < BIB.z + BIB.fondo + 0.09) || (Math.abs(p.x - MUEBLE.x) < MUEBLE.ancho / 2 + 0.03 && p.y < MUEBLE.alto && p.z < MUEBLE.z + MUEBLE.fondo + 0.09);
    return fuego.apoyar(p, dt, contra ?? null, enMueble);
  };
  const arribaMate = () => V(0, 1, 0).applyQuaternion(mate.malla.quaternion);
  /** Segundos que lleva cayendo yerba por culpa de quien juega (si lo tiró Pochi, no cuenta para el gajo). */
  let goteo = 0, volcado = 0, fuePochi = false;
  const volcar = (dt: number) => {
    if (mate.viaje) return false; // vuelve a su lugar: no se le cae nada
    const a = arribaMate(), ahora = performance.now();
    if (a.y > 0.8) { paradoDesde ||= ahora; if (ahora - paradoDesde > 2200) carga = 1; } else paradoDesde = 0; // parado un ratito, se vuelve a cebar
    if (a.y > 0.4 || carga <= 0) return false;
    carga -= dt / 2.6;
    if (!fuePochi) volcado += dt;
    goteo += dt * 170;
    const boca = mate.malla.position.clone().addScaledVector(a, 0.075), v = V().copy(mate.cuerpo.linvel() as THREE.Vector3).multiplyScalar(0.5).addScaledVector(a, 0.45);
    for (; goteo > 1; goteo--) yerba.soltar(boca.clone().add(V((Math.random() - 0.5) * 0.05, 0, (Math.random() - 0.5) * 0.05)), v);
    return true;
  };

  // ───── Teclado ─────
  const qTec = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), TECLADO.giro), oTec = V(TECLADO.x, 0, TECLADO.z), anchoTecla = (TECLADO.largo - 0.04) / TECLADO.blancas;
  const teclaEn = (punto: number[]) => {
    const d = apuntar(punto), golpe = (y: number) => cam.position.clone().addScaledVector(d, (y - cam.position.y) / d.y).sub(oTec).applyQuaternion(qTec.clone().invert());
    const { zTeclas, largoBlanca: lb, largoNegra: ln, blancas, alto } = TECLADO, x0 = -TECLADO.largo / 2 + 0.02;
    const n = golpe(alto + 0.018), k = Math.round((n.x - x0) / anchoTecla), zn = zTeclas - (lb - ln) / 2, OCT = [0, 2, 4, 5, 7, 9, 11];
    const midi = (i: number) => 48 + 12 * Math.floor(i / 7) + OCT[i % 7];
    if (k > 0 && k < blancas && ![2, 6].includes((k - 1) % 7) && Math.abs(n.x - x0 - k * anchoTecla) < anchoTecla * 0.3 && Math.abs(n.z - zn) < ln / 2) return { midi: midi(k - 1) + 1, x: x0 + k * anchoTecla, w: anchoTecla * 0.28, z: zn, l: ln / 2, y: alto + 0.018 };
    const b = golpe(alto + 0.005), i = Math.floor((b.x - x0) / anchoTecla);
    if (i < 0 || i >= blancas || Math.abs(b.z - zTeclas) > lb / 2 + 0.006) return null;
    return { midi: midi(i), x: x0 + (i + 0.5) * anchoTecla, w: anchoTecla * 0.46, z: zTeclas, l: lb / 2, y: alto + 0.005 };
  };
  let ultimaTecla = -1;
  const tocar = (punto: number[]) => {
    const t = teclaEn(punto);
    if (!t) { ultimaTecla = -1; return false; }
    if (t.midi !== ultimaTecla) {
      ultimaTecla = t.midi;
      sonarTecla(t.midi);
      onTecla([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => enImagen(V(t.x + a * t.w, t.y, t.z + b * t.l).applyQuaternion(qTec).add(oTec))));
    }
    return true;
  };

  // ───── Estado ─────
  let enMano: Movil | null = null, sobre: Movil | null = null, metaNoche = 0, guardar = false, ultimoEstado = "";
  let consejo = false, tocando = false, mimos = 0, cursor: number[] | null = null;
  const deLibro = (m: Movil | null) => (m ? { titulo: "", autor: "", ...m.ficha, disco: m.clase === "vinilo", album: m.album, escritos: m.id === ESCRITOS } : null);
  const lejos = (m: Movil) => m.estado === "afuera" || (m.clase !== "cosa" ? m.estado !== "guardado" && m.estado !== "escena" : m.malla.position.distanceTo(m.hogar.p) > 0.05);
  const avisar = () => {
    // Solo se lee el título de los libros y los discos.
    const t = !fuego.hay() && !enMano && !agarre && !tocando && sobre?.ficha ? sobre : null;
    const xy = t ? enPantalla(t.malla.position.clone().add(V(0, (t.libro ? t.libro.alto / 2 : 0.04) + (t.clase === "vinilo" ? 0.17 : 0), t.estado === "guardado" && t.libro ? t.libro.ancho / 2 : 0))) : [0, 0], n = t?.ficha;
    const e: Estado = { sobre: n ? { titulo: n.titulo, autor: n.autor, x: Math.round(limitar(xy[0], Math.min(150, vw / 2), Math.max(vw / 2, vw - 190))), y: Math.round(xy[1]) } : null, mano: deLibro(enMano), acercado, instrumento: acercado && (foco === "guitarra" || foco === "teclado"), noche: !alumbra(), viajando: !!viaje, dibujado: !!viaje && enLineas, agarrando: !!agarre, fuego: fuego.hay(), sinLampara: lamparaRota, celuRoto, presenta: !!entrada && entrada.paso > 1, senal: null, consejo };
    const g = guia.actual();
    if (g) e.senal = { que: g.que, cenicero: g.que === "porro" && !lejos(porro), lados: paseo.lados() };
    const s = JSON.stringify(e);
    if (s !== ultimoEstado) { ultimoEstado = s; onEstado(e); }
  };
  let porGuardar = 0;

  // ───── La paciencia de Pochi ─────
  /** Tira algo que estaba en su lugar: sale desde ahí con esa velocidad. */
  const tirar = (m: Movil, v: THREE.Vector3, z = 0) => {
    ponerTapa(m);
    viajar(m, 0.18);
    const p = m.malla.position.clone();
    p.z = Math.max(p.z, z);
    m.estado = "suelto";
    m.cuerpo.setEnabled(true); m.cuerpo.setGravityScale(1, true);
    m.cuerpo.setTranslation(p, true); m.cuerpo.setRotation(m.malla.quaternion, true);
    m.cuerpo.setLinvel(v, true); m.cuerpo.setAngvel(V(azar(9), azar(9), azar(9)), true);
  };
  const enSuLugar = (f: (m: Movil) => boolean) => moviles.filter((m) => f(m) && m.malla.visible && m.estado !== "agarrado" && m.estado !== "mano" && !lejos(m));
  const algunos = (ms: Movil[], n: number) => { const i = Math.floor(Math.random() * Math.max(1, ms.length - n)); return ms.slice(i, i + n); };
  const arribaMueble = (x: number) => V(x, MUEBLE.alto + 0.012, MUEBLE.z + MUEBLE.fondo - 0.02), brazo = V(SILLON.x + SILLON.ancho / 2 - 0.16, SILLON.brazo + 0.02, 0.95);
  const hojas = () => enSuLugar((m) => m.clase === "hoja"), fruta = () => enSuLugar((m) => /^mandarina\d/.test(m.id) && m.hogar.p.y > 0.8);
  const vinilosBajos = () => enSuLugar((m) => m.clase === "vinilo" && m.hogar.p.y < MUEBLE.alto && Math.abs(m.hogar.p.x - 0.62) < 0.45), librosBajos = () => enSuLugar((m) => m.clase === "libro" && m.hogar.p.y < 0.9);
  /** Todo lo que sabe romper, en el orden en que se le ocurre. */
  const travesuras: { puede: () => boolean; por: THREE.Vector3[]; mira: THREE.Vector3; hacer: () => void }[] = [
    { puede: () => hojas().length > 0, por: [brazo], mira: V(MONSTERA.x, 0.8, MONSTERA.z), hacer: () => { arrancar(); setTimeout(arrancar, 90); for (const m of hojas().sort(() => Math.random() - 0.5).slice(0, 3)) tirar(m, V(0.5 + azar(1.6), 1.2 + azar(0.6), 1 + azar(0.8))); } },
    { puede: () => !celuRoto && enSuLugar((m) => m === celu).length > 0, por: [brazo, arribaMueble(0.44)], mira: V(CELULAR.x, 0.97, CELULAR.z + 0.03), hacer: () => tirar(celu, V(0.3, 1.3, 2.2)) },
    { puede: () => !lamparaRota && enCasa(), por: [brazo, arribaMueble(0.95)], mira: V(LAMPARA.x, 1, LAMPARA.z + 0.1), hacer: () => tirar(lampara, V(0.35, 1.1, 2.3)) },
    { puede: () => fruta().length > 0, por: [brazo, arribaMueble(0.66)], mira: V(1.02, 1, 0.3), hacer: () => { madera(); for (const m of fruta()) tirar(m, V(0.5 + azar(1.4), 1.3 + azar(0.6), 1.9 + azar(0.8))); } },
    { puede: () => vinilosBajos().length > 0, por: [V(-0.1, 0.02, 1.35), V(0.76, 0.02, 1.02)], mira: V(0.6, 0.4, 0.3), hacer: () => { madera(); for (const m of algunos(vinilosBajos(), 7)) tirar(m, V(azar(1.6), 1 + azar(0.8), 1.5 + azar(0.8)), MUEBLE.z + MUEBLE.fondo + 0.19); } },
    { puede: () => porta.golpes < GOLPES, por: [brazo, arribaMueble(0.9), V(2.02, 1.28, 0.6)], mira: V(PORTA.x, PORTA.y, 0.45), hacer: () => { while (porta.golpes < GOLPES) golpearPorta(); } },
    { puede: () => enSuLugar((m) => m === mate).length > 0, por: [V(MATE.x - 0.33, 0.02, MATE.z + 0.12)], mira: V(MATE.x, 0.1, MATE.z), hacer: () => { fuePochi = true; mate.cuerpo.wakeUp(); mate.cuerpo.setLinvel({ x: 1.3, y: 1, z: 0.3 }, true); mate.cuerpo.setAngvel({ x: 2, y: 0, z: -11 }, true); } },
    { puede: () => librosBajos().length > 0, por: [V(0.3, 0.02, 1.4), V(1.6, 0.02, 0.92)], mira: V(1.75, 0.4, 0.3), hacer: () => { madera(); for (const m of algunos(librosBajos(), 6)) tirar(m, V(azar(1.4) - 0.3, 1.1 + azar(0.7), 1.4 + azar(0.7)), BIB.z + BIB.fondo + 0.14); } },
  ];
  /** Lo que ya se avisó, para no repetirlo en cada cuadro. */
  const logrados = new Set<Logro>();
  const lograr = (id: Logro) => { if (logrados.has(id)) return; logrados.add(id); onLogro(id); };
  /** Se enojó en serio: el gajo se da cuando vuelve de tirar lo que tiró. */
  let enojada = false, caricias = 0, porCalmar = 0;
  const pegarAlAire = () => { bufido(); pochi.enojar(1); pochi.rasgunar(zarpazo); };
  const acariciar = () => {
    if (pochi.ocupada() || !pochi.enCasa() || fuego.hay()) return;
    caricias++;
    guardarEstado();
    // Siempre lo mismo: zarpazo, tarascón y a tirar algo. Si ya no queda nada por tirar, zarpazo.
    const van = (caricias - 1) % 3, cual = van === 2 ? sigue() : undefined;
    clearTimeout(porCalmar);
    porCalmar = window.setTimeout(() => { pochi.enojar(0.3); if (vivo) despertar(); }, 6000);
    if (van === 2) enojada = true; // con la tercera ya se la hizo enojar en serio
    if (cual) {
      maullido(); pochi.enojar(1);
      pochi.romper(cual.por, cual.mira, () => { despertar(); cual.hacer(); guardarEstado(); avisar(); });
    } else if (van === 1) { bufido(); pochi.enojar(1); pochi.tirarTarascon(mordisco); }
    else pegarAlAire();
    despertar();
  };
  /** Las travesuras salen mezcladas, y no se repite ninguna hasta que pasaron todas. */
  let bolsa: typeof travesuras = [];
  const sigue = () => {
    for (let i = 0; i < 2; i++) {
      const k = bolsa.findIndex((t) => t.puede());
      if (k >= 0) return bolsa.splice(k, 1)[0];
      bolsa = travesuras.map((t) => ({ t, n: Math.random() })).sort((a, b) => a.n - b.n).map(({ t }) => t);
    }
  };
  /** Una de las chicas la acarició de más. No cuenta para el gajo: ese hay que ganárselo. */
  const defenderse = (como: Ataque) => {
    mimos = 0;
    bufido(); pochi.enojar(1);
    const pega = como === "mordisco" ? mordisco : zarpazo;
    if (como === "mordisco") pochi.morder(pega); else pochi.rasgunar(pega, -2.4);
    setTimeout(() => { pochi.enojar(caricias ? 0.3 : 0); if (vivo) despertar(); }, 3200);
  };
  const guardarEstado = () => {
    clearTimeout(porGuardar);
    porGuardar = window.setTimeout(() => {
      const o: Record<string, number[]> = {};
      for (const m of moviles) if (m.estado === "suelto" && lejos(m)) { const p = m.cuerpo.translation(), q = m.cuerpo.rotation(); o[m.id] = [p.x, p.y, p.z, q.x, q.y, q.z, q.w].map((n) => +n.toFixed(4)); }
      try { localStorage.setItem(CLAVE, JSON.stringify({ o, c: cortinas.map((c) => +c.meta.toFixed(3)), n: prendida ? 0 : 1, g: caricias, l: lamparaRota ? 1 : 0, p: celuRoto ? 1 : 0, k: porta.golpes, d: cortados, v: vidrios.guardar(), z: moviles.filter((m) => m.estado === "afuera").map((m) => m.id), e: Object.fromEntries(Object.entries(astillas).map(([k, x]) => [k, x.guardar()])), y: yerba.guardar(), f: fuego.guardar(), a: encendido ? 0 : 1, m: +Math.max(0, carga).toFixed(2), w: regadera.nivel() })); } catch { /* sin permiso para guardar: la próxima arranca ordenada */ }
    }, 400);
  };
  const recuperar = () => {
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE) ?? "null");
      if (!d) return;
      for (const m of moviles) {
        if (Array.isArray(d.z) && d.z.includes(m.id) && m.id.startsWith("mandarina")) { m.estado = "afuera"; m.malla.visible = false; m.cuerpo.setEnabled(false); continue; }
        const x = d.o?.[m.id];
        if (!Array.isArray(x) || x.length !== 7 || !x.every(Number.isFinite)) continue;
        m.estado = "suelto";
        m.malla.visible = true;
        m.cuerpo.setEnabled(true);
        m.cuerpo.setTranslation({ x: x[0], y: x[1], z: x[2] }, false);
        m.cuerpo.setRotation({ x: x[3], y: x[4], z: x[5], w: x[6] }, false);
        m.cuerpo.sleep();
        ponerTapa(m);
        if (CLAVES.has(m.id) && tapadoPorMuebles(m)) devolver(m);
      }
      regadera.recuperar(d.w);
      cortinas.forEach((c, i) => { if (Number.isFinite(d.c?.[i])) { c.meta = limitar(d.c[i], -0.1, 1); c.x.fill(c.meta); } });
      prendida = !d.n;
      caricias = Number.isInteger(d.g) ? limitar(d.g, 0, 1e4) : 0;
      pochi.enojar(caricias ? 0.3 : 0);
      if (d.l) romperLampara(false);
      if (d.p) romperCelu(false);
      porta.golpes = Number.isInteger(d.k) ? limitar(d.k, 0, GOLPES) : 0;
      ponerPorta();
      cortados = Number.isInteger(d.d) ? limitar(d.d, 0, 3) : 0;
      munecos.dejar(cortados);
      vidrios.recuperar(d.v);
      for (const [k, x] of Object.entries(astillas)) x.recuperar(d.e?.[k]);
      yerba.recuperar(d.y);
      fuego.recuperar(d.f);
      if (Number.isFinite(d.m)) carga = limitar(d.m, 0, 1);
      if (d.a) { encendido = false; porro.mat.propios.ascua.value = 0; }
    } catch { /* algo viejo o roto: se ignora */ }
  };

  const cargador = new THREE.TextureLoader();
  function ponerTapa(m: Movil) {
    if (!m.tapa || m.conTapa) return;
    m.conTapa = true;
    cargador.load(m.tapa, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      m.mat.propios.mapa.value = t;
      m.mat.propios.conMapa.value = 1;
      despertar();
    }, undefined, () => { m.conTapa = false; });
  }

  const viajar = (m: Movil, dura = 0.45, arco = 0) => { m.viaje = { p: m.malla.position.clone(), q: m.malla.quaternion.clone(), t: 0, dura, arco }; };
  const devolver = (m: Movil) => {
    viajar(m, 0.6);
    m.mat.propios.cerca.value = 0;
    if (enMano === m) enMano = null;
    m.cuerpo.setLinvel(V(), false);
    m.cuerpo.setAngvel(V(), false);
    m.cuerpo.setGravityScale(1, false);
    m.cuerpo.setTranslation(m.hogar.p, false);
    m.cuerpo.setRotation(m.hogar.q, false);
    const cosa = m.clase === "cosa";
    m.estado = cosa ? "suelto" : "guardado";
    m.cuerpo.setEnabled(cosa);
    if (cosa) m.cuerpo.sleep();
    m.malla.visible = m.clase !== "oculto";
    guardarEstado();
  };

  // ───── Agarrar y soltar ─────
  type Agarre = { m?: Movil; c?: Cortina; de?: number; meta: THREE.Vector3; q: THREE.Quaternion; punto: number[]; quieto: number; donde: THREE.Vector3; vuelca: boolean; rastro: [number, number, number][] };
  let agarre: Agarre | null = null, toque: { x: number; y: number; m?: Movil; c?: Cortina; punto: number[]; biblio: boolean; teclado?: boolean; pochi?: boolean; frasco?: string; porta?: boolean; mandarinon?: boolean; guitarra?: boolean; estante?: boolean; planta?: boolean; id: number; movio: boolean; /** Con este dedo se puede mover la vista. */ libre?: boolean; /** Ya estuvo apoyado un rato. */ firme?: boolean; /** Empezó sobre la guitarra, y ya sonó entera. */ rasgueo?: boolean; cuando?: number } | null = null;

  const frascos = FRASCOS.map((f) => ({ ...f, x: BIB.x + f.x, y: BIB.base + f.estante * BIB.paso, z: BIB.z + BIB.fondo - 0.028 - f.r }));
  /** El frasco que está en esa dirección, y a qué distancia. */
  const frascoEn = () => {
    for (const f of frascos) { const p = rayo.ray.intersectBox(new THREE.Box3(V(f.x - f.r, f.y, f.z - f.r), V(f.x + f.r, f.y + f.alto, f.z + f.r)), V()); if (p) return { cepa: f.cepa, d: p.distanceTo(cam.position) }; }
    return null;
  };
  const chocaFijo = (d: THREE.Vector3, sinBiblioteca = false) =>
    mundo.castRayAndGetNormal(new RAPIER.Ray(cam.position, d), 9, true, undefined, undefined, undefined, undefined, (c: Collider) => fis.solidos.has(c.handle) && !(sinBiblioteca && (c.handle === fis.biblioteca || c.handle === fis.mueble)));

  const TALLOS = [V(MONSTERA.x, 0.3, MONSTERA.z), V(MONSTERA.x, 0.85, MONSTERA.z)];
  const hojasPuestas = () => moviles.filter((x) => x.clase === "hoja" && x.estado === "guardado");
  const buscar = (punto: number[]) => {
    const d = apuntar(punto);
    const [h] = rayo.intersectObjects(moviles.filter((m) => m.malla.visible && m.estado !== "escena").map((m) => m.malla), false);
    if (acercado && DISCOS.has(foco)) return { biblio: false };
    if (acercado && foco === "guitarra") return { guitarra: enGuitarra(punto), biblio: false };
    if (acercado && foco === "teclado") return { teclado: !!teclaEn(punto), biblio: false };
    if (!acercado && !h && enGuitarra(punto)) return { guitarra: true, biblio: false };
    if (!acercado && rayo.ray.intersectsBox(cajaEstante) && !(h && h.object.position.z > REPISA.z + 0.6)) return { estante: true, biblio: false };
    const fijo = chocaFijo(d), otro = chocaFijo(d, true), biblio = fijo?.collider.handle === fis.biblioteca && punto[1] > 0.2;
    const m = h && porMalla.get(h.object), fr = acercado && biblio ? frascoEn() : null;
    if (porta.malla.visible) { const [g] = rayo.intersectObject(porta.malla, false); if (g && !(h && h.distance < g.distance) && g.distance < (otro?.timeOfImpact ?? 9)) return { porta: true, biblio: true }; }
    if (fr && !(h && h.distance < fr.d)) return { frasco: fr.cepa, biblio: true };
    // Las hojas solo las arranca Pochi: tocar la planta es regarla. Los discos de la banda que se ven por atrás se pueden sacar igual.
    const entreHojas = () => rayo.ray.distanceSqToSegment(TALLOS[0], TALLOS[1]) < 0.09 ** 2 || hojasPuestas().some((x) => rayo.ray.distanceToPoint(x.malla.position) < 0.07);
    if (m?.estado === "guardado" && (m.clase === "hoja" ? h.distance < (fijo?.timeOfImpact ?? 9) + 0.03 : m.clase === "vinilo" && !m.album && entreHojas())) return { planta: true, biblio: false };
    if (m && (m.estado === "mano" || h.distance < ((m.estado === "guardado" ? otro : fijo)?.timeOfImpact ?? 9) + 0.03)) return { m, biblio: m.estado === "guardado" && m.clase === "libro" };
    // Las hojas tienen agujeros: alcanza con apuntar cerca.
    if (fijo?.collider.handle === fis.maceta || entreHojas()) return { planta: true, biblio: false };
    if (fijo?.collider.handle === fis.mandarinon) return { mandarinon: true, biblio: false };
    if (fijo?.collider.handle === fis.teclado) return { teclado: true, biblio: false };
    if (fijo && fijo.collider.handle === fis.gata.handle) return { pochi: true, biblio: false };
    const t = (VENTANA.z + 0.02 - cam.position.z) / d.z, p = cam.position.clone().addScaledVector(d, t), b = (VENTANA.barral - p.y) / (VENTANA.barral - VENTANA.piso);
    if (b > 0 && b < 1 && t < (fijo?.timeOfImpact ?? 9) + 0.25) {
      // El sillón tapa la parte de abajo.
      if (!(fijo && fijo.timeOfImpact < t - 0.02)) for (const c of cortinas) {
        const x = (p.x - VENTANA.x) * c.lado, adentro = VENTANA.abierta * (1 - c.x[Math.round(b * NB)]);
        if (x > adentro - 0.03 && x < VENTANA.afuera + 0.02 && !fuego.agujero(cortinas.indexOf(c), 1 - (VENTANA.afuera - x) / (VENTANA.afuera - adentro), b)) return { c, biblio: false };
      }
    }
    return { biblio };
  };

  const empezar = (m: Movil, punto: number[]) => {
    consejo = false;
    const que = m === porro ? "porro" : m === lampara ? "luz" : bollos.includes(m) ? "bollos" : m.clase === "vinilo" ? "discos" : m.id.startsWith("mandarina") ? "mandarinas" : null;
    if (que) usar(que);
    ponerTapa(m);
    apuntar(punto);
    const nuevo = m.estado !== "suelto";
    if (nuevo) { viajar(m, 0.35); m.mat.propios.cerca.value = 0; }
    if (enMano === m) enMano = null;
    m.estado = "agarrado";
    m.cuerpo.setEnabled(true);
    m.cuerpo.setGravityScale(0, true);
    const plano = m.clase === "libro" || m.clase === "vinilo", q = plano ? FRENTE.clone() : m === mate || m === lampara || m === mandarinita || m === celu ? new THREE.Quaternion() : m.clase === "hoja" ? new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, 0, 0.3)) : m === porro ? m.hogar.q.clone() : m.malla.quaternion.clone();
    if (m === mate) { usar("mate"); fuePochi = false; mateTraido = false; }
    agarre = { m, meta: V(), q, punto, quieto: 0, donde: V(), vuelca: false, rastro: [] };
    perseguir();
    if (nuevo) { m.cuerpo.setTranslation(agarre.meta, true); m.cuerpo.setRotation(q, true); m.cuerpo.setLinvel(V(), true); m.cuerpo.setAngvel(V(), true); }
    if (acercado) alejar();
    despertar();
  };
  /** Lo agarrado flota un poco por delante de lo que haya debajo del puntero. */
  const perseguir = () => {
    if (!agarre?.m) return;
    const m = agarre.m, d = apuntar(agarre.punto), h = chocaFijo(d), n = h ? V(h.normal.x, h.normal.y, h.normal.z) : V(0, 0, 1);
    // Justo encima del punto señalado (y no más cerca de la cámara): así cae donde uno apunta.
    agarre.meta.copy(cam.position).addScaledVector(d, h?.timeOfImpact ?? 5);
    // Si señaló el frente de un mueble o justo el borde, va un poco más adentro, donde se apoye entero.
    const alto = 0.42, piso = (p: THREE.Vector3) => { const c = mundo.castRay(new RAPIER.Ray(V(p.x, p.y + alto, p.z), V(0, -1, 0)), 3, false, undefined, undefined, undefined, undefined, (x: Collider) => fis.solidos.has(x.handle)); return c && c.timeOfImpact > 0 ? p.y + alto - c.timeOfImpact : -1; };
    // El porro, los libros y los vinilos sí se arriman al frente de los muebles.
    const enBiblio = h?.collider.handle === fis.biblioteca, enMueble = h?.collider.handle === fis.mueble;
    const alFrente = n.z > 0.5 && agarre.meta.y < (enBiblio ? BIB.alto : MUEBLE.alto) - 0.04 && (m === porro ? enBiblio || enMueble : m.clase === "vinilo" ? enMueble : m.clase === "libro" && enBiblio);
    if (h && !alFrente) for (const adentro of n.y > 0.6 ? [0, 0.1, 0.2] : [0.2, 0.3]) {
      const o = agarre.meta.clone().add(n.y > 0.6 ? V(0, 0, -adentro) : n.clone().multiplyScalar(-adentro)), y = piso(o);
      if (y > o.y - 0.03 && Math.abs(piso(o.clone().add(V(0, 0, 0.13))) - y) < 0.06) { agarre.meta.copy(o).y = y; n.set(0, 1, 0); break; }
    }
    agarre.meta.addScaledVector(n, m.clase === "libro" || m.clase === "vinilo" ? 0.21 : m === mate || m === lampara ? 0.2 : m === porro ? (n.z > 0.5 ? 0.02 : 0.05) : 0.13);
    // Si está sobre una cortina, va por delante de la tela.
    const tela = (VENTANA.z - cam.position.z) / d.z, pt = cam.position.clone().addScaledVector(d, tela);
    if (tela < (h?.timeOfImpact ?? 9) && pt.y > VENTANA.piso && pt.y < VENTANA.barral && cortinas.some((c) => { const x = (pt.x - VENTANA.x) * c.lado; return x < VENTANA.afuera && x > VENTANA.abierta * (1 - c.meta); })) agarre.meta.copy(pt).z = VENTANA.z + (m === porro ? 0.06 : 0.16);
    agarre.meta.z = Math.min(agarre.meta.z, 1.85);
    guardar = ((m.clase === "libro" && h?.collider.handle === fis.biblioteca) || (m.clase === "vinilo" && h?.collider.handle === fis.mueble)) && n.z > 0.5;
  };
  /** Si el puntero venía rápido, lo tira hacia donde iba: así se le pega a la ventana desde cualquier lado. */
  const revolear = (a: Agarre) => {
    const m = a.m!, ya = performance.now(), r = a.rastro.filter((x) => ya - x[0] < 130);
    if (r.length < 2 || m === porro || m === mate || m.clase === "hoja") return null;
    const [t0, x0, y0] = r[0], [t1, x1, y1] = r[r.length - 1], s = Math.max(0.016, (t1 - t0) / 1000), vx = (x1 - x0) / s, vy = (y1 - y0) / s;
    if (Math.hypot(vx, vy * 0.5625) < 0.55) return null;
    const punto = [limitar(x1 + limitar(vx * 0.02, -0.03, 0.03), 0.03, 0.97), limitar(y1 + limitar(vy * 0.02, -0.03, 0.03), 0.05, 0.97)], d = apuntar(punto), h = chocaFijo(d), de = V().copy(m.cuerpo.translation() as THREE.Vector3);
    const meta = cam.position.clone().addScaledVector(d, h?.timeOfImpact ?? 5), T = limitar(meta.distanceTo(de) / 7, 0.05, 0.42), v = meta.sub(de).divideScalar(T);
    v.y += 4.9 * T;
    if (h && h.normal.z > 0.6) v.z = Math.min(v.z, -4.6);
    return v.clampLength(0, 9);
  };
  const soltar = (suavecito = false) => {
    const a = agarre;
    agarre = null;
    if (a?.m) {
      const m = a.m;
      if (guardar && !revolear(a)) { guardar = false; devolver(m); return; }
      m.estado = "suelto";
      m.cuerpo.setGravityScale(1, true);
      const v = V().copy(m.cuerpo.linvel() as THREE.Vector3).multiplyScalar(suavecito ? 0 : 0.55).clampLength(0, 3.6), tiro = suavecito ? null : revolear(a);
      if (tiro) v.copy(tiro);
      m.cuerpo.setLinvel(v, true);
      if (tiro && m.clase !== "libro" && m.clase !== "vinilo") m.cuerpo.setAngvel({ x: -6, y: azar(4), z: -v.x }, true);
      // La parte de arriba se va para atrás: así casi siempre cae con la tapa a la vista.
      const plano = m.clase === "libro" || m.clase === "vinilo";
      if (plano && suavecito) { m.cuerpo.setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.25, 0, (Math.random() - 0.5) * 0.5)).multiply(FRENTE), true); m.cuerpo.setAngvel(V(), true); }
      else if (plano) m.cuerpo.setAngvel({ x: -2.4 - Math.random(), y: (Math.random() - 0.5) * 1.5, z: -v.x * 0.5 }, true);
    }
    guardar = false;
    guardarEstado();
  };
  const mostrar = (m: Movil) => {
    if (m.clase === "vinilo") usar("discos");
    ponerTapa(m);
    viajar(m, 0.7);
    m.estado = "mano";
    m.cuerpo.setEnabled(false);
    m.mat.propios.cerca.value = 1;
    enMano = m;
    if (acercado) alejar();
    despertar();
  };
  // ───── El estuche del disco que suena ─────
  /** Contra la pared, al lado del tocadiscos: justo adelante del que está pintado en el fondo. */
  const A_LA_VISTA: Pose = { p: V(MUEBLE.x - 0.035, MUEBLE.alto + 0.186, MUEBLE.z + 0.112), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0.06, 0)).multiply(FRENTE) };
  const formas = new Map<Movil, { lleno: THREE.BufferGeometry; vacio: THREE.BufferGeometry }>();
  /** Con el disco adentro o vacío. */
  const llenar = (m: Movil, lleno: boolean) => {
    if (!formas.has(m)) formas.set(m, { lleno: m.malla.geometry, vacio: geometriaVinilo(VINILOS.find((v) => v.id === m.id)!, true) });
    m.malla.geometry = formas.get(m)![lleno ? "lleno" : "vacio"];
  };
  let exhibido: Movil | null = null;
  /** Deja a la vista el estuche de ese disco, y el que estaba vuelve al mueble. Si alguno anda suelto por el cuarto, se queda donde está. */
  const exhibir = (m: Movil | null) => {
    if (m === exhibido) return;
    const a = exhibido;
    exhibido = m;
    if (a) { llenar(a, true); a.hogar = a.estante!; a.estante = undefined; if (a.estado === "guardado") viajar(a, 0.9, 0.5); }
    if (m) { ponerTapa(m); llenar(m, false); m.estante = m.hogar; m.hogar = A_LA_VISTA; if (m.estado === "guardado") viajar(m, 0.9, a ? 0.5 : 0.1); }
    despertar();
  };
  /** La entrada, en segundos: el estuche sale del mueble, viene, se deja mirar, larga el disco y se va a su lugar. */
  const PASOS = { viene: 0.75, larga: 2.6, seVa: 3.6 } as const;
  let entrada: { m: Movil; de: THREE.Vector3; t: number; paso: number; tapa: string; listo: () => void; luego?: Puesto } | null = null;
  /** La vista se acerca apenas, despacio, y vuelve. `lento` dura hasta que volvió. */
  let asomo = 0, lento = false;
  /** A qué distancia se muestra algo del tamaño de un estuche, para que no pase de esa parte del ancho de la pantalla. */
  const aQue = (parte: number, d: number) => Math.max(d, (0.34 * Hc * vw) / (vista.w * 2 * Math.tan((CAM.fov * Math.PI) / 360) * parte * vw));
  /** El estuche en primer plano: siempre se ve del mismo tamaño, aunque la vista esté cerca de algo. */
  const enPrimerPlano = (o: Pose) => {
    const h = (vista.w * vh) / vw, t = performance.now() / 1000, p = parada();
    // Con la pantalla parada va a la izquierda, para que se vea salir el disco.
    o.p.copy(cam.position).addScaledVector(dirDe((vista.x + vista.w * (p ? 0.3 : 0.46)) / Wc, (vista.y + h * (p ? 0.36 : 0.47)) / Hc), aQue(p ? 0.48 : 1, 1.3 * Math.max(1, Hc / vh) * (vw / vista.w)));
    o.q.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.2 + Math.sin(t * 0.9) * 0.05, 0))).multiply(FRENTE);
  };
  /** El disco adentro del estuche, y cuánto se deslizó hacia afuera. */
  const ACOSTADO = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2);
  const enEstuche: Lugar = () => {
    const { m, t } = entrada ?? { m: exhibido!, t: 9 }, k = suave(limitar((t - PASOS.larga) / 0.85, 0, 1));
    const o: Pose = { p: V(), q: new THREE.Quaternion() };
    if (m.estado === "escena") { o.p.copy(m.malla.position); o.q.copy(m.malla.quaternion); } else enPrimerPlano(o);
    return { p: o.p.add(V(0, 0, -0.03 - 0.27 * k).applyQuaternion(o.q)), q: o.q.clone().multiply(ACOSTADO), escala: 0.9 };
  };
  const deTapa = (tapa: string) => moviles.find((m) => m.clase === "vinilo" && m.tapa === tapa) ?? null;
  const presentar = (tapa: string, listo: () => void) => {
    if (entrada?.tapa === tapa) { entrada.listo = listo; return; }
    cortarEntrada();
    const m = deTapa(tapa);
    // Si justo lo tienen en la mano, el disco llega solo.
    if (!m || m.estado === "mano" || m.estado === "agarrado") { tocadiscos.traer(tapa, null, () => { apoyarDisco(); listo(); }); exhibir(m); despertar(); return; }
    ponerTapa(m);
    m.cuerpo.setEnabled(false);
    m.viaje = undefined;
    m.sale = 0;
    entrada = { m, de: m.malla.position.clone(), t: -0.45, paso: m.estado === "guardado" ? 0 : 1, tapa, listo };
    m.estado = "escena";
    if (sobre === m) sobre = null;
    despertar();
  };
  /** Se eligió otro disco: el estuche vuelve al mueble. */
  const cortarEntrada = () => {
    if (!entrada) return;
    const { m } = entrada;
    entrada = null;
    asomo = 0;
    if (m.estado !== "escena") return;
    llenar(m, true);
    m.mat.propios.cerca.value = 0;
    m.estado = "guardado";
    viajar(m, 0.8);
  };
  const pasoEntrada = (dt: number) => {
    asomo = Math.max(0, asomo - dt);
    if (!entrada) return asomo > 0;
    const e = entrada, { m } = e;
    const toca = (n: number, cuando: number) => e.paso === n && e.t >= cuando && !!++e.paso;
    e.t += dt;
    if (toca(0, 0)) sacarEstuche();
    if (toca(1, PASOS.viene)) {
      acercarEstuche(); viajar(m, 1); m.mat.propios.cerca.value = 1;
      if (!acercado && !calmo && vista.k < 0.02) { foco = "tocadiscos"; asomo = 7; lento = true; }
    }
    if (toca(2, PASOS.larga)) {
      deslizarDisco(); llenar(m, false);
      tocadiscos.traer(e.tapa, enEstuche, () => {
        if (entrada !== e) return;
        entrada = null;
        apoyarDisco();
        if (e.luego) tocadiscos.poner(e.luego);
        e.listo();
      });
    }
    if (toca(3, PASOS.seVa)) { m.mat.propios.cerca.value = 0; m.estado = "guardado"; exhibir(m); viajar(m, 1, 0.1); setTimeout(() => { if (vivo) apoyarEstuche(); }, 820); }
    return true;
  };

  const acercar = (a: keyof typeof FOCOS = "biblioteca") => { foco = a; acercado = true; lento = false; asomo = 0; paneo = paneoY; despertar(); };
  const alejar = () => { acercado = false; sobre = null; despertar(); };

  const mirarCelu = () => { const [x, y] = enPantalla(celu.malla.position); onCelular(x, y); };
  const desarrugar = (cual = bollos[0]) => { usar("bollos"); arrugado(); const [x, y] = enPantalla(cual.malla.position); onBollo(x, y); };

  // ───── Puntero ─────
  const enBoton = (e: Event) => (e.target as Element).closest?.("[data-ui]");
  let plantaMarcada = false;
  const marcar = (h: { planta?: boolean; mandarinon?: boolean; m?: Movil; c?: Cortina; biblio: boolean; teclado?: boolean; pochi?: boolean; frasco?: string; porta?: boolean; guitarra?: boolean; estante?: boolean }) => {
    if (piezasEstante[0].mat.propios.resalta.value !== (h.estante ? 0.35 : 0)) { for (const x of piezasEstante) x.mat.propios.resalta.value = h.estante ? 0.35 : 0; despertar(); }
    if (plantaMarcada !== !!h.planta) { plantaMarcada = !!h.planta; for (const x of hojasPuestas()) x.mat.propios.resalta.value = plantaMarcada ? 0.35 : 0; despertar(); }
    const m = h.m;
    const nuevo = m && (acercado || m.estado !== "guardado" || m.clase !== "libro") ? m : null;
    if (nuevo !== sobre) { if (sobre) sobre.mat.propios.resalta.value = 0; sobre = nuevo; if (nuevo && nuevo.estado !== "mano") nuevo.mat.propios.resalta.value = 0.4; despertar(); }
    marco.dataset.cursor = agarre || toque?.movio ? "agarrando" : h.porta || h.planta || h.mandarinon ? "tocar" : h.m?.estado === "guardado" && h.m.clase === "libro" && !acercado ? "acercar" : h.m || h.c ? "agarrar" : (h.biblio || h.teclado || h.guitarra || h.estante) && !acercado ? "acercar" : h.teclado || h.guitarra || h.frasco ? "tocar" : h.pochi ? "acariciar" : "";
    marco.classList.toggle("sobre-movil", !!(h.m || h.c || h.biblio || h.teclado || h.pochi || h.porta || h.guitarra || h.estante || h.planta || h.mandarinon));
  };
  let previo: number[] | null = null;
  let relojAcordes = 0;
  const sonar = (son: number[], cuando: number) => {
    const { van, completo } = pulsar(son, cuando);
    if (completo) setTimeout(() => { if (vivo) lograr("sensei"); }, 1600);
    onCuerdas(son, van);
    clearTimeout(relojAcordes);
    relojAcordes = window.setTimeout(() => onCuerdas([], 0), ESPERA);
  };
  /** `cuando` es el momento del gesto y no el de atenderlo: si el cuarto va lento, los avisos llegan tarde y todos juntos, y el ritmo sería otro. */
  const rasguear = (p: number[], cuando: number) => {
    if (previo && acercado && foco === "guitarra") {
      const son: number[] = [];
      cuerdas.forEach(([a, b], i) => {
        const lado = (q: number[]) => (b[0] - a[0]) * (q[1] * 100 - a[1]) - (b[1] - a[1]) * (q[0] * 100 - a[0]), y = ((p[1] + previo![1]) / 2) * 100;
        if (lado(p) * lado(previo!) < 0 && y > a[1] && y < b[1]) son.push(i);
      });
      if (son.length) sonar(p[0] < previo[0] ? son.reverse() : son, cuando);
    }
    previo = p;
  };

  // Con los dedos, arrastrar mueve la vista; para llevarse algo hay que dejar el dedo apoyado un instante. Con dos dedos se acerca y se aleja.
  const APOYADO = 280, dedos = new Map<number, [number, number]>();
  let pellizco = 0, llevando: { x: number; y: number; rastro: [number, number, number][] } | null = null, apoyo = 0, toqueVacio = { t: -1e9, x: 0, y: 0 }, ultimo: { clientX: number; clientY: number } | null = null;
  /** Arrastrar mueve la vista: el cuarto no entra entero, o se están mirando los estantes. */
  const seDesliza = () => (acercado ? foco === "biblioteca" : paseo.puede());
  const entreDedos = () => { const [[ax, ay], [bx, by]] = [...dedos.values()]; return { x: (ax + bx) / 2, y: (ay + by) / 2, d: Math.max(20, Math.hypot(ax - bx, ay - by)) }; };
  /** Un dedo tapa mucho: si no le dio a nada, vale la cosa suelta que tenga más cerca. */
  const buscarDedo = (e: PointerEvent, punto: number[]) => {
    const h = buscar(punto);
    if (h.m || (acercado && foco !== "biblioteca") || Object.entries(h).some(([k, v]) => v && k !== "biblio" && k !== "planta") || (e.target as Element).closest?.("a")) return h;
    const alcance = (e.target as Element).closest?.(".objeto") ? 19 : 26; // sobre algo que también se toca, menos
    const [x, y] = enPagina(e), cerca = moviles.filter((m) => m.malla.visible && m.clase === "cosa" && (m.estado === "suelto")).map((m) => { const [a, b] = enPantalla(m.malla.position); return { m, a, b, d: Math.hypot(a - x, b - y) }; }).filter((c) => c.d < alcance).sort((a, b) => a.d - b.d);
    for (const c of cerca) { const otro = buscar(lugar({ clientX: c.a, clientY: c.b })); if (otro.m === c.m) return otro; }
    return h;
  };
  const apoyar = () => {
    const t = toque;
    if (!t || t.movio || llevando || pellizco) return;
    t.firme = true;
    if (t.m || t.c) { t.movio = true; navigator.vibrate?.(12); }
    if (t.m) empezar(t.m, t.punto); else if (t.c) correrTela(t.c, t.punto, t.punto);
  };
  const correrTela = (c: Cortina, de: number[], punto: number[]) => {
    const p = enCortina(de);
    agarre = { c, de: Math.abs(p.x) - VENTANA.abierta * (1 - c.meta), meta: V(), q: new THREE.Quaternion(), punto, quieto: 0, donde: V(), vuelca: false, rastro: [] };
    c.fila = Math.round(limitar((VENTANA.barral - p.y) / (VENTANA.barral - VENTANA.piso), 0, 1) * NB);
  };
  /** Devuelve si el movimiento era para mover la vista. */
  const moverVista = (e: PointerEvent) => {
    if (e.pointerType !== "touch" || !dedos.has(e.pointerId)) return false;
    const antes = pellizco ? entreDedos() : null;
    ultimo = { clientX: e.clientX, clientY: e.clientY };
    dedos.set(e.pointerId, enPagina(e));
    if (antes) {
      if (dedos.size < 2 || pellizco < 0) return true;
      const ya = entreDedos();
      if (acercado) { if (ya.d / pellizco < 0.75) { alejar(); pellizco = -1; } }
      else { paseo.correr(ya.x - antes.x, ya.y - antes.y); paseo.pellizcar(ya.x, ya.y, ya.d / antes.d); }
      despertar();
      return true;
    }
    const [x, y] = enPagina(e);
    if (!llevando && toque?.libre && !toque.movio && !toque.firme && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 8) {
      clearTimeout(apoyo);
      toque.movio = true;
      const suelta = !acercado && toque.m?.estado === "suelto" ? toque.m : null;
      // Hacia arriba no hay cuarto para ver: es que se la quiere llevar.
      if (suelta && toque.y - e.clientY > Math.abs(e.clientX - toque.x)) { toque.firme = true; navigator.vibrate?.(12); empezar(suelta, toque.punto); return false; }
      if (suelta) avisarQueSeMueve(suelta);
      // Desde donde se apoyó: si el teléfono viene lento, el primer aviso llega con el dedo ya lejos, y ese tramo se perdería.
      const [x0, y0] = enPagina({ clientX: toque.x, clientY: toque.y }), k = 8 / Math.max(8, Math.hypot(x - x0, y - y0));
      llevando = { x: x0 + (x - x0) * k, y: y0 + (y - y0) * k, rastro: [] };
      if (!acercado) usar("costado");
      asomo = 0; // la entrada ya no lo acerca: ahora la vista la lleva el dedo
    }
    if (!llevando) return !!toque?.libre && !toque.movio && !toque.firme;
    if (acercado) paneoY = limitar(paneoY - (y - llevando.y) / (vh * 0.7), 0, 1);
    else paseo.correr(x - llevando.x, y - llevando.y);
    [llevando.x, llevando.y] = [x, y];
    // Con la hora de cada movimiento y no la de cuando se lo atiende: si no, en un teléfono lento el envión saldría mal.
    const juntos = e.getCoalescedEvents?.() ?? [];
    for (const m of juntos.length ? juntos : [e]) llevando.rastro.push([m.timeStamp, ...enPagina(m)]);
    llevando.rastro.splice(0, llevando.rastro.length - 24);
    despertar();
    return true;
  };
  /** Se levantó un dedo. Devuelve si estaba moviendo la vista. */
  const soltarVista = (e: PointerEvent) => {
    clearTimeout(apoyo);
    if (!dedos.delete(e.pointerId)) return false;
    ultimo = null;
    const ya = e.timeStamp, r = llevando?.rastro.filter((p) => ya - p[0] < 90) ?? [], [a, b] = [r[0], r[r.length - 1]], s = r.length > 1 ? Math.max(0.012, (b[0] - a[0]) / 1000) : 0;
    if (!dedos.size && !acercado && !agarre) { paseo.soltar(s && (b[1] - a[1]) / s, s && (b[2] - a[2]) / s); despertar(); }
    if (pellizco) { if (!dedos.size) pellizco = 0; comerClic = performance.now(); return true; }
    if (!llevando) return false;
    llevando = null; toque = null;
    comerClic = performance.now();
    despertar();
    return true;
  };

  // ───── Enseñar qué se puede hacer ─────
  const sabe = new Set<string>();
  try { for (const q of JSON.parse(localStorage.getItem(CLAVE_SABE) ?? "[]")) sabe.add(q); } catch { /* sin lugar donde guardar, se enseña cada vez */ }
  const guia = crearGuia(sabe);
  const usar = (que: Que | "costado" | "mover") => {
    if (!guia.aprendio(que)) return;
    if (que === "mover") consejo = false;
    try { localStorage.setItem(CLAVE_SABE, JSON.stringify([...sabe])); } catch { /* lo mismo */ }
  };
  let asomado = false, tranquilo = 0, intentos = 0, relojConsejo = 0;
  const VINILOS_M = moviles.filter((m) => m.clase === "vinilo"), HOJAS_M = moviles.filter((m) => m.clase === "hoja"), MANDARINAS = moviles.filter((m) => /^mandarina\d/.test(m.id));
  const senaladas = (que?: Senal) => {
    if (!que) return [];
    if (que === "discos" || que === "planta") return (que === "discos" ? VINILOS_M : HOJAS_M).filter((m) => m.estado === "guardado" && m !== exhibido);
    const ms = que === "bollos" ? bollos : que === "porro" ? [porro] : que === "mate" ? [mate] : que === "luz" && !lamparaRota ? [lampara] : que === "mandarinas" ? MANDARINAS.filter((m) => m.malla.position.y < 0.3) : [];
    return ms.filter((m) => m.estado === "suelto" && m.malla.visible);
  };
  const LUGAR_FOTOS = cam.position.clone().addScaledVector(dirDe(0.538, 0.412), 4);
  /** Lo que brilla y no es un objeto suelto: el estante de los muñecos y el cuadro de la mandarina. */
  const fijas = (que?: Senal) => (que === "munecos" ? piezasEstante : que === "cuadro" && porta.golpes < GOLPES ? [porta] : []);
  const lugarDe = (que: Que) => (que === "munecos" ? cajaEstante.getCenter(V()) : que === "cuadro" ? (porta.golpes < GOLPES ? porta.malla.position : undefined) : que === "fotos" ? LUGAR_FOTOS : que === "discos" ? V(MUEBLE.x, 0.6, MUEBLE.z + MUEBLE.fondo) : que === "planta" ? V(MONSTERA.x, 0.75, MONSTERA.z) : que === "letras" ? V(CUADERNO.x, 0.03, CUADERNO.z) : que === "tocadiscos" ? V(TOCADISCOS.x, TOCADISCOS.y + 0.1, TOCADISCOS.z) : senaladas(que)[0]?.malla.position);
  const seSenala = (que: Senal) => {
    if (que === "costado") return paseo.lados().some(Boolean);
    const p = lugarDe(que), [x, y] = p ? enPantalla(p) : [-1, -1];
    return x > 20 && x < vw - 20 && y > 40 && y < vh - 10;
  };
  const guiar = (dt: number) => {
    if (dormido || entrada || asomo || lento || vista.k || agarre || toque || acercado || enMano || viaje || inactivo() || document.hidden || fuego.hay()) { tranquilo = 0; if (guia.actual()) { guia.interrumpir(); despertar(); } return; }
    tranquilo += dt;
    // Recién entrado, el cuarto se asoma una vez hacia el costado.
    if (!asomado && tranquilo > 1.2) { asomado = true; if (!sabe.has("costado") && !calmo) { paseo.asomar(); despertar(); } }
    if (!guia.paso(dt, seSenala)) return;
    brillo = 0;
    const que = guia.actual()?.que;
    tocadiscos.resaltar(que === "tocadiscos");
    if (que === "mandarinas" || que === "planta") for (const m of senaladas(que)) m.sacude = 1; // están lejos una de otra: un reflejo solo no se les nota. La planta se mece
    if (que === "porro" || que === "mate") senaladas(que)[0].sacude = 1;
    if (que === "cuadro") porta.tiembla = 0.4;
    despertar();
  };
  /** Cuánto hace que brilla lo señalado, en segundos. */
  let brillo = 0, pitaba = false, titila = 0, brillaban: Movil[] = [], fijasAntes: ReturnType<typeof fijas> = [];
  const DURA_REFLEJO = 1.3;
  const reflejar = (dt: number) => {
    const ms = senaladas(guia.actual()?.que), libre = (m: Movil) => m !== sobre && !(plantaMarcada && m.clase === "hoja");
    if (ms.length !== brillaban.length || ms[0] !== brillaban[0]) {
      for (const m of brillaban) { m.mat.propios.refleja.value = 0; if (libre(m)) m.mat.propios.resalta.value = 0; }
      for (const m of ms) m.mat.propios.refleja.value = 1;
      brillaban = ms;
    }
    // Lo oscuro o desparejo además se ilumina entero; la lámpara, que ya es toda luz, titila.
    const late = ms.length ? Math.sin(Math.PI * Math.min(1, brillo / 1.4)) : 0;
    if (ms[0] && ms[0] !== porro && !bollos.includes(ms[0])) for (const m of ms) if (libre(m)) m.mat.propios.resalta.value = late * (MANDARINAS.includes(m) || m === mate ? 1.8 : 0.6);
    titila = ms[0] === lampara ? late : 0;
    const fs = fijas(guia.actual()?.que);
    if (fs.length) { const k = Math.sin(Math.PI * Math.min(1, (brillo += dt) / 1.4)); for (const f of fs) f.mat.propios.resalta.value = k * 1.1; }
    else for (const f of fijasAntes) f.mat.propios.resalta.value = 0;
    fijasAntes = fs;
    // El porro es muy finito para un reflejo: se sacude, y la brasa se aviva como en una pitada.
    const pita = ms.includes(porro) ? Math.sin(Math.PI * Math.min(1, brillo / 1.4)) : 0;
    if (pita || pitaba) {
      porro.mat.propios.resalta.value = pita * 2.4;
      marco.style.setProperty("--pita", encendido ? pita.toFixed(2) : "0");
      if (encendido && porro.mat.propios.carbon.value < 0.01) porro.mat.propios.ascua.value = 1 + pita * 4;
    }
    pitaba = pita > 0;
    if (!ms.length) return;
    brillo += dt;
    const xs = ms.map((m) => m.malla.position.x + m.malla.position.y * 0.6), a = Math.min(...xs) - 0.16, b = Math.max(...xs) + 0.16;
    u.reflejo.value = a + (b - a) * Math.min(1, brillo / DURA_REFLEJO);
  };
  const relojGuia = window.setInterval(() => guiar(0.25), 250);
  /** Quiso llevárselo deslizando: la cosa se sacude y, a la segunda, se explica con palabras. */
  const avisarQueSeMueve = (m: Movil) => {
    if (sabe.has("mover")) return;
    m.sacude = 1;
    if (++intentos % 2 || intentos > 4) return;
    consejo = true;
    clearTimeout(relojConsejo);
    relojConsejo = window.setTimeout(() => { consejo = false; despertar(); }, 4500);
  };

  const abajo = (e: PointerEvent) => {
    habilitarSonido();
    if (e.button || enBoton(e) || inactivo()) return;
    const conDedo = e.pointerType === "touch";
    if (conDedo) {
      if (e.isPrimary) { dedos.clear(); pellizco = 0; llevando = null; }
      paseo.frenar();
      dedos.set(e.pointerId, enPagina(e));
      if (dedos.size > 1) { // el segundo dedo: lo que se estaba haciendo con uno se deja
        clearTimeout(apoyo);
        if (agarre) soltar(true);
        toque = llevando = null; tocando = false;
        if (dedos.size === 2) { pellizco = entreDedos().d; asomo = 0; }
        return;
      }
    }
    const punto = lugar(e), h: ReturnType<typeof buscar> = soloMirar() ? { biblio: false } : conDedo ? buscarDedo(e, punto) : buscar(punto);
    guia.interrumpir(Object.values(h).some((x) => x) || !!(e.target as Element).closest?.(".objeto, a"));
    despertar();
    if (enMano && h.m !== enMano) { // con un libro en la mano, tocar un lugar es dejarlo ahí
      const m = enMano;
      empezar(m, punto);
      toque = { x: e.clientX, y: e.clientY, m, punto, biblio: false, id: e.pointerId, movio: true };
      marco.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    toque = { x: e.clientX, y: e.clientY, ...h, punto, id: e.pointerId, movio: false, libre: conDedo && seDesliza(), cuando: e.timeStamp };
    if (toque.libre) { clearTimeout(apoyo); apoyo = window.setTimeout(apoyar, APOYADO); }
    if (h.teclado && acercado) tocando = tocar(punto);
    previo = punto;
    // Un toque es un rasguido entero: una cuerda sola, con el dedo, no suena a nada.
    if (h.guitarra && acercado && foco === "guitarra") { toque.rasgueo = true; sonar(cuerdas.map((_, i) => i), e.timeStamp); }
    if (h.m || h.c || h.biblio || h.teclado || h.pochi || h.porta || h.guitarra || h.estante || h.planta || h.mandarinon) { marco.setPointerCapture(e.pointerId); e.preventDefault(); }
    else if (acercado) toque.biblio = false;
  };
  const mover = (e: PointerEvent) => {
    if (inactivo()) return;
    if (moverVista(e) || soloMirar()) return;
    const punto = lugar(e);
    if (e.pointerType !== "touch" || (toque && !toque.libre)) paneoY = limitar((enPagina(e)[1] / vh - 0.15) / 0.7, 0, 1);
    if (acercado) despertar();
    cursor = punto;
    // Entre cuadro y cuadro el navegador junta los movimientos: se miran todos, para no perder una ida y vuelta rápida.
    const juntos = e.getCoalescedEvents?.() ?? [];
    if (toque?.rasgueo && !toque.movio) previo = punto; // el temblor del dedo no suma cuerdas
    else for (const x of juntos.length ? juntos : [e]) rasguear(lugar(x), x.timeStamp);
    if (tocando) { tocar(punto); return; }
    if (toque && !toque.movio && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 6) {
      toque.movio = true;
      if (toque.m) empezar(toque.m, punto);
      else if (toque.c) correrTela(toque.c, toque.punto, punto);
    }
    if (agarre) {
      agarre.punto = punto;
      agarre.rastro.push([performance.now(), punto[0], punto[1]]);
      if (agarre.rastro.length > 12) agarre.rastro.shift();
      if (agarre.c) agarre.c.meta = limitar(1 - (enCortina(punto).x * agarre.c.lado - agarre.de!) / VENTANA.abierta, -0.1, 1);
      despertar();
      marcar({ biblio: false, m: agarre.m, c: agarre.c });
    } else if (e.pointerType !== "touch" || toque?.pochi) { const h = enBoton(e) ? { biblio: false } : buscar(punto); marcar(h); }
    avisar();
  };
  const enCortina = (punto: number[]) => { const d = apuntar(punto); return cam.position.clone().addScaledVector(d, (VENTANA.z + 0.02 - cam.position.z) / d.z).sub(V(VENTANA.x)); };
  const arriba = (e: PointerEvent) => {
    if (soltarVista(e)) return;
    const t = toque;
    if (!t || t.id !== e.pointerId) return;
    toque = null;
    if (tocando) { tocando = false; ultimaTecla = -1; comerClic = performance.now(); avisar(); return; }
    const quieto = Math.hypot(e.clientX - t.x, e.clientY - t.y) < 6;
    // Si el teléfono viene lento, un toque corto puede llegar tarde y pasar por un dedo apoyado: vale la hora en que se levantó.
    if (t.firme && quieto && e.type === "pointerup" && e.timeStamp - t.cuando! < APOYADO) {
      if (agarre?.m && agarre.m.clase !== "cosa") { const { m } = agarre; agarre = null; guardar = false; devolver(m); } else if (agarre) soltar(true);
      t.movio = false;
    }
    if (agarre?.m && t.firme && quieto && agarre.m.clase !== "cosa") { const { m } = agarre; agarre = null; guardar = false; devolver(m); } // lo levantó y no lo llevó a ningún lado
    else if (agarre) soltar(quieto);
    else if (e.type === "pointerup" && !t.movio) {
      if (t.mandarinon) { mandarinon.tocar(); mordisco(); onMandarina(mandarinon.peladas()); }
      if (t.porta) { usar("cuadro"); golpearPorta(); }
      else if (t.planta) { usar("planta"); regar(); }
      else if (t.m?.estado === "guardado") { if (acercado || t.m.clase !== "libro") mostrar(t.m); else acercar(); }
      else if (t.m?.estado === "mano") { /* tocar el libro que ya se está mirando no hace nada */ }
      else if (t.m?.clase === "libro" || t.m?.clase === "vinilo") mostrar(t.m);
      else if (t.m === lampara && !lamparaRota) { usar("luz"); prendida = !prendida; guardarEstado(); }
      else if (t.m === celu) mirarCelu();
      else if (t.m && bollos.includes(t.m)) desarrugar(t.m);
      else if (t.m === mate) { usar("mate"); mate.cuerpo.wakeUp(); mate.cuerpo.setLinvel({ x: 0.35, y: 1.1, z: 0.1 }, true); mate.cuerpo.setAngvel({ x: 1, y: 0, z: -9 }, true); }
      else if (t.m === porro) { usar("porro"); encendido = !encendido; porro.mat.propios.ascua.value = encendido ? 1 : 0; part.emitir("vapor", brasa(), 0.03, 1.2, V(0, 0.25, 0), 0.08); guardarEstado(); }
      else if (t.m) { if (t.m.id.startsWith("mandarina")) usar("mandarinas"); t.m.cuerpo.wakeUp(); t.m.cuerpo.applyImpulse(V((Math.random() - 0.5) * 0.4, 2, 0.15).multiplyScalar(t.m.cuerpo.mass()), true); t.m.cuerpo.setAngvel({ x: 2, y: Math.random() * 3, z: Math.random() * 4 - 2 }, true); guardarEstado(); }
      else if (t.c) { t.c.fila = 0; t.c.meta = t.c.meta > 0.5 ? 0 : 1; guardarEstado(); }
      else if (t.teclado && !acercado) acercar("teclado");
      else if (t.guitarra && !acercado) acercar("guitarra");
      else if (t.estante) { usar("munecos"); onEstante(cortados); }
      else if (t.pochi) acariciar();
      else if (t.frasco) onFrasco(t.frasco);
      else if (acercado && !t.biblio && !t.teclado && !t.guitarra) alejar();
      else if (t.biblio && !acercado) acercar();
      else if (t.libre && !acercado && !(e.target as Element).closest?.(".objeto, a")) { // en la pared, dos toques seguidos acercan o vuelven
        const [x, y] = enPagina(e), ya = performance.now();
        if (ya - toqueVacio.t < 340 && Math.hypot(x - toqueVacio.x, y - toqueVacio.y) < 40) { paseo.doble(x, y); toqueVacio.t = -1e9; } else toqueVacio = { t: ya, x, y };
      }
      if (t.m || t.c || t.biblio || t.teclado || t.pochi || t.porta || t.guitarra || t.estante || t.planta || t.mandarinon) comerClic = performance.now();
    }
    if (t.movio) comerClic = performance.now();
    if (t.m && t.movio && !quieto) usar("mover");
    marco.dataset.cursor = "";
    despertar();
    avisar();
  };
  let comerClic = -1e9;
  // Si el toque fue para un objeto, no tiene que abrir además los discos o las letras.
  const clic = (e: MouseEvent) => { if (performance.now() - comerClic < 80 && !enBoton(e)) { e.preventDefault(); e.stopPropagation(); } };
  const salir = () => { previo = cursor = null; if (!toque) { marcar({ biblio: false }); avisar(); } };
  const tecla = (e: KeyboardEvent) => { if (e.key !== "Escape" || inactivo()) return; if (enMano) devolver(enMano); else if (acercado) alejar(); despertar(); avisar(); };
  const rueda = (e: WheelEvent) => { if (!acercado) return; paneoY = limitar(paneoY + e.deltaY / 900, 0, 1); despertar(); };
  const inactivo = () => marco.hasAttribute("inert");
  /** En líneas no se toca nada: solo se desliza la vista. */
  const soloMirar = () => !!viaje && enLineas;

  // ───── Cuadro a cuadro ─────
  let espera = 0, seMovia = false, pedido = 0, antes = 0, resto = 0, vivo = true;
  /** Tapado por la landing: no se dibuja ni se mueve nada. */
  let dormido = false;
  /** Otra escena tapa el cuarto: queda lo último que se dibujó, y apenas está quieto se suelta todo lo que hace falta para dibujarlo. */
  let atras = false, vuelve = false;
  /** Ya se soltó: aunque algo despierte al cuarto, no se vuelve a dibujar hasta que se vea. Si no, estarían las dos escenas juntas. */
  let suelto = false;
  const soltarDibujo = () => { for (const t of [tColor, tTrazos, tSol]) t.dispose(); sombrasListas = false; };
  /** No pasa nada: solo lo que se mueve solo. Lo apaga cualquier cosa que despierte al cuarto. */
  let reposo = false, turno = 0, ultimoEntero = 0;
  function pedir() { if (!pedido && vivo && !dormido) pedido = requestAnimationFrame(cuadroA); }
  function despertar() { reposo = false; clearTimeout(espera); espera = 0; if (!pedido) { antes = performance.now() - 16; pedir(); } }

  const pose: Pose = { p: V(), q: new THREE.Quaternion() };
  /** Hay algo en la mano, que apenas se mece. */
  let flota = false;
  const LADEO = new THREE.Quaternion(), HACIA_ACA = V(0, 0, 1);
  const moverMallas = (dt: number) => {
    let mueve = false;
    flota = false;
    for (const m of moviles) {
      if (m.estado === "afuera") continue;
      if (m.estado === "guardado") { const saca = m === sobre && (m.clase === "vinilo" ? 0.07 : acercado && m.clase === "libro" ? 0.05 : 0); m.sale += (+saca - m.sale) * Math.min(1, dt * 14); pose.p.copy(m.hogar.p).z += m.sale; pose.q.copy(m.hogar.q); if (Math.abs(+saca - m.sale) > 0.0004) mueve = true; }
      else if (m.estado === "mano") {
        const t = performance.now() / 1000, d = aQue(parada() ? 0.7 : 1, (m.clase === "vinilo" ? 1.25 : 1.02) * Math.max(1, Hc / vh) * (vw / base.w)), dir = dirDe((base.x + base.w * (vw > 900 ? 0.44 : 0.5)) / Wc, (base.y + base.h * (parada() ? 0.38 : 0.47)) / Hc);
        pose.p.copy(cam.position).addScaledVector(dir, d);
        pose.p.y += Math.sin(t * 1.3) * 0.004;
        pose.q.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((paneoY - 0.5) * 0.35, 0.22 + Math.sin(t * 0.7) * 0.06, 0))).multiply(FRENTE);
        flota = true;
      } else if (m.estado === "escena") {
        if (entrada!.paso < 2) { pose.p.copy(entrada!.de).z += 0.4 * suave(limitar(entrada!.t / PASOS.viene, 0, 1)); pose.q.copy(m.hogar.q); }
        else enPrimerPlano(pose);
        mueve = true;
      } else { pose.p.copy(m.cuerpo.translation() as THREE.Vector3); pose.q.copy(m.cuerpo.rotation() as THREE.Quaternion); if (!m.cuerpo.isSleeping()) mueve = true; }
      if (m.viaje) {
        m.viaje.t += dt / m.viaje.dura;
        const k = suave(Math.min(1, m.viaje.t));
        m.malla.position.lerpVectors(m.viaje.p, pose.p, k).z += m.viaje.arco * Math.sin(Math.PI * k);
        m.malla.quaternion.slerpQuaternions(m.viaje.q, pose.q, k);
        if (m.viaje.t >= 1) m.viaje = undefined;
        mueve = true;
      } else { m.malla.position.copy(pose.p); m.malla.quaternion.copy(pose.q); }
      if (m.estado === "guardado" && m.clase === "hoja" && m.sacude) { // se mece desde el tallo, cada hoja un poco distinta
        m.sacude = Math.max(0, m.sacude - dt / 1.4);
        LADEO.setFromAxisAngle(HACIA_ACA, 0.075 * m.sacude * Math.sin((1 - m.sacude) * 15 + m.hogar.p.y * 2));
        m.malla.position.sub(TALLOS[0]).applyQuaternion(LADEO).add(TALLOS[0]);
        m.malla.quaternion.premultiply(LADEO);
        if (!brillaban.includes(m)) mueve = true;
      }
      if (m.estado === "suelto") { // con el dedo encima se levanta apenas, como para que se la lleven
        const meta = +(toque?.m === m && !toque.movio);
        if (m.alza !== meta || m.sacude) {
          m.alza = Math.abs(meta - m.alza) < 0.01 ? meta : m.alza + (meta - m.alza) * Math.min(1, dt * 16);
          m.sacude = Math.max(0, m.sacude - dt / 0.55);
          if (!brillaban.includes(m)) mueve = true; // si es por la señal, alcanza con rehacer su pedazo (`zonasVivas`)
        }
        if (m.alza || m.sacude) {
          m.malla.position.y += (m === porro ? 0.03 : 0.016) * Math.max(m.alza, m.sacude);
          m.malla.quaternion.premultiply(LADEO.setFromAxisAngle(HACIA_ACA, -0.16 * m.alza + 0.24 * m.sacude * Math.sin(m.sacude * 26)));
        }
      } else if (m.estado !== "guardado") m.alza = m.sacude = 0;
      if ((m.clase === "cosa" || m.clase === "oculto") && m.estado !== "guardado" && !RIGIDOS.has(m.id)) { // lo blando se aplasta un poco al caer
        m.vAplaste += (-m.aplaste * 420 - m.vAplaste * 17) * dt;
        m.aplaste = limitar(m.aplaste + m.vAplaste * dt, -0.12, 0.3);
        if (Math.abs(m.aplaste) + Math.abs(m.vAplaste) > 0.004) mueve = true; else m.aplaste = m.vAplaste = 0;
        const k = m.id.startsWith("mandarina") ? 0.35 : 1;
        m.malla.scale.set(1 + m.aplaste * 0.4 * k, 1 - m.aplaste * k, 1 + m.aplaste * 0.4 * k);
      }
    }
    return mueve;
  };

  /** Lo importante no se cae atrás del sillón: si va para ahí, rebota en la cortina y pasa por encima del respaldo. */
  const zafar = (m: Movil) => {
    const p = m.cuerpo.translation(), v = m.cuerpo.linvel();
    if (Math.abs(p.x - SILLON.x) > SILLON.ancho / 2 + 0.1 || p.z > SILLON.z + 0.16 || p.y < SILLON.asiento || p.y > 1.4 || v.z < -1.2) return;
    m.cuerpo.setLinvel({ x: v.x, y: p.y < SILLON.respaldo + 0.16 ? 0.9 : Math.max(v.y, -0.5), z: Math.max(v.z, 1.2) }, true);
  };
  /** Los muebles lo tapan por completo. */
  const tapadoPorMuebles = (m: Movil) => {
    const p = m.cuerpo.translation();
    return [[0, 0], [0, 0.05], [-0.04, 0.02], [0.04, 0.02]].every(([x, y]) => { const d = V(p.x + x, p.y + y, p.z).sub(cam.position), l = d.length(), h = chocaFijo(d.normalize()); return !!h && h.timeOfImpact < l - 0.04; });
  };
  const escondido = new Map<Movil, number>();
  const simular = (dt: number) => {
    if (agarre?.m === mate) { // quieto en el aire, se vuelca; si se lo lleva rápido, se endereza
      const a = agarre, corrio = a.meta.distanceTo(a.donde);
      if (corrio > (a.vuelca ? 0.3 : 0.03)) { a.donde.copy(a.meta); a.quieto = 0; if (a.vuelca) { a.vuelca = false; a.q.identity(); } }
      else if (!a.vuelca && (a.quieto += dt) > 0.5) { a.vuelca = true; a.q.setFromAxisAngle(V(0, 0, 1), -2.15); }
    }
    resto = Math.min(resto + dt, 0.05);
    while (resto >= 1 / 120) {
      resto -= 1 / 120;
      if (agarre?.m) {
        const b = agarre.m.cuerpo, p = V().copy(b.translation() as THREE.Vector3), v = agarre.meta.clone().sub(p).multiplyScalar(16).clampLength(0, 9);
        b.setLinvel(V().copy(b.linvel() as THREE.Vector3).lerp(v, 0.35), true);
        const vel = b.linvel(), meta = new THREE.Quaternion().setFromEuler(new THREE.Euler(limitar(-0.16 + vel.y * 0.05, -0.6, 0.4), 0, limitar(-vel.x * 0.1, -0.5, 0.5))).multiply(agarre.q);
        const q = meta.multiply(new THREE.Quaternion().copy(b.rotation() as THREE.Quaternion).invert());
        if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
        const s = 2 * Math.acos(Math.min(1, q.w)), k = s > 1e-4 ? (s / Math.sin(s / 2)) * 13 : 0;
        b.setAngvel({ x: q.x * k, y: q.y * k, z: q.z * k }, true);
      }
      const vuelan = moviles.filter((m) => m.estado === "suelto" && m !== agarre?.m && !m.cuerpo.isSleeping());
      for (const m of vuelan) { m.antes.copy(m.cuerpo.linvel() as THREE.Vector3); pasar(m); if (CLAVES.has(m.id)) zafar(m); }
      mundo.step();
      for (const m of vuelan) if (m.estado === "suelto") {
        if (m !== porro && m.clase !== "hoja") pegar(m, m.antes);
        const g = m.antes.sub(m.cuerpo.linvel() as THREE.Vector3).length(); if (m === lampara && !lamparaRota && g > 2.4) romperLampara();
        if (m === celu && !celuRoto && g > 2.4) romperCelu();
        if (g > 0.6) m.vAplaste = Math.max(m.vAplaste, Math.min(5, g * 1.5)); }
    }
    for (const m of moviles) if (m.estado === "suelto") { const p = m.cuerpo.translation(); if (p.y < -0.5 || p.y > 4 || Math.abs(p.x) > 4 || p.z > 3 || p.z < -0.5) devolver(m); }
    // Y si igual terminó donde no se lo ve (atrás de la tele, por ejemplo), vuelve a su lugar.
    for (const m of moviles) if (CLAVES.has(m.id) && m.estado === "suelto") {
      const p = m.cuerpo.translation();
      if (Math.abs(p.x - SILLON.x) < SILLON.ancho / 2 && p.z < SILLON.z && p.y < SILLON.asiento) { devolver(m); continue; }
      const t = V().copy(m.cuerpo.linvel() as THREE.Vector3).length() < 0.08 && lejos(m) ? (escondido.get(m) ?? 0) + dt : 0;
      escondido.set(m, t);
      if (t > 0.5) { escondido.set(m, 0); if (tapadoPorMuebles(m)) devolver(m); }
    }
  };

  const correrCortinas = (dt: number) => {
    let mueve = false;
    // El viento que entra por el vidrio roto.
    if (rafaga > 0) { rafaga = Math.max(0, rafaga - dt); mueve = true; for (const c of cortinas) for (let i = 6; i <= NB; i++) c.v[i] += Math.sin(performance.now() / 130 + i * 0.35 + c.lado) * dt * 5 * Math.min(1, rafaga) * (i / NB); }
    for (const c of cortinas) {
      let quieta = true;
      for (let s = 0; s < 2; s++) for (let i = 0; i <= NB; i++) {
        const d = Math.abs(i - c.fila), k = 300 / (1 + d * 0.32), a = (c.meta - c.x[i]) * k - c.v[i] * 2 * Math.sqrt(k) * 0.62;
        c.v[i] += (a * dt) / 2;
        c.x[i] = Math.min(1.02, c.x[i] + (c.v[i] * dt) / 2);
        if (Math.abs(c.meta - c.x[i]) > 0.0008 || Math.abs(c.v[i]) > 0.004) quieta = false;
      }
      if (!quieta) { coser(c); mueve = true; }
    }
    return mueve;
  };

  /** Pone la ventana en hora: la luz que entra, la lluvia, los truenos y lo que se moja. */
  const correrCielo = (ahora: number, dt: number) => {
    const truena = cielo.paso(ahora), { claro, brillo } = cielo.adentro(), llueve = cielo.estado().lluvia, abiertos = vidrios.piezas.filter((v) => v.estado === 2), c = cielo.u.charco.value;
    u.claro.value = claro; u.brillo.value = brillo;
    for (const [k, v] of [["--penumbra", u.noche.value * (1 - 0.8 * claro)]] as const) marco.style.setProperty(k, v.toFixed(3));
    cielo.u.rotos.value = vidrios.piezas.map((v) => (v.estado === 2 ? 1 : 0));
    const volumen = document.hidden ? 0 : (marco.parentElement!.classList.contains("suena") ? 0.35 : 1) * (1 + 0.25 * Math.min(3, abiertos.length));
    sonarLluvia(llueve * 0.032 * volumen);
    if (truena && volumen) trueno(0.13 * volumen);
    // Por un vidrio roto entra agua, y viento.
    if (abiertos.length && llueve > 0.05) {
      const x0 = Math.min(...abiertos.map((v) => v.x0)), x1 = Math.max(...abiertos.map((v) => v.x1));
      if (c.z < 0.02) c.set((x0 + x1) / 2, (x1 - x0) / 2 + 0.3, c.z); else { c.x += ((x0 + x1) / 2 - c.x) * Math.min(1, dt); c.y += ((x1 - x0) / 2 + 0.3 - c.y) * Math.min(1, dt); }
      c.z = Math.min(1, c.z + dt * llueve * 0.05);
      rafaga = Math.max(rafaga, 0.3 * llueve);
      for (const v of abiertos) for (let i = 0; i < 2; i++) if (Math.random() < dt * 22 * llueve && u.tapada.value < 0.9) part.emitir("gota", V(v.x0 + Math.random() * (v.x1 - v.x0), v.y0 + Math.random() * (v.y1 - v.y0), 0.05), 0.013 + Math.random() * 0.008, 0.75, V(azar(0.4) + 0.2, -0.6, 0.9 + Math.random() * 1.5));
    } else c.z = Math.max(0, c.z - dt / 70);
  };

  let viaje: Viaje | null = null, enLineas = false;
  /** La vista está como en el último cuadro, y no va a ningún lado. */
  const vistaQuieta = () => { const q = paseo.recorte(); return !paseo.anda() && !inclina && q.x === base.x && q.y === base.y && q.w === base.w; };
  const terminarViaje = () => { viaje?.destruir(); viaje = null; marco.classList.remove("viajando"); };
  /** `dibujos`, `pintado` y `sombreadas` son para las pruebas del consumo: cuántas veces se dibujó, cuántas pantallas enteras suma y cuántas veces se rehicieron las sombras. */
  let sombrasListas = false, dibujos = 0, pintado = 0, sombreadas = 0;
  /** Deja dibujar solo en ese pedazo (en píxeles del lienzo, desde abajo a la izquierda), con la cámara mirando solo ahí: lo que queda afuera ni se manda a la placa. */
  const recortar = (z: number[] | null) => {
    const { x: rw, y: rh } = u.res.value, [x, y, w, h] = z ?? [0, 0, rw, rh], k = vista.w / rw;
    for (const t of [tColor, tTrazos]) { t.viewport.set(x, y, w, h); t.scissor.set(x, y, w, h); t.scissorTest = !!z; }
    cam.setViewOffset(Wc, Hc, vista.x + x * k, vista.y + (rh - y - h) * k, w * k, h * k);
  };
  /** Ese pedazo de pantalla en píxeles del lienzo, con `g` de margen. */
  const enLienzo = (z: Zona, g: number) => {
    const { x: rw, y: rh } = u.res.value, q = rw / vw, x0 = Math.max(0, Math.floor(z[0] * q) - g), x1 = Math.min(rw, Math.ceil(z[2] * q) + g), y0 = Math.max(0, rh - Math.ceil(z[3] * q) - g), y1 = Math.min(rh, rh - Math.floor(z[1] * q) + g);
    return [x0, y0, x1 - x0, y1 - y0];
  };
  /** Los objetos, con su color y después con sus trazos. */
  const objetos = (sueltas: { malla: THREE.Mesh; mat: Material }[]) => {
    r.setRenderTarget(tColor);
    r.render(escena, cam);
    for (const m of sueltas) m.malla.material = m.mat.trazos;
    for (const x of [yerba, ...pedacitos]) x.malla.visible = false;
    r.setRenderTarget(tTrazos);
    r.render(escena, cam);
    for (const m of sueltas) m.malla.material = m.mat.solido;
    for (const x of [yerba, ...pedacitos]) x.malla.visible = true;
  };
  /** Con `zonas` se rehacen solo esos pedazos; lo demás queda como estaba. */
  const pintar = (movido: boolean, zonas: Zona[] | null = null) => {
    dibujos++;
    // Los vinilos guardados no hacen sombra: están todos juntos adentro del mueble.
    for (const c of cortinas) u.abertura.value[c.lado < 0 ? "x" : "y"] = VENTANA.abierta * (1 - limitar(c.x[Math.round(NB / 2)], 0, 1));
    const visibles = moviles.filter((m) => m.malla.visible && (m.estado === "mano" || m.estado === "escena" || (m.clase === "vinilo" && m.estado === "guardado" && m !== exhibido)));
    const sueltas = [...moviles, ...cortinas, ...pochi.piezas, ...chicas.piezas, ...vidrios.piezas, ...piezasEstante, ...regadera.piezas, ...tocadiscos.piezas, porta, mandarinon, cuadros];
    // Si no se movió ningún objeto (aunque se mueva la vista, o Pochi respire), las sombras son las del cuadro anterior.
    if (!zonas && (movido || !sombrasListas)) {
      sombreadas++;
      for (const m of visibles) m.malla.visible = false;
      escena.overrideMaterial = matSol;
      r.setRenderTarget(tSol);
      r.clear();
      r.render(escena, sol);
      escena.overrideMaterial = null;
      for (const m of visibles) m.malla.visible = true;
      sombrasListas = !movido;
    }
    if (zonas) {
      // La tinta mira unos píxeles alrededor: los objetos se dibujan con un poco más de margen.
      const margen = Math.ceil(4 + 4 * composicion.uniforms.esc.value), p = r.getPixelRatio();
      for (const z of zonas) {
        const [x, y, w, h] = enLienzo(z, 0);
        if (w <= 0 || h <= 0) continue;
        pintado += (w * h) / (u.res.value.x * u.res.value.y);
        recortar(enLienzo(z, margen));
        objetos(sueltas);
        recortar(null);
        r.setRenderTarget(null);
        r.setScissorTest(true);
        r.setScissor(x / p, y / p, w / p, h / p);
        r.render(escCuadro, camCuadro);
        r.setScissorTest(false);
      }
      return;
    }
    pintado++;
    // El libro en la mano va siempre adelante.
    objetos(sueltas);
    viaje?.medir();
    r.setRenderTarget(viaje?.vivo ?? null);
    r.render(escCuadro, camCuadro);
    r.autoClear = false;
    part.dibujar(r);
    r.autoClear = true;
    viaje?.dibujar(r);
  };

  /** Inclina el cuarto según lo rápido que se desliza. */
  const girar = (dt: number) => {
    const c = paseo.centro()[0], pantallas = ((c - centroAntes) * Wc) / vw / dt, meta = calmo || !paseo.puede() || vista.k > 0.3 ? 0 : limitar(-pantallas * INCLINA.porPantalla, -INCLINA.tope, INCLINA.tope);
    centroAntes = c;
    inclina += (meta - inclina) * (1 - Math.exp(-dt * 8));
    if (Math.abs(inclina) > 0.03 || Math.abs(meta) > 0.03) return true;
    inclina = 0;
    return false;
  };
  /** Si ese lugar del cuarto está en la pantalla, con un margen. */
  const seVe = (p: THREE.Vector3, margen: number) => { const [x, y] = enPantalla(p); return x > -margen && x < vw + margen && y > -margen && y < vh + margen; };
  /** Si Pochi puede estar a la vista: echada en el sillón y fuera de la pantalla, no hace falta dibujarla. */
  const pochiSeVe = () => !pochi.enCasa() || pochi.ocupada() || seVe(pochi.grupo.position, vw * 0.35);

  /** Si algo de la ventana está en la pantalla. */
  const cieloSeVe = () => { const [a, , c] = zonaDe(CAJAS.cielo); return u.tapada.value < 0.97 && c > 0 && a < vw; };

  /** El pedazo de pantalla que ocupa una caja del cuarto. */
  const zonaDe = ([a, b]: number[][]): Zona => {
    const z: Zona = [1e9, 1e9, -1e9, -1e9];
    for (let i = 0; i < 8; i++) { const [x, y] = enPantalla(V((i & 1 ? a : b)[0], (i & 2 ? a : b)[1], (i & 4 ? a : b)[2])); z[0] = Math.min(z[0], x - 3); z[1] = Math.min(z[1], y - 3); z[2] = Math.max(z[2], x + 3); z[3] = Math.max(z[3], y + 3); }
    return z;
  };
  const area = ([a, b, c, d]: Zona) => (c - a) * (d - b);
  /** Lo que hay que rehacer con todo quieto, pedazo por pedazo: nada, si no hay a la vista nada que se mueva solo. */
  const zonasVivas = (brillan: Movil[]): Zona[] => {
    const zonas: Zona[] = [];
    if (pochiSeVe()) zonas.push(zonaDe(CAJAS.pochi));
    if (tocadiscos.mirar().gira) zonas.push(zonaDe(CAJAS.disco));
    // Muchas cosas juntas (los discos, las hojas) son un solo pedazo.
    if (brillan.length > 5) { const c = new THREE.Box3().setFromPoints(brillan.map((m) => m.malla.position)).expandByScalar(0.19); zonas.push(zonaDe([c.min.toArray(), c.max.toArray()])); }
    else for (const g of brillan) { const { x, y, z } = g.malla.position, l = g.radio * 2 + 0.02; zonas.push(zonaDe([[x - l, y - l, z - l], [x + l, y + l, z + l]])); }
    if (fijasAntes.length) { const c = fijasAntes[0] === porta ? new THREE.Box3().setFromObject(porta.malla) : cajaEstante; zonas.push(zonaDe([c.min.toArray(), c.max.toArray()])); }
    if (cuadros.andan()) { const l = BEATLES.lado / 2; zonas.push(zonaDe([[BEATLES.x - l, BEATLES.y - l, BEATLES.z], [BEATLES.x + l, BEATLES.y + l, BEATLES.z]])); if (porta.malla.visible) { const c = new THREE.Box3().setFromObject(porta.malla); zonas.push(zonaDe([c.min.toArray(), c.max.toArray()])); } }
    // La sombra se ve solo sobre la tela: cada cortina rehace nada más que el pedazo que la tiene encima.
    if (u.baila.value.w > 0 && vista.k < 0.5) for (const c of cortinas) {
      const [[ax, ay, az], [bx, by, bz]] = CAJAS.baila, bordes = [VENTANA.abierta * (1 - Math.max(...c.x)) - 0.03, VENTANA.afuera + 0.03].map((d) => VENTANA.x + d * c.lado);
      const a = Math.max(u.baila.value.x + ax, Math.min(...bordes)), b = Math.min(u.baila.value.x + bx, Math.max(...bordes));
      if (a < b) zonas.push(zonaDe([[a, ay, az], [b, by, bz]]));
    }
    if ((++turno % 3 === 0 || cielo.cruza()) && u.tapada.value < 0.97) zonas.push(zonaDe(CAJAS.cielo)); // las estrellas y las nubes van despacio
    const juntos: Zona[] = [];
    for (const [a, b, c, d] of zonas) {
      let z: Zona = [Math.max(0, a), Math.max(0, b), Math.min(vw, c), Math.min(vh, d)];
      if (z[2] - z[0] <= 2 || z[3] - z[1] <= 2) continue;
      // Van juntos si el rectángulo que los abarca es más chico que los dos por separado; si no, el pedacito donde se pisan se pinta dos veces.
      for (let i = juntos.length - 1; i >= 0; i--) {
        const o = juntos[i], los2: Zona = [Math.min(o[0], z[0]), Math.min(o[1], z[1]), Math.max(o[2], z[2]), Math.max(o[3], z[3])];
        if (area(los2) <= area(o) + area(z)) { z = los2; juntos.splice(i, 1); }
      }
      juntos.push(z);
    }
    return juntos;
  };
  /** Se está mirando girar el disco de cerca. */
  const discoCerca = () => !atras && acercado && tocadiscos.mirar().gira && (foco === "reproductor" || (foco === "tocadiscos" && !inactivo()));

  /** Lo más que avanza el cuarto de una vez, y lo más que recupera en un cuadro. En segundos. */
  const TRANCO = 0.05, ATRASO = 0.4;
  /** `mueve`: se mueve algo del cuarto; `corre`: solo la vista; `charlan`: las chicas, sentadas, que no hace falta dibujar a toda velocidad; `vira`: la luz, hacia la de otra canción, que tampoco. */
  let mueve = false, corre = false, charlan = false, vira = false;
  function cuadroA(ahora: number) {
    pedido = 0;
    // Al volver de algo que lo tapaba, el fondo tarda un instante en abrirse: moverse antes dejaría los bordes vacíos.
    if (vuelve) { if (!fondo.abierto(u.noche.value, u.claro.value)) return; vuelve = false; antes = ahora - 16; }
    if (ahora - antes < 10 && dibujos) { pedir(); return; } // en las pantallas de 120 cuadros por segundo alcanza con 60
    if (viaje?.congela() && !suelto && vistaQuieta()) {
      const sigue = viaje.paso(limitar((ahora - antes) / 1000, 0.001, ATRASO));
      antes = ahora;
      if (sigue) {
        viaje.dibujar(r); avisar();
        const falta = viaje.ritmo();
        if (falta > 0) espera = window.setTimeout(() => { espera = 0; pedir(); }, falta); else pedir();
        return;
      }
      terminarViaje(); void cuadros.empezar(); seMovia = true; antes = ahora - 16;
    }
    const quieto = reposo, brilla = senaladas(guia.actual()?.que);
    // Con pocos cuadros por segundo se avanza en varios trancos antes de dibujar: si no, el cuarto iría en cámara lenta.
    const real = limitar((ahora - antes) / 1000, 0.001, ATRASO), trancos = Math.ceil(real / (quieto ? 0.13 : TRANCO)), dt = real / trancos;
    if (!viaje && nitidez.cuadro(ahora - antes, seMovia, puntos())) medir();
    antes = ahora;
    let movio = false, corrio = false, charlaron = false;
    for (let i = trancos - 1; i >= 0; i--) { avanzar(ahora - i * dt * 1000, dt, quieto); movio ||= mueve; corrio ||= corre; charlaron ||= charlan; }
    if (!quieto || movio) ponerHumo();
    if (!suelto) pintarFondo();
    // De día la luz cambia tan despacio que alcanza con rehacer todo cada tanto. Con la lámpara prendida ni eso.
    const entero = !quieto || movio || corrio || flota || charlaron || vira || seMovia || (u.noche.value > 0 && ahora - ultimoEntero > 2000), zonas = entero || suelto ? [] : zonasVivas(brilla);
    if (suelto) { /* no se ve */ } else if (entero) { pintar(movio || charlaron || (!corrio && !quieto)); ultimoEntero = ahora; } else if (zonas.length) pintar(false, zonas);
    if (!inactivo() || movio) latir(real);
    avisar();
    if (mueve || corre) { reposo = false; pedir(); }
    else {
      if (seMovia || movio) guardarEstado();
      if (atras && !suelto) { suelto = true; soltarDibujo(); fondo.descansar(); }
      const cerca = discoCerca(), ritmo = REPOSO[dedosSolo ? "celu" : "compu"];
      if (vivo && !dormido && (!inactivo() || cerca || (vira && !atras))) espera = window.setTimeout(() => { espera = 0; reposo = true; pedir(); }, cerca || flota || charlan || vira || cuadros.andan() || (cielo.cruza() && cieloSeVe()) ? ritmo.disco : (brilla.length || fijasAntes.length) && brillo < DURA_REFLEJO + 0.2 ? 33 : pochiSeVe() || (tocadiscos.mirar().gira && seVe(LUGAR_DISCO, 40)) ? ritmo.cuarto : ritmo.nada);
    }
    seMovia = mueve || corre;
  }
  const pintarFondo = () => fondo.pintar({ x: vista.x / Wc, y: vista.y / Hc, w: vista.w / Wc, h: (vista.w * vh) / vw / Hc, noche: u.noche.value, claro: u.claro.value, brillo: u.brillo.value, tapada: u.tapada.value, cerca: vista.k > 0.02 && !lento, tono: u.tono.value.toArray(), aire: u.aire.value.toArray() }, [Wc, Hc], puntosFondo, vw, mueve || corre);
  /** Avanza todo lo del cuarto, sin dibujarlo. */
  function avanzar(ahora: number, dt: number, quieto: boolean) {
    const { x: vx, y: vy, w: vancho } = vista;
    [mueve, corre, charlan] = [!!agarre, false, false];
    if (pasoEntrada(dt)) mueve = true;
    const metaK = acercado ? 1 : asomo ? 0.2 : 0;
    if (vista.k !== metaK) { const paso = dt / (lento ? 11 : 0.75), falta = metaK - vista.k; vista.k = calmo || Math.abs(falta) <= paso ? metaK : vista.k + Math.sign(falta) * paso; corre = true; }
    if (lento && !asomo && !vista.k) lento = false;
    if (acercado && Math.abs(paneoY - paneo) > 0.001) { paneo += (paneoY - paneo) * Math.min(1, dt * 5); corre = true; }
    { // Si ya se estaba mirando algo de cerca, la vista se corre hasta lo otro.
      const { w, x, y: [a, b] } = focoDe(foco), c = calmo || vista.k < 0.02 ? 1 : Math.min(1, dt * 5);
      if (Math.abs(mira.w - w) + Math.abs(mira.x - x) + Math.abs(mira.a - a) < 0.0004 || c === 1) Object.assign(mira, { w, x, a, b });
      else { mira.w += (w - mira.w) * c; mira.x += (x - mira.x) * c; mira.a += (a - mira.a) * c; mira.b += (b - mira.b) * c; corre = true; }
    }
    if (agarre?.m && ultimo && toque?.libre && !acercado) { // lo que se lleva hasta el borde arrastra la vista
      const [x] = enPagina(ultimo), b = vw * 0.16, falta = x < b ? 1 - x / b : x > vw - b ? -(1 - (vw - x) / b) : 0;
      if (falta) { paseo.correr(falta * dt * 620, 0); encuadrar(); agarre.punto = lugar(ultimo); }
    }
    if (paseo.paso(dt)) corre = true;
    if (girar(dt)) corre = true;
    reflejar(dt);
    if (!quieto || corre) encuadrar();
    if (vista.x !== vx || vista.y !== vy || vista.w !== vancho) corre = true; // la vista también se mueve con el dedo
    // Prendida y en su lugar, el cuarto está de día; si se la llevan, alumbra por donde anda.
    const casa = enCasa();
    metaNoche = alumbra() && casa ? 0 : 1;
    const metaFarol = alumbra() && !casa ? 1 : 0, fw = u.farol.value.w;
    u.farol.value.set(lampara.malla.position.x, lampara.malla.position.y + 0.04, lampara.malla.position.z, Math.abs(metaFarol - fw) < 0.01 ? metaFarol : fw + (metaFarol - fw) * Math.min(1, dt * 9));
    if (u.farol.value.w !== metaFarol) mueve = true;
    lampara.mat.propios.ascua.value = alumbra() ? 1 - 0.97 * titila : 0.4 * titila;
    if (u.noche.value !== metaNoche && !fondo.listas(u.claro.value)) mueve = true; // la imagen con la otra luz se está abriendo
    else if (u.noche.value !== metaNoche) { u.noche.value = limitar(u.noche.value + (Math.sign(metaNoche - u.noche.value) * dt) / 0.35, 0, 1); mueve = true; }
    marco.classList.toggle("acercado", vista.k > 0.02 && !lento);
    vira = ambiente.paso(dt);
    // Baila sobre todo atrás de la cortina de la derecha; de vez en cuando cruza a la otra.
    if (u.baila.value.w > 0) u.baila.value.x = VENTANA.x + 1.02 * limitar(Math.cos(u.hora.value * 0.17) * 4 + 2, -1, 1);
    correrCielo(ahora, dt);
    perseguir();
    if (agarre?.m || moviles.some((m) => m.estado === "suelto" && !m.cuerpo.isSleeping())) simular(dt);
    if (correrCortinas(dt)) mueve = true;
    if (moverMallas(dt)) mueve = true;
    u.hora.value = (ahora / 1000) % 1000;
    if (volcar(dt)) mueve = true;
    if (mandarinon.paso(dt)) { mueve = true; ponerBrilloDeMandarina(); }
    if (yerba.paso(dt)) mueve = true;
    if (regadera.paso(dt)) mueve = true;
    if (tocadiscos.paso(dt)) mueve = true;
    for (const x of pedacitos) if (x.paso(dt)) mueve = true;
    if (porta.tiembla > 0) { porta.tiembla = Math.max(0, porta.tiembla - dt); ponerPorta(); if (!fijasAntes.includes(porta)) mueve = true; }
    if (quemar(dt)) mueve = true;
    if (fuego.paso(dt)) mueve = true;
    ofrecerMate(dt);
    if (part.paso(dt)) { if (chicas.sentadas()) charlan = true; else mueve = true; }
    mimos = Math.max(0, mimos - dt);
    const miraA = cursor ? cam.position.clone().addScaledVector(dirDe(cursor[0], cursor[1]).normalize(), 4.2) : null;
    // Las chicas esperan a que se esté mirando la habitación: así siempre se las ve entrar.
    if (!inactivo() && chicas.actualizar(dt, { susto: fuego.hay(), pochi: pochi.enCasa() && !pochi.ocupada() ? pochi.grupo.position : null })) { if (chicas.sentadas()) charlan = true; else mueve = true; }
    const ataque = chicas.ataque();
    if (ataque) defenderse(ataque);
    if (chicas.mimando()) mimos = Math.max(mimos, 0.25);
    if (pochi.actualizar(dt, { mirada: miraA, mimos: mimos > 0 && pochi.enCasa(), susto: fuego.hay() || u.bruma.value > 0.25 })) mueve = true;
    // Sin nada suelto la física no avanza sola, y sin un paso no se entera de que Pochi volvió: no se la podría tocar.
    if (fis.gata.isEnabled() !== pochi.enCasa()) { fis.gata.setEnabled(pochi.enCasa()); mundo.step(); }
    if (enojada && !pochi.ocupada()) { enojada = false; lograr("pochi"); }
    if (volcado > 0.4 && !agarre) { volcado = 0; lograr("mate"); }
    if (conMate && !fuego.hay()) { conMate = false; lograr("fuego"); }
    if (viaje) { if (!viaje.paso(dt)) { terminarViaje(); void cuadros.empezar(); } mueve = true; }
    if (!atras) cuadros.paso(dt);
  }
  /** El humo del porro se dibuja en la página (Humo.tsx): acá se le dice de dónde sale. */
  function ponerHumo() {
    const [x, y] = enImagen(brasa());
    marco.style.setProperty("--brasa-x", `${x.toFixed(2)}%`);
    marco.style.setProperty("--brasa-y", `${y.toFixed(2)}%`);
    const [lx, ly] = enImagen(lampara.malla.position.clone().add(V(0, 0.04, 0).applyQuaternion(lampara.malla.quaternion)));
    marco.style.setProperty("--lampara-x", `${lx.toFixed(2)}%`);
    marco.style.setProperty("--lampara-y", `${ly.toFixed(2)}%`);
    marco.style.setProperty("--lampara", alumbra() ? "1" : "0");
    marco.style.setProperty("--prendido", encendido ? "1" : "0");
    marco.style.setProperty("--vapor", mate.malla.position.distanceTo(mate.hogar.p) < 0.03 ? "1" : "0");
  }

  const ponerBrilloDeMandarina = () => marco.style.setProperty("--pelada", (mandarinon.peladas() / 9).toFixed(3));
  { const [x, y] = enImagen(V(MANDARINON.x, MANDARINON.r, MANDARINON.z)); marco.style.setProperty("--mandarinon-x", `${x.toFixed(2)}%`); marco.style.setProperty("--mandarinon-y", `${y.toFixed(2)}%`); }
  recuperar();
  cortinas.forEach(coser);
  armado = true;
  // Las otras luces del fondo se bajan después: el cuarto arranca sin esperarlas, y al apagar la lámpara ya están.
  const luego = setTimeout(fondo.adelantar, 3000);
  medir();
  const mo = new MutationObserver(() => despertar());
  mo.observe(marco, { attributes: true, attributeFilter: ["inert"] });
  const ro = new ResizeObserver(medir);
  ro.observe(marco.parentElement!);
  marco.addEventListener("pointerdown", abajo);
  marco.addEventListener("pointermove", mover);
  marco.addEventListener("pointerup", arriba);
  marco.addEventListener("pointercancel", arriba);
  marco.addEventListener("pointerleave", salir);
  marco.addEventListener("click", clic, true);
  marco.addEventListener("wheel", rueda, { passive: true });
  window.addEventListener("keydown", tecla);
  cancelAnimationFrame(pedido);
  cuadroA(performance.now());
  // Con las letras o los discos abiertos el cuarto casi no se redibuja, pero afuera el día sigue.
  let segundos = 0;
  const reloj = setInterval(() => {
    if (cielo.dias() > 0) lograr("dia");
    if (fuego.cortinas() >= CORTINAS) lograr("cortinas");
    cielo.guardar();
    if (regadera.secar()) { guardarEstado(); despertar(); }
    if (!document.hidden && !atras && inactivo() && !discoCerca() && ++segundos % 5 === 0) despertar();
  }, 1000);
  const soltarCompas = alCompas(camara);
  const callarse = () => { if (document.hidden) sonarLluvia(0); };
  document.addEventListener("visibilitychange", callarse);

  return {
    acercar, alejar, tocar, desarrugar, regar, mirarCelu,
    /** Qué hay en el tocadiscos y qué está haciendo. Si es otro disco, lo cambia solo. */
    musica: (p: Puesto) => {
      if (entrada?.tapa === p.tapa) { entrada.luego = p; return; }
      cortarEntrada();
      tocadiscos.poner(p);
      exhibir(deTapa(p.tapa));
    },
    /** La landing tapa el cuarto, o deja de taparlo. */
    tapar: (si: boolean) => { if (dormido === si) return; dormido = si; if (!si) { despertar(); return; } cancelAnimationFrame(pedido); clearTimeout(espera); pedido = espera = 0; soltarDibujo(); fondo.descansar(); sonarLluvia(0); },
    /** Adelante hay otra escena (un gajo, el porro, la guillotina), o se fue. */
    atras: (si: boolean) => { if (atras === si) return; if (si && enLineas) terminarViaje(); atras = si; vuelve = !si; suelto = false; despertar(); },
    /** Al entrar: saca el primer disco de su estuche y lo pone. Avisa cuando quedó apoyado. */
    presentar,
    surcos: tocadiscos.surcos,
    resaltarTocadiscos: tocadiscos.resaltar,
    /** Lleva un disco desde ese lugar de la página hasta el tocadiscos. */
    traerDisco: (tapa: string, desde: Desde | null, listo: () => void) => { cortarEntrada(); acercar("tocadiscos"); tocadiscos.traer(tapa, desde, listo); exhibir(deTapa(tapa)); despertar(); },
    /** Deja de mirar el tocadiscos, si es lo que se estaba mirando. */
    dejarTocadiscos: () => { if (acercado && DISCOS.has(foco)) alejar(); },
    /** Ya usó eso: no se le señala más. */
    usar,
    /** Hacia dónde se está mirando, de 0 a 1. */
    centro: () => paseo.centro()[0],
    /** Lleva la vista a la parte del cuarto que sigue hacia ese lado. */
    ir: (lado: number) => { usar("costado"); paseo.ir(lado); despertar(); },
    /** El bollo se vuelve a arrugar. */
    arrugar: () => arrugado(0.35),
    /** Diez segundos con la habitación derretida. */
    /** Lo que viene después de fumar: el cuarto se derrite o, `dibujado`, queda en líneas. Empieza en la vista principal, y desde ahí se puede pasear. */
    viajar: (dibujado = false) => { terminarViaje(); cuadros.dejar(); enLineas = dibujado; acercado = false; vista.k = asomo = 0; lento = false; paseo.volver(); inclina = 0; centroAntes = paseo.centro()[0]; encuadrar(); viaje = (dibujado ? crearDibujado : crearViaje)(u, marco, fondo, calmo); marco.classList.add("viajando"); despertar(); avisar(); },
    /** Cuántos muñecos quedaron sin cabeza. */
    cortar: (n: number) => { cortados = limitar(n, 0, 3); munecos.dejar(cortados); if (cortados === 3) lograr("serpiente"); guardarEstado(); despertar(); avisar(); },
    cortados: () => cortados,
    /** Las chicas del video vienen a tomar mate, o se van. */
    visitas: (si: boolean) => { chicas.venir(si); despertar(); },
    chicas,
    /** Cuántos gajos se ganaron: la mandarina grande tiene tantas tiras peladas. */
    pelar: (n: number) => { mandarinon.pelar(n); ponerBrilloDeMandarina(); despertar(); },
    /** La canción que suena le da su luz y su cielo al cuarto (ver ambientes.ts). Sin ninguna, vuelven los de siempre. */
    ambientar: (cancion: string | null) => { ambiente.poner(cancion); cielo.propio(ambiente.propio()); void cielo.frutillas(ambiente.propio() === "frutillas").then(despertar); },
    luz: () => { if (lamparaRota) return; usar("luz"); prendida = !prendida; guardarEstado(); despertar(); avisar(); },
    cortinas: () => { const m = cortinas.some((c) => c.meta < 0.5) ? 1 : 0; for (const c of cortinas) { c.fila = 0; c.meta = m; } guardarEstado(); despertar(); },
    guardarLibro: () => { if (enMano) devolver(enMano); despertar(); avisar(); },
    ordenar: () => { caricias = mimos = volcado = 0; enojada = fuePochi = conMate = false; logrados.clear(); cortados = 0; munecos.dejar(0); cielo.descansar(); pochi.calmar(); fuego.limpiar(); yerba.limpiar(); regadera.limpiar(); for (const x of pedacitos) x.limpiar(); arreglarLampara(); arreglarCelu(); vidrios.limpiar(); porta.golpes = porta.tiembla = 0; ponerPorta(); rafaga = 0; cielo.u.charco.value.z = 0; encendido = true; carga = 1; porro.mat.propios.ascua.value = 1; for (const m of moviles) if (lejos(m)) devolver(m); for (const c of cortinas) { c.fila = 0; c.meta = 0; } guardarEstado(); despertar(); onOrdenar(); },
    cielo,
    /** Para las pruebas automáticas. */
    teclas: () => [0.3, TECLADO.blancas - 0.7, 14.5].map((i) => enPantalla(V(-TECLADO.largo / 2 + 0.02 + i * anchoTecla, TECLADO.alto + 0.005, TECLADO.zTeclas + 0.05).applyQuaternion(qTec).add(oTec))),
    mirar: () => ({ frutillas: cielo.caenFrutillas(), cruza: cielo.cruza(), peladas: mandarinon.peladas(), cuadros: cuadros.andan(), xyMandarinon: enPantalla(mandarinon.malla.position.clone().add(V(0, MANDARINON.r, 0))), baila: u.baila.value.w, tono: u.tono.value.toArray(), moviles: moviles.map((m) => ({ id: m.id, album: m.album, estado: m.estado, p: m.malla.position.toArray().map((n) => +n.toFixed(3)), xy: enPantalla(m.malla.position).map(Math.round), lomo: m.album && enPantalla(m.malla.position.clone().add(V(0, 0, VINILOS.find((v) => v.id === m.id)!.ancho / 2))), viaja: !!m.viaje, duerme: m.cuerpo.isSleeping() })), cortinas: cortinas.map((c) => +c.x[15].toFixed(2)), quieto: !pedido, calidad: nitidez.nivel(), acercado, zoom: +vista.k.toFixed(2), dibujos, pintado, sombreadas, centro: paseo.centro()[0], aumento: paseo.aumento(), entrando: entrada?.paso ?? null, senal: guia.actual()?.que ?? null, consejo, sabe: [...sabe], exhibido: exhibido?.album ?? null, lamparaRota, celuRoto, alumbra: alumbra(), vidrios: vidrios.piezas.map((v) => v.estado), porta: porta.golpes, xyPorta: enPantalla(porta.malla.position), cortados, xyEscritos: (({ malla, libro }) => enPantalla(malla.position.clone().add(V(0.012, 0, libro!.ancho / 2))))(moviles.find((m) => m.id === ESCRITOS)!), xyEstante: enPantalla(munecos.grupo.position.clone().add(V(0.2, 0.12, 0))), cortinasQuemadas: +fuego.cortinas().toFixed(2), logrados: [...logrados], arden: moviles.filter((m) => m.mat.propios.ascua.value > 0 && m.dura).map((m) => m.id), quemados: moviles.filter((m) => m.mat.propios.carbon.value > 0.3).length, viaje: !!viaje, frascos: frascos.map((f) => enPantalla(V(f.x, f.y + f.alto * 0.4, f.z + f.r))), fuego: Math.round(fuego.total()), yerba: yerba.malla.count, carga: +carga.toFixed(2), encendido, chicas: chicas.mirar(), tocadiscos: tocadiscos.mirar(), agua: regadera.nivel(), regando: regadera.regando(), xyPlanta: enPantalla(V(MONSTERA.x, 0.15, MONSTERA.z + 0.13)), pochi: pochi.enCasa(), caricias, ocupada: pochi.ocupada(), xyPochi: enPantalla(pochi.grupo.position.clone().add(V(0, 0.1, 0))) }),
    destruir: () => {
      vivo = false;
      cancelAnimationFrame(pedido);
      clearTimeout(espera);
      clearTimeout(apoyo);
      clearInterval(reloj);
      soltarCompas();
      clearInterval(relojGuia);
      clearTimeout(relojAcordes);
      clearTimeout(relojConsejo);
      clearTimeout(porCalmar);
      document.removeEventListener("visibilitychange", callarse);
      sonarLluvia(0);
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("keydown", tecla);
      marco.removeEventListener("pointerdown", abajo);
      marco.removeEventListener("pointermove", mover);
      marco.removeEventListener("pointerup", arriba);
      marco.removeEventListener("pointercancel", arriba);
      marco.removeEventListener("pointerleave", salir);
      marco.removeEventListener("click", clic, true);
      marco.removeEventListener("wheel", rueda);
      terminarViaje();
      clearTimeout(luego);
      fondo.destruir();
      r.dispose();
      if (!r.getContext().isContextLost()) r.forceContextLoss(); // si no, el teléfono guarda la memoria de la placa un rato largo
      mundo.free();
    },
  };
}
export type Cuarto = Awaited<ReturnType<typeof crearCuarto>>;

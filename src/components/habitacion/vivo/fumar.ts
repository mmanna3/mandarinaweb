import { punto } from "../pantalla";
import * as THREE from "three";
import { CEPAS } from "../../../data/cepas";
import { cogollo, crearFrasco, materialFlor } from "./frasco";
import { FORMAS, type Armado } from "../armado";
import { crearTinta } from "./tinta";
import * as sonido from "./sonidos";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
/** Cuánto avanzó algo que empieza en el segundo `a` y termina en el `b`. */
const entre = (t: number, a: number, b: number) => { const k = limitar((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const campana = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)) ** 0.7);

/** El frasco y su tapa, apenas despegados de la mesa: en el mismo plano, el piso de vidrio y la madera se pelean y parece que algo gira. */
const APOYO = 0.02;

/** Cuándo arranca cada parte, en segundos. */
const PASOS: [number, string][] = [[0, "Un cogollito…"], [2.6, "Picando"], [5.7, "Al papel"], [8.4, "Enrolando"], [11.7, "Fuego"], [14.8, ""]];
/**
 * Lo que hace la persona: entre `a` y `b` el tiempo avanza solo con lo que ella mueve. Sin eso, no sigue.
 * Los números se pueden cambiar jugando: `vueltas` y `pide` (píxeles) dicen cuánto hay que mover.
 */
export type Gesto = "picar" | "enrolar" | "cerrar" | "chispa" | "acercar";
const MANOS: { que: Gesto; a: number; b: number; pide: number }[] = [
  { que: "picar", a: 3.2, b: 4.8, pide: 1000 }, { que: "enrolar", a: 8.6, b: 9.9, pide: 560 }, { que: "cerrar", a: 9.9, b: 10.2, pide: 60 },
  { que: "chispa", a: 12.7, b: 12.74, pide: 26 }, { que: "acercar", a: 13.1, b: 14.3, pide: 0 },
];
/** Radianes que gira la tapa hasta terminar de picar: menos de dos vueltas. */
const VUELTAS = 10.5;
/** Cuánto hay que sostener la llama en la punta, en segundos, y a qué distancia ya la toca. */
const SOSTENER = 1.5, ALCANCE = 0.23;
/** Dónde espera el encendedor, apoyado en la mesa, contado desde la punta. */
const ESPERA = [0.36, -0.5] as const;
/** Quieto un rato vuelven las flechitas y, si sigue sin hacer nada, el cartel. En segundos. */
const FLECHAS = 1.2, CARTEL = 2.6;
/** Lo que se le muestra: nada mientras mueve, las flechitas, o las flechitas y el cartel. */
export interface Pedido { que: Gesto; ayuda: 0 | 1 | 2 }
const APURO = 1.12;
const PITADAS = [15.1, 17, 18.9], FIN = 21;

/** El frasco en primer plano y, si se fuma, todo lo que sigue. Las poses dependen del tiempo, y el tiempo, en lo que hace la persona, de su mano. */
export async function crearFumada({ lienzo, cepa, armado, onPaso, onGesto, onPrendido, onFin }: { lienzo: HTMLCanvasElement; cepa: string; armado: Armado; onPaso: (p: string) => void; /** Le toca hacer algo a la persona, o ya no. */ onGesto: (p: Pedido | null) => void; /** Ya está prendido: no se deja más. */ onPrendido: () => void; onFin: () => void }) {
  const c = CEPAS[cepa], logo = new Image(); logo.src = "/habitacion/mandarina.webp";
  await logo.decode();
  const r = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, premultipliedAlpha: true, antialias: false });
  r.setClearColor(0, 0);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 16 / 9, 0.1, 40), aire = new THREE.Scene();

  escena.add(new THREE.HemisphereLight("#ffdca8", "#4a2412", 1.5));
  const luz = new THREE.DirectionalLight("#ffd39a", 3.1);
  luz.position.set(3, 5.5, 4.2); luz.castShadow = true;
  luz.shadow.mapSize.setScalar(lienzo.clientWidth < 600 ? 1024 : 2048); luz.shadow.radius = 5; luz.shadow.bias = -0.0008; luz.shadow.normalBias = 0.02;
  Object.assign(luz.shadow.camera, { left: -3, right: 3, top: 3, bottom: -2.6, near: 1, far: 14 });
  const contra = new THREE.DirectionalLight("#8fb0c8", 0.8); contra.position.set(-4, 2.5, -3);
  const luzLlama = new THREE.PointLight("#ff9a3c", 0, 6, 1.6);
  escena.add(luz, contra, luzLlama);

  // ───── Piezas ─────
  const mat = (color: string, roughness = 0.8, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide, ...extra });
  const malla = (g: THREE.BufferGeometry, m: THREE.Material, p = [0, 0, 0], padre: THREE.Object3D = escena) => { const o = new THREE.Mesh(g, m); o.position.set(p[0], p[1], p[2]); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
  const grupo = () => { const g = new THREE.Group(); escena.add(g); return g; };
  const textura = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const k = document.createElement("canvas"); k.width = w; k.height = h; f(k.getContext("2d")!); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const azar = (a: number, b: number) => a + Math.random() * (b - a);

  const madera = textura(1024, 512, (g) => {
    g.fillStyle = "#8f5427"; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 190; i++) { const y = azar(0, 512), o = azar(4, 16), f = azar(0, 6); g.strokeStyle = `rgba(${Math.random() < 0.7 ? "52,24,8" : "214,146,84"},${azar(0.05, 0.24)})`; g.lineWidth = azar(1, 4); g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin(x * 0.006 + f) * o); g.stroke(); }
  });
  const forma = new THREE.Shape(), [ax, az, ar] = [2.5, 1.45, 0.3];
  forma.moveTo(-ax + ar, -az).lineTo(ax - ar, -az).quadraticCurveTo(ax, -az, ax, -az + ar).lineTo(ax, az - ar).quadraticCurveTo(ax, az, ax - ar, az).lineTo(-ax + ar, az).quadraticCurveTo(-ax, az, -ax, az - ar).lineTo(-ax, -az + ar).quadraticCurveTo(-ax, -az, -ax + ar, -az);
  madera.wrapS = madera.wrapT = THREE.RepeatWrapping; madera.repeat.set(0.2, 0.34); madera.offset.set(0.5, 0.5);
  malla(new THREE.ExtrudeGeometry(forma, { depth: 0.13, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }).rotateX(Math.PI / 2).translate(0, -0.03, 0), mat("#fff", 0.75, { map: madera }));

  const f = crearFrasco({ r: 0.52, alto: 2.05 }, c), frasco = f.grupo;
  escena.add(frasco);
  frasco.position.y = APOYO;
  const nido = grupo(), flor = malla(cogollo(c, 29), materialFlor(), [0, 0, 0], nido);

  // El picador: dos mitades de metal con dientes; la de arriba, con media mandarina.
  const metal = mat(armado.metal, 0.38, { metalness: 0.5 }), oscuro = mat("#57503f", 0.6, { metalness: 0.4 }), R = 0.46;
  const moleteado = (h: number) => { const g = new THREE.CylinderGeometry(R, R, h, 96, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (i % 2) { p.setX(i, p.getX(i) * 1.025); p.setZ(i, p.getZ(i) * 1.025); } g.computeVertexNormals(); return g; };
  const base = grupo(), tapa = grupo(), dientes = (padre: THREE.Object3D, y: number, s: number) => { for (const [n, rr] of [[6, 0.17], [11, 0.32]]) for (let i = 0; i < n; i++) malla(new THREE.ConeGeometry(0.026, 0.13, 4), metal, [Math.cos((i / n) * 6.283) * rr, y, Math.sin((i / n) * 6.283) * rr], padre).rotation.x = s < 0 ? Math.PI : 0; };
  malla(moleteado(0.24), metal, [0, 0.12, 0], base); malla(new THREE.CylinderGeometry(R * 0.9, R * 0.9, 0.22, 48, 1, true), oscuro, [0, 0.13, 0], base);
  malla(new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2), oscuro, [0, 0.05, 0], base); malla(new THREE.RingGeometry(R * 0.9, R, 64).rotateX(-Math.PI / 2), metal, [0, 0.241, 0], base); malla(new THREE.CircleGeometry(R, 48).rotateX(Math.PI / 2), metal, [0, 0.002, 0], base);
  dientes(base, 0.11, 1);
  malla(moleteado(0.2), metal, [0, 0.1, 0], tapa); malla(new THREE.CylinderGeometry(R * 0.95, R, 0.03, 64), metal, [0, 0.21, 0], tapa); malla(new THREE.CircleGeometry(R * 0.9, 48).rotateX(Math.PI / 2), oscuro, [0, 0.05, 0], tapa); dientes(tapa, 0.0, -1);
  // Media mandarina: los gajos en ronda. No tiene arriba ni abajo, así que gire como gire se ve centrada.
  const rodaja = textura(1024, 1024, (g) => {
    g.fillStyle = "#e5771c"; g.fillRect(0, 0, 1024, 1024); g.fillStyle = "#f8e4b6"; g.strokeStyle = "#7a3410"; g.lineWidth = 8; g.beginPath(); g.arc(512, 512, 463, 0, 7); g.fill(); g.stroke();
    const x = 398 * Math.cos(0.27), y = 398 * Math.sin(0.27), pulpa = g.createRadialGradient(0, 0, 60, 0, 0, 430); pulpa.addColorStop(0, "#fbb84c"); pulpa.addColorStop(1, "#ee8420");
    for (let n = 0; n < 10; n++) {
      g.save(); g.translate(512, 512); g.rotate((n / 10) * 6.283);
      g.beginPath(); g.moveTo(58, 0); g.quadraticCurveTo(150, -34, x, -y); g.quadraticCurveTo(436, -86, 434, 0); g.quadraticCurveTo(436, 86, x, y); g.quadraticCurveTo(150, 34, 58, 0); g.closePath();
      g.fillStyle = pulpa; g.fill(); g.save(); g.clip(); g.lineCap = "round"; g.lineWidth = 6;
      for (let v = 0; v < 26; v++) { const a = azar(120, 415), b = azar(-0.24, 0.24) * a; g.strokeStyle = v % 2 ? "rgba(255,226,150,.75)" : "rgba(190,84,12,.45)"; g.beginPath(); g.moveTo(a, b); g.lineTo(a + azar(18, 40), b * 1.08); g.stroke(); }
      g.restore(); g.lineWidth = 7; g.stroke(); g.restore();
    }
  });
  malla(new THREE.CircleGeometry(R * 0.95, 64).rotateX(-Math.PI / 2), mat("#fff", 0.6, { map: rodaja }), [0, 0.2265, 0], tapa);
  const mota = new THREE.OctahedronGeometry(0.021, 0).scale(1.4, 0.6, 1);
  const migas = (n: number) => { const m = new THREE.InstancedMesh(mota, mat("#fff", 0.95), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const k = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, k.set(i % 9 === 0 ? c.pistilo : i % 4 === 0 ? c.hojita : c.calices[i % c.calices.length]).multiplyScalar(azar(0.6, 1.15))); return m; };
  const picado = migas(420), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < 420; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * R * 0.84; picado.setMatrixAt(i, M.compose(V(Math.cos(a) * d, 0.06 + (1 - d / R) * 0.12 * Math.random() + 0.05, Math.sin(a) * d), Q.setFromEuler(E.set(azar(0, 6), azar(0, 6), azar(0, 6))), V(1.3, 1.3, 1.3))); }
  base.add(picado);

  // Papel: una hoja que se curva hasta cerrarse en tubo.
  const LARGO = 1.7, ANCHO = 0.66, NU = 40, NV = 34, RADIO = FORMAS[armado.forma];
  const hojaTex = textura(512, 256, (g) => { g.fillStyle = armado.papel.color; g.fillRect(0, 0, 512, 256); if ("mandarinas" in armado.papel) for (let i = 0; i < 15; i++) { g.save(); g.translate(30 + (i % 5) * 108 + (Math.floor(i / 5) % 2) * 40, 45 + Math.floor(i / 5) * 84); g.rotate(azar(-0.4, 0.4)); g.drawImage(logo, 79, 19, 689, 482, -29, -20, 58, 40); g.restore(); } for (let i = 0; i < 128; i += 2) { g.fillStyle = "rgba(150,115,60,.07)"; g.fillRect(i * 4, 0, 2, 256); } g.fillStyle = "rgba(255,255,245,.6)"; g.fillRect(0, 0, 512, 16); });
  const papel = malla(new THREE.PlaneGeometry(1, 1, NU, NV), mat("#fff", 0.9, { map: hojaTex })), pp = papel.geometry.attributes.position as THREE.BufferAttribute;
  const curvar = (k: number) => {
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const u = i / NU, s = (j / NV - 0.5) * ANCHO, cu = mezcla(1.1, 1 / mezcla(RADIO[0], RADIO[1], u), k ** 1.2), a = s * cu, rr = 1 / cu + 0.012 * k * (j / NV);
      pp.setXYZ(j * (NU + 1) + i, (u - 0.5) * LARGO, 1 / cu - rr * Math.cos(a), rr * Math.sin(a));
    }
    pp.needsUpdate = true; papel.geometry.computeVertexNormals();
  };
  const N = 460, relleno = migas(N), destino = Array.from({ length: N }, () => ({ x: azar(-0.78, 0.78), z: (Math.random() + Math.random() - 1) * 0.12, y: Math.random() ** 2 * 0.075, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(azar(0, 6), azar(0, 6), azar(0, 6))), s: azar(0.7, 1.3), d: azar(0, 0.12) }));
  escena.add(relleno);

  // El porro armado: el papel se acorta al fumar; la boca queda en -x.
  const porro = grupo(), cuerpoP = malla(new THREE.CylinderGeometry(RADIO[1], RADIO[0], 1, 36, 1).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), mat("mandarinas" in armado.papel ? "#fff" : armado.papel.color, 0.9, "mandarinas" in armado.papel ? { map: hojaTex } : {}), [0, 0, 0], porro);
  const puntita = malla(new THREE.LatheGeometry([[RADIO[1], 0], [RADIO[1] * 0.85, 0.05], [0.03, 0.1], [0.02, 0.15], [0.034, 0.22], [0, 0.23]].map(([x, y]) => new THREE.Vector2(x, y)), 14).rotateZ(-Math.PI / 2), mat(armado.papel.color, 0.95, { flatShading: true }), [LARGO, 0, 0], porro);
  const costura = malla(new THREE.CylinderGeometry(0.004, 0.004, 1, 5).rotateZ(Math.PI / 2 - 0.0).translate(0.5, 0, 0), mat("#c9b587"), [0, (RADIO[0] + RADIO[1]) * 0.53, 0.03], porro);
  const quemado = malla(new THREE.CylinderGeometry(RADIO[1] * 1.01, RADIO[1] * 1.02, 0.035, 30).rotateZ(-Math.PI / 2), mat("#2c1d14", 1), [0, 0, 0], porro);
  const ascua = mat("#4a1505", 1, { emissive: new THREE.Color("#ff5a14"), emissiveIntensity: 0 }), rugosa = (g: THREE.BufferGeometry, k: number) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + k * Math.sin(p.getX(i) * 90 + p.getY(i) * 70) * Math.cos(p.getZ(i) * 80); p.setXYZ(i, p.getX(i), p.getY(i) * n, p.getZ(i) * n); } g.computeVertexNormals(); return g; };
  const brasa = malla(rugosa(new THREE.CylinderGeometry(RADIO[1] * 0.85, RADIO[1], 0.06, 30, 3).rotateZ(-Math.PI / 2), 0.05), ascua, [0, 0, 0], porro);
  const ceniza = malla(rugosa(new THREE.CylinderGeometry(RADIO[1] * 0.46, RADIO[1] * 0.86, 1, 26, 14).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), 0.14), mat("#7d766c", 1), [0, 0, 0], porro);

  // Encendedor, con la etiqueta gastada en la base.
  const encendedor = grupo(), eliptico = (r1: number, r2: number, h: number, y: number, m: THREE.Material, z = 0) => malla(new THREE.CylinderGeometry(r1, r2, h, 48).scale(1, 1, 0.62), m, [0, y, z], encendedor);
  const plastico = mat(armado.encendedor, 0.3);
  eliptico(0.215, 0.205, 0.8, 0.42, plastico); eliptico(0.205, 0.19, 0.03, 0.005, plastico); eliptico(0.2, 0.215, 0.03, 0.835, mat(`#${new THREE.Color(armado.encendedor).multiplyScalar(0.5).getHexString()}`, 0.4));
  const chapa = mat("#b9b19c", 0.3, { metalness: 0.6 });
  malla(new THREE.CylinderGeometry(0.15, 0.19, 0.2, 32, 1, true, 0.9, 4.5).scale(1, 1, 0.6), chapa, [-0.03, 0.95, 0], encendedor);
  malla(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 16), oscuro, [-0.07, 0.94, 0], encendedor);
  const rueda = malla(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 18).rotateX(Math.PI / 2), mat("#4a443a", 0.5, { metalness: 0.5, flatShading: true }), [0.07, 0.985, 0], encendedor);
  const boton = malla(new THREE.BoxGeometry(0.13, 0.05, 0.13), mat("#2a201a", 0.6), [0.15, 0.88, 0], encendedor); boton.rotation.z = -0.2;
  const etiqueta = textura(1024, 640, (g) => {
    g.fillStyle = "#efdfb4"; g.fillRect(0, 0, 1024, 640);
    g.fillStyle = "#2f6f64"; g.fillRect(0, 60, 1024, 40); g.fillRect(0, 540, 1024, 40);
    g.fillStyle = "#5b1f12"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = '700 330px "Bradley Hand","Segoe Print",cursive'; g.lineWidth = 16; g.lineJoin = "round"; g.strokeStyle = "#5b1f12";
    g.strokeText("Pattu", 512, 325, 860); g.fillText("Pattu", 512, 325, 860);
    // Despintada: raspones, bordes comidos y mugre.
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(239,223,180,${azar(0.25, 0.85)})`; g.save(); g.translate(azar(0, 1024), azar(100, 540)); g.rotate(azar(-0.5, 0.2)); g.fillRect(0, 0, azar(6, 90), azar(1, 5)); g.restore(); }
    g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000";
    for (let i = 0; i < 230; i++) { const b = Math.random(), x = b < 0.35 ? azar(0, 60) : b < 0.7 ? azar(964, 1024) : azar(0, 1024), y = b < 0.7 ? azar(0, 640) : Math.random() < 0.5 ? azar(0, 30) : azar(610, 640); g.beginPath(); g.ellipse(x, y, azar(5, 34), azar(4, 18), azar(0, 3), 0, 7); g.fill(); }
    for (let i = 0; i < 46; i++) { g.save(); g.translate(azar(60, 960), azar(40, 600)); g.rotate(azar(-0.6, 0.3)); g.fillRect(0, 0, azar(20, 130), azar(2, 6)); g.restore(); }
    g.globalCompositeOperation = "source-atop"; for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(80,45,15,${azar(0.03, 0.12)})`; g.beginPath(); g.arc(azar(0, 1024), azar(0, 640), azar(10, 90), 0, 7); g.fill(); }
  });
  malla(new THREE.CylinderGeometry(0.2165, 0.21, 0.46, 48, 1, true, -1.12, 2.24).scale(1, 1, 0.625), mat("#fff", 0.95, { map: etiqueta, alphaTest: 0.5 }), [0, 0.3, 0.001], encendedor);

  // La mano de Pochi, que a veces se mete a tirar la tapa del frasco.
  const zarpa = grupo(), blanco = mat("#f3e8d0", 0.95);
  malla(new THREE.CapsuleGeometry(0.17, 1.9, 8, 20).rotateZ(Math.PI / 2).translate(-1.25, 0, 0), mat("#1c1613", 0.95), [0, 0, 0], zarpa);
  malla(new THREE.CapsuleGeometry(0.18, 0.16, 8, 20).rotateZ(Math.PI / 2).translate(-0.12, 0, 0), blanco, [0, 0, 0], zarpa);
  malla(new THREE.SphereGeometry(0.22, 28, 20).scale(1.05, 0.8, 1), blanco, [0.06, 0, 0], zarpa);
  for (const z of [-0.12, 0, 0.12]) malla(new THREE.SphereGeometry(0.085, 18, 14).scale(1.2, 0.95, 0.85), blanco, [0.23 - Math.abs(z) * 0.4, -0.03, z], zarpa);
  zarpa.visible = false;

  // ───── Llama y humo, encima de la tinta ─────
  const llama = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.56).translate(0, 0.22, 0), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { hora: { value: 0 }, k: { value: 0 } },
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 v; uniform float hora, k;
      void main(){ float y = v.y, x = (v.x - .5) * 2. + sin(y * 5. - hora * 11.) * .16 * y + sin(y * 11. - hora * 19.) * .05 * y;
        float w = .5 * pow(max(0., 1. - y), .7) * smoothstep(-.05, .28, y) + .001, d = abs(x) / w, f = (1. - smoothstep(.8, 1., d + y * .1)) * k;
        vec3 c = mix(vec3(1., .95, .7), vec3(1., .66, .16), smoothstep(.3, .6, d + y * .3)); c = mix(c, vec3(.93, .33, .08), smoothstep(.65, .95, d + y * .3)); c = mix(vec3(.25, .45, .9), c, smoothstep(.02, .2, y));
        gl_FragColor = vec4(c * f, f * .85); }` }));
  aire.add(llama);
  const nube = textura(256, 256, (g) => { const d = g.createImageData(256, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const dx = (x - 128) / 128, dy = (y - 128) / 128, a = Math.atan2(dy, dx), q = Math.hypot(dx, dy) * (1 + 0.1 * Math.sin(a * 5) + 0.07 * Math.sin(a * 9 + 2)), i = (y * 256 + x) * 4; d.data[i] = 240; d.data[i + 1] = 228; d.data[i + 2] = 204; d.data[i + 3] = 255 * Math.max(0, 1 - q) ** 1.5 * (0.55 + 0.45 * Math.sin(dx * 7 + Math.sin(dy * 9) * 1.6) * Math.cos(dy * 6 + dx * 3)); } g.putImageData(d, 0, 0); });
  const humos = Array.from({ length: 210 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: nube, transparent: true, depthTest: false, depthWrite: false, opacity: 0 })); m.visible = false; aire.add(m); return { m, v: V(), edad: 1, dura: 1, tam: 1, crece: 1, op: 0 }; });
  // Para dibujar con humo: motas redondas y parejas, que juntas hacen una línea.
  const punteo = textura(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, "rgba(244,236,216,1)"); d.addColorStop(0.45, "rgba(244,236,216,.6)"); d.addColorStop(1, "rgba(244,236,216,0)"); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
  let turno = 0;
  const humear = (p: THREE.Vector3, v: THREE.Vector3, tam: number, crece: number, dura: number, op: number, map = nube) => { const h = humos[(turno = (turno + 1) % humos.length)]; h.m.position.copy(p); h.m.material.map = map; h.m.material.rotation = Math.random() * 6; Object.assign(h, { v, edad: 0, dura, tam, crece, op }); };

  const tinta = crearTinta(r, escena);

  // ───── La coreografía ─────
  let t = -1, hora = 0, giro = 0, vGiro = 0, paso = "", vivo = true, pedido = 0, antes = performance.now(), avisado = false, prendido = false;
  const sonados = new Set<string>(), una = (nombre: string, cuando: number, f: () => void) => { if (t >= cuando && t < cuando + 0.5 && !sonados.has(nombre)) { sonados.add(nombre); f(); } };
  const CAMARAS: [number, number, THREE.Vector3, THREE.Vector3][] = [[0, 0, V(0.6, 1.9, 6.6), V(0.6, 0.98, 0)], [0, 1.7, V(0.1, 3.7, 5.3), V(0.05, 0.42, 0)], [5.6, 6.7, V(-0.1, 2.9, 3.9), V(0, 0.22, 0.4)], [10.8, 12, V(0.2, 1.7, 4.9), V(0.2, 1.05, 0.5)], [14.6, 16.4, V(0.1, 1.45, 4.1), V(0.02, 1.02, 0.6)]];
  const q0 = V(), q1 = V();
  let gesto: (typeof MANOS)[number] | null = null, ayuda: Pedido["ayuda"] = 0, desde = 0, quieta = 0, invita = 0, chispa = 0, fallo = false, dibujada = false;
  /** Lo que falta avanzar por lo que ya movió, de 0 a 1; y cómo va cada cosa que mueve: la tapa, el papel, la ruedita, cuánto prendió. */
  let movio = 0, mano = 0, rodado = 0, ruedita = 0, calor = 0;
  /** El vaivén de la cámara y del frasco: se apaga solo cuando no pasa nada, así la espera no gasta batería. */
  let bamboleo = 1, forzar = true, sinDibujar = 0, dibujos = 0;
  /** Dónde está el encendedor, contado desde la punta del porro. */
  const sitio = { x: ESPERA[0], y: ESPERA[1] } as { x: number; y: number };
  const avisar = (a: Pedido["ayuda"]) => { ayuda = a; desde = 0; onGesto(gesto && { que: gesto.que, ayuda: a }); };
  const usar = () => { quieta = 0; if (ayuda) avisar(0); };
  const conLlama = () => t >= 12.74 && t < 14.3;
  /** Avanza el tiempo: solo, o con lo que va moviendo la persona. */
  const avanzar = (dt: number) => {
    const m = MANOS.find((x) => t >= x.a && t < x.b) ?? null;
    if (m !== gesto) { gesto = m; quieta = movio = 0; avisar(m ? 1 : 0); }
    // Al principio, y cada tanto si nadie hace nada, lo que hay que mover se mueve un poquito.
    desde += dt; invita += ((m && ayuda && quieta < 14 && desde % 2.4 < 1.1 ? 1 : 0) - invita) * Math.min(1, dt * 8);
    if (!agarrado) rodado *= 1 - Math.min(1, dt * 1.5);
    if (!m) { const sigue = MANOS.find((x) => x.a > t); t = Math.min(t + dt * APURO, sigue && t < sigue.a ? sigue.a : Infinity); return; }
    quieta += dt;
    if (m.que === "acercar") {
      const toca = Math.hypot(sitio.x, sitio.y) < ALCANCE;
      calor = limitar(calor + (toca ? dt : -dt / 2) / SOSTENER);
      if (toca) { usar(); sitio.x *= 1 - Math.min(1, dt * 1.5); sitio.y *= 1 - Math.min(1, dt * 1.5); }
      t = m.a + calor * (m.b - m.a);
    } else if (movio) { const da = Math.min(movio, (dt * 2.2) / (m.b - m.a)); movio -= da; t = Math.min(m.b, t + da * (m.b - m.a)); if (m.b - t < 0.002) t = m.b; }
    if (gesto && ayuda < 1 && quieta > FLECHAS) avisar(1);
    if (gesto && ayuda < 2 && quieta > CARTEL) avisar(2);
  };
  /** Dónde cae en la pantalla un punto de la escena, en píxeles. */
  const enPantalla = (p: THREE.Vector3): [number, number] => { p.project(cam); return [((p.x + 1) / 2) * lienzo.clientWidth, ((1 - p.y) / 2) * lienzo.clientHeight]; };
  /** Cuánto gira la tapa si el dedo pasa por (x, y): en ronda lo sigue; de lado a lado, también. */
  const girarTapa = (x: number, y: number, dx: number, dy: number) => {
    const { x: X, z: Z } = base.position, [cx, cy] = enPantalla(V(X, 0.47, Z)), radio = enPantalla(V(X + R, 0.47, Z))[0] - cx, chato = Math.max(0.3, (enPantalla(V(X, 0.47, Z + R))[1] - cy) / radio);
    const rx = x - cx, ry = (y - cy) / chato, lejos = Math.max(Math.hypot(rx, ry), radio * 0.6), ronda = (ry * dx - (rx * dy) / chato) / lejos ** 2, lado = (dx / Math.max(lejos, radio)) * (ry < -radio * 0.4 ? -1 : 1);
    return Math.abs(ronda) > Math.abs(lado) * 0.5 ? ronda : lado;
  };
  const empujar = (cuanto: number) => { movio = Math.min(0.3, movio + cuanto); usar(); };
  const sacarChispa = () => {
    if (armado.sorpresa === "chispa" && !fallo) { fallo = true; chispa = 1; ruedita = movio = 0; usar(); sonido.encendedor(); return; }
    t = gesto!.b;
  };
  /** Movió el dedo de (x - dx, y - dy) a (x, y). */
  const hacer = (x: number, y: number, dx: number, dy: number) => {
    if (conLlama()) {
      // El encendedor acompaña al dedo desde cualquier lado, sin saltar a donde toca: así la llama siempre se ve.
      const porPx = (2 * cam.position.distanceTo(encendedor.position) * Math.tan((cam.fov * Math.PI) / 360)) / lienzo.clientHeight;
      sitio.x = limitar(sitio.x + dx * porPx, -0.5, 0.62); sitio.y = limitar(sitio.y - dy * porPx, ESPERA[1], 0.5); usar(); return;
    }
    if (!gesto || !(dx || dy)) return;
    const { que, pide } = gesto, largo = Math.abs(dy) > Math.abs(dx) ? dy : dx;
    if (que === "picar") { const g = limitar(girarTapa(x, y, dx, dy), -0.8, 0.8); mano += g; empujar(Math.max(Math.abs(g) / VUELTAS, Math.hypot(dx, dy) / pide)); }
    else if (que === "enrolar" || que === "cerrar") {
      rodado = limitar(rodado + largo / 60, -1, 1);
      if (que === "enrolar") empujar(Math.abs(largo) / pide); else if (largo < 0) empujar(-largo / pide); // la última pasada, hacia arriba
    } else if (que === "chispa") { ruedita += Math.abs(dy); usar(); if (ruedita >= pide) sacarChispa(); }
  };
  const poses = (dt: number) => {
    const T = Math.max(0, t);
    cam.position.copy(CAMARAS[0][2]); q0.copy(CAMARAS[0][3]);
    for (const [a, b, p, m] of CAMARAS.slice(1)) { const k = entre(T, a, b); cam.position.lerp(p, k); q0.lerp(m, k); }
    // En pantallas angostas se aleja para que entre todo.
    // Para picar vuelve a acercarse: el picador entra solo, y así hay dónde poner el dedo.
    const angosta = Math.max(1, 1.5 / cam.aspect), pica = angosta > 1.3 ? entre(T, 2.2, 3.1) * (1 - entre(T, 4.9, 5.7)) : 0, lejos = mezcla(angosta, angosta * 0.52, pica);
    cam.position.sub(q0); q0.lerp(q1.set(0.35, 0.25, 0.15), pica); cam.position.add(q0);
    cam.position.sub(q0).multiplyScalar(lejos).add(q0);
    cam.position.x += Math.sin(hora * 0.5) * 0.03 * bamboleo; cam.position.y += Math.sin(hora * 0.37) * 0.02 * bamboleo;
    cam.lookAt(q0); cam.updateMatrixWorld();

    // Frasco
    const s = entre(T, 0, 1.2);
    frasco.position.set(mezcla(-0.35, -1.75, s), APOYO, mezcla(0, -0.6, s)); frasco.scale.setScalar(mezcla(1, 0.78, s));
    frasco.rotation.y = giro + 0.12 + Math.sin(hora * 0.6) * 0.05 * (1 - s) * bamboleo;
    const lt = entre(T, 0.1, 0.7), lb = entre(T, 0.6, 1.5);
    f.tapa.position.set(mezcla(0, 1.15, lb), f.cuerpo + 0.8 * lt - (f.cuerpo + 0.72) * lb ** 1.6, mezcla(0, 0.85, lb)); f.tapa.rotation.z = -0.35 * lt * (1 - lb);
    // Pochi: la mano asoma, tantea la tapa y la tira de la mesa.
    if (armado.sorpresa === "pochi" && T > 6.6) {
      const entra = entre(T, 6.6, 7.1), empuja = entre(T, 7.5, 7.95), va = entre(T, 8, 8.5), tantea = Math.sin(limitar((T - 7.1) / 0.4) * Math.PI) * 0.12, cayendo = Math.max(0, T - 7.85);
      zarpa.visible = va < 1;
      zarpa.position.set(-3.6 + 2.1 * entra + tantea + 0.1 * empuja - 2.4 * va, 0.34 + 0.12 * tantea, 0.62 + 0.75 * empuja); zarpa.rotation.set(0, 0.35 - 0.95 * empuja, -0.08);
      f.tapa.position.z += (1.6 * empuja + 1.4 * cayendo) / 0.78; f.tapa.position.y -= (5 * cayendo * cayendo) / 0.78; f.tapa.rotation.x = 2.6 * cayendo; f.tapa.visible = cayendo < 1.1;
    }
    // Cogollo: sale, salta al picador y ahí se pica.
    const sale = entre(T, 0.7, 1.5), cae = limitar((T - 1.5) / 0.75);
    q0.set(frasco.position.x, mezcla(1.2, 2.05, sale), frasco.position.z); q1.set(0.35, 0.33, 0.15);
    flor.position.lerpVectors(q0, q1, cae); flor.position.y += Math.sin(cae * Math.PI) * 0.35;
    flor.rotation.set(cae * 1.45, hora * 0.8 * (1 - cae) + 1, cae * 0.5); flor.scale.setScalar(0.62); flor.visible = t >= 0.7 && T < 3;

    // Picador
    const entra = entre(T, 0.2, 1.3), invitado = gesto?.que === "picar" ? Math.sin(hora * 7) * 0.2 * invita : 0, vibra = gesto?.que === "picar" && movio ? Math.sin(hora * 60) * 0.004 : 0;
    const alza = entre(T, 6, 6.6), va = entre(T, 6.6, 8), sev = entre(T, 8, 8.8);
    base.visible = tapa.visible = t >= 0;
    base.position.set(mezcla(mezcla(mezcla(3.8, 0.35, entra), -0.85, alza), 0.75, va) + sev * 1.0 + vibra, alza * 0.72 * (1 - sev), mezcla(mezcla(0.15, 0.5, alza), 0.35, sev)); base.position.x += 0.3 * entre(T, 10.8, 11.6); // le deja lugar al encendedor
   
    base.rotation.set(0, 0, 0); base.rotation.z = -1.95 * alza * (1 - sev); base.rotation.x = Math.sin(hora * 30) * 0.05 * va * (1 - sev);
    const pone = entre(T, 2.3, 2.9), saca = entre(T, 5.05, 5.7), arr = pone * (1 - saca);
    tapa.position.set(mezcla(mezcla(4.9, 1.5, entra), base.position.x, arr) + saca * 0.15, mezcla(0, 0.245, arr) + Math.sin(Math.PI * (pone < 1 ? pone : saca)) * 0.55, mezcla(-0.45, 0.15, arr) - saca * 0.35);
    // La tapa lo aplasta contra el fondo al bajar: nunca queda asomado por encima.
    const encimado = 1 - limitar((Math.abs(tapa.position.x - base.position.x) - 0.45) / 0.35), aplasta = mezcla(1, limitar((tapa.position.y - 0.04) / 0.52, 0.2, 1), encimado); nido.scale.y = aplasta; nido.position.y = 0.08 * (1 - aplasta);
    tapa.rotation.y = 0.3 + mano + invitado + saca;
    picado.visible = T > 3; picado.scale.setScalar(1); picado.count = Math.round(420 * (1 - entre(T, 6.6, 8)));

    // Papel y relleno
    const llega = entre(T, 5.4, 6.2), k = limitar((T - 8.4) / 1.9), invitaPapel = gesto?.que === "enrolar" ? Math.sin(hora * 6) * 0.55 * invita : gesto?.que === "cerrar" ? -Math.abs(Math.sin(hora * 5)) * 0.6 * invita : 0, vaiven = (rodado + invitaPapel) * (1 - entre(T, 10.2, 10.7)), hecho = T > 10.3;
    papel.visible = T > 5.4 && !hecho; curvar(k);
    papel.position.set(0, 0.012, mezcla(6.4, 0.55, llega) + vaiven * 0.16); papel.rotation.x = vaiven * 0.75 * k;
    if (k > 0) papel.position.y += Math.abs(vaiven) * 0.02;
    relleno.visible = T > 6.5 && k < 0.93;
    if (relleno.visible) {
      destino.forEach((d, i) => {
        const sale = 6.68 + ((d.x + 0.8) / 1.6) * 1.25 + d.d, e = T - sale, y0 = 0.62, h = Math.max(0, y0 - 3.4 * e * e), en = e > 0;
        const ap = 1 - 0.45 * k, z = d.z * ap, y = 0.03 + d.y * ap + z * z * mezcla(0.6, 5, k) + 0.03 * k;
        q1.set(d.x * (1 - 0.03 * k), Math.max(y, h), papel.position.z + z + (h > y ? 0 : vaiven * 0.03));
        relleno.setMatrixAt(i, M.compose(q1, d.q, q0.setScalar(en ? d.s : 0)));
      });
      relleno.instanceMatrix.needsUpdate = true;
    }

    // Porro
    const sube = entre(T, 10.8, 11.9), prende = entre(T, 13.2, 14.3), pit = Math.max(...PITADAS.map((p) => campana(T, p, p + 1.15)));
    const gastado = PITADAS.reduce((x, p) => x + entre(T, p, p + 1.3) * 0.3, 0) + prende * 0.04 + entre(T, 14.3, 21) * 0.08, largo = LARGO - gastado;
    porro.visible = hecho;
    porro.position.set(-LARGO / 2 - 0.02 * sube, mezcla(0.1, 1.02, sube) + 0.42 * sube * (1 - entre(T, 14.4, 15.6)), mezcla(0.55 + vaiven * 0.16, 0.6, sube)); porro.rotation.set(vaiven * 0.75, 0, 0.16 * sube + Math.sin(hora * 1.1) * 0.012 * sube);
    cuerpoP.scale.x = largo; costura.scale.x = largo; costura.rotation.z = 0; puntita.visible = prende < 0.55; puntita.scale.set(entre(T, 10.3, 10.8) * (1 - prende), 1, 1); puntita.rotation.x = (1 - entre(T, 10.3, 10.9)) * 5;
    const ce = prende * 0.05 + (gastado - prende * 0.04) * 0.36;
    quemado.visible = brasa.visible = ceniza.visible = prende > 0.05;
    quemado.position.x = largo; brasa.position.x = largo + 0.045; ceniza.position.x = largo + 0.07; ceniza.scale.set(Math.max(0.001, ce), 1, 1);
    ascua.emissiveIntensity = prende * (0.9 + 0.25 * Math.sin(hora * 5)) + pit * 3.6;

    // Encendedor
    const viene = entre(T, 11.8, 12.6), seVa = entre(T, 14.4, 15.2), punta = q0;
    porro.updateMatrixWorld();
    punta.set(LARGO + 0.08, 0, 0).applyMatrix4(porro.matrixWorld);
    encendedor.visible = viene > 0 && seVa < 1;
    const tironcito = gesto?.que === "acercar" ? (0.5 - 0.5 * Math.cos(hora * 6)) * 0.2 * invita : 0; // un amague hacia la punta
    encendedor.position.set(punta.x + 0.07 + sitio.x * (1 - tironcito) + (1 - viene) * 1.6 + seVa * 1.4, punta.y - 1.24 + sitio.y * (1 - tironcito) - seVa * 1.5, punta.z + 0.02); encendedor.rotation.set(0, -0.12, (1 - viene) * -0.4 - seVa * 0.4 + (gesto?.que === "chispa" ? Math.sin(hora * 16) * 0.05 * invita : 0));
    chispa = Math.max(0, chispa - dt * 3.4);
    rueda.rotation.z = -entre(T, 12.75, 12.95) * 3 - chispa * 2 - ruedita * 0.06; boton.position.y = 0.88 - 0.03 * entre(T, 12.8, 12.95) * (1 - entre(T, 14.25, 14.4));
    const fuego = entre(T, 12.92, 13.08) * (1 - entre(T, 14.25, 14.4));
    encendedor.updateMatrixWorld(); llama.position.set(-0.07, 1.02, 0).applyMatrix4(encendedor.matrixWorld); llama.quaternion.copy(cam.quaternion); llama.visible = fuego > 0 || chispa > 0.55;
    (llama.material as THREE.ShaderMaterial).uniforms.k.value = Math.max(fuego, chispa > 0.55 ? 0.35 : 0); (llama.material as THREE.ShaderMaterial).uniforms.hora.value = hora;
    luzLlama.position.copy(fuego ? llama.position : punta).add(V(0.05, 0.05, 0.35)); luzLlama.intensity = fuego * (3.2 + 0.4 * Math.sin(hora * 23)) + pit * 1.4;

    // Humo
    if (prende > 0.3) {
      punta.set(largo + 0.1, 0.03, 0).applyMatrix4(porro.matrixWorld);
      if (Math.random() < dt * 22) humear(punta, V(azar(-0.03, 0.05), azar(0.3, 0.42), 0), 0.05, 0.13, azar(1.8, 2.8), 0.3);
      PITADAS.forEach((p, i) => { const b = campana(T, p + 1.05, p + 2.1); if (b > 0 && Math.random() < dt * (26 + 22 * i)) humear(q1.set(-LARGO / 2 - 0.25, 1, 0.8), V(azar(0.25, 0.75), azar(-0.02, 0.4), azar(0.1, 0.5)), 0.22 + 0.16 * i, 0.45 + 0.45 * i, azar(2.2, 3.4), 0.13 + 0.06 * i); });
      if (armado.sorpresa === "mandarina" && T > 18.35 && !dibujada) { // el humo de la última dibuja la mandarina: el contorno, las hojas y la cara
        dibujada = true;
        const punto = (x: number, y: number, tam = 0.13) => humear(q1.set(0.42 + x * 0.6, 1.35 + y * 0.6, 0.9), V(x * 0.05, 0.03 + y * 0.04, 0), tam * 0.7, 0.035, 3.1, 0.75, punteo);
        for (let i = 0; i < 64; i++) { const a = (i / 64) * 6.283; punto(Math.cos(a) * 0.62, Math.sin(a) * 0.46); }
        for (const s of [-1, 0, 1]) for (let i = 1; i < 6; i++) punto(s * i * 0.06, 0.44 + i * (0.05 - Math.abs(s) * 0.015), 0.1);
        for (const s of [-1, 1]) for (let i = -2; i <= 2; i++) { punto(s * 0.24 + i * 0.035, 0.12 + i * 0.035, 0.075); punto(s * 0.24 + i * 0.035, 0.12 - i * 0.035, 0.075); }
        for (let i = -5; i <= 5; i++) punto(i * 0.05, -0.2 + i * i * 0.006, 0.1);
      }
      if (T > (armado.sorpresa === "mandarina" ? 20.3 : 19.6) && Math.random() < dt * 60) humear(q1.set(azar(-1.3, 1.3), azar(0, 1.7), 1.6), V(azar(-0.2, 0.2), azar(0, 0.25), 0.2), 0.5, 1, 3, 0.45);
    }
    if (armado.sorpresa === "pochi") una("tapa", 7.6, sonido.zarpazo);
    una("frasco", 0.12, sonido.destapar); una("picar1", 3, sonido.picar); una("picar2", 3.6, sonido.picar); una("picar3", 4.2, sonido.picar); una("papel", 5.6, sonido.papel); una("cae", 6.7, sonido.papel); una("rolar", 8.6, sonido.papel); una("rolar2", 9.5, sonido.papel);
    una("chispa", 12.8, sonido.encendedor); PITADAS.forEach((p, i) => una(`pitada${i}`, p, sonido.pitada));
  };

  const cuadroA = (ahora: number) => {
    pedido = requestAnimationFrame(cuadroA);
    const dt = limitar((ahora - antes) / 1000, 0.001, 0.4); antes = ahora; hora += dt;
    if (t >= 0) avanzar(dt);
    giro += vGiro * dt; if (!agarrado) { vGiro *= 1 - Math.min(1, dt * 3); giro += (0 - giro) * Math.min(1, dt * (t >= 0 ? 3 : 0.5)); }
    // Mientras espera a la persona, treinta cuadros por segundo alcanzan; y si no se mueve nada, no dibuja.
    const espera = t < 0 ? !agarrado && Math.abs(vGiro) < 0.01 && Math.abs(giro) < 0.004 && hora > 3 : !!gesto && !movio && quieta > 0.15 && !conLlama();
    bamboleo += ((espera ? 0 : 1) - bamboleo) * Math.min(1, dt * 2.5); if (espera && bamboleo < 0.02) bamboleo = 0;
    sinDibujar += dt;
    if (!forzar && ((espera && !bamboleo && invita < 0.01 && !chispa && Math.abs(rodado) < 0.01) || ((espera || gesto?.que === "acercar" && quieta > 0.15) && sinDibujar < 0.03))) return;
    const va = sinDibujar; forzar = false; sinDibujar = 0; dibujos++;
    poses(va);
    for (const h of humos) { h.edad += va; const k = h.edad / h.dura; h.m.visible = k < 1; if (k >= 1) continue; h.m.position.addScaledVector(h.v, va); h.v.multiplyScalar(1 - va * 0.5); h.m.scale.setScalar(h.tam + h.crece * h.edad); h.m.material.opacity = h.op * Math.min(1, k * 7) * (1 - k) ** 1.2; }
    tinta.dibujar(cam);
    r.autoClear = false; r.render(aire, cam); r.autoClear = true;
    if (t >= 0) { const p = PASOS.filter(([a]) => t >= a).at(-1)![1]; if (p !== paso) onPaso((paso = p)); }
    if (t >= 14.3 && !prendido) { prendido = true; onPrendido(); }
    if (t > FIN && !avisado) { avisado = true; onFin(); }
  };
  const medir = () => {
    const { clientWidth: w, clientHeight: h } = lienzo, dpr = Math.min(devicePixelRatio || 1, 2);
    r.setPixelRatio(dpr); r.setSize(w, h, false); tinta.medir(); cam.aspect = w / h; cam.updateProjectionMatrix(); forzar = true;
  };
  let agarrado = false, xAntes = 0, yAntes = 0;
  const abajo = (e: PointerEvent) => { if (e.button) return; agarrado = true; [xAntes, yAntes] = punto(e); lienzo.setPointerCapture(e.pointerId); };
  const mover = (e: PointerEvent) => { if (!agarrado) return; const [x, y] = punto(e), dx = x - xAntes, dy = y - yAntes; [xAntes, yAntes] = [x, y]; if (t >= 0) { hacer(x, y, dx, dy); return; } giro += dx * 0.009; vGiro = dx * 0.36; };
  const arriba = () => { agarrado = false; };
  lienzo.addEventListener("pointerdown", abajo); lienzo.addEventListener("pointermove", mover); lienzo.addEventListener("pointerup", arriba); lienzo.addEventListener("pointercancel", arriba);
  const ro = new ResizeObserver(medir); ro.observe(lienzo);
  medir();
  pedido = requestAnimationFrame(cuadroA);
  return {
    fumar: () => { if (t < 0) { t = 0; vGiro = 0; } },
    /** Con el teclado: las flechas mueven, y Enter o la barra sacan la chispa. */
    tecla: (e: KeyboardEvent) => {
      if (t < 0 || !gesto) return;
      const flecha = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key], enter = e.key === "Enter" || e.key === " ";
      if (!flecha && !enter) return;
      e.preventDefault();
      if (enter) { if (gesto.que === "chispa" && !e.repeat) sacarChispa(); }
      else if (gesto.que === "picar") { const g = (flecha[0] || flecha[1]) * 0.8; mano += g; empujar(0.8 / VUELTAS); }
      else if (conLlama()) { sitio.x = limitar(sitio.x + flecha[0] * 0.09, -0.5, 0.62); sitio.y = limitar(sitio.y - flecha[1] * 0.09, ESPERA[1], 0.5); usar(); }
      else hacer(0, 0, flecha[0] * 70, flecha[1] * 70);
    },
    /** Para las pruebas: ir a un segundo dado. */
    ir: (x: number) => { t = x; forzar = true; },
    segundo: () => t,
    /** Cuántas veces se dibujó. */
    dibujos: () => dibujos,
    /** Cuánto pasa el cogollo por encima de la tapa del picador: menos de cero, está debajo. */
    asoma: () => (flor.visible ? new THREE.Box3().setFromObject(flor, true).max.y - tapa.position.y - 0.21 : -1),
    /** Dónde van las flechitas, en píxeles. Para acercar, a mitad de camino entre la llama y la punta, y apuntando a ella. */
    donde: () => {
      if (gesto?.que === "picar") { const [x, y] = enPantalla(V(base.position.x, 0.47, base.position.z)); return { x, y, largo: (enPantalla(V(base.position.x + R, 0.47, base.position.z))[0] - x) * 2.5, giro: 0 }; }
      if (gesto?.que === "enrolar" || gesto?.que === "cerrar") { const [x, y] = enPantalla(V(0, 0.15, 0.55)); return { x, y, largo: 130, giro: 0 }; }
      const [x, y] = enPantalla(encendedor.localToWorld(V(-0.07, 1.24, 0)));
      if (gesto?.que === "chispa") return { x: x + 44, y, largo: 74, giro: 0 };
      const [a, b] = enPantalla(porro.localToWorld(V(LARGO, 0, 0))); return { x: (x + a) / 2, y: (y + b) / 2, largo: Math.max(46, Math.hypot(a - x, b - y) * 0.8), giro: (Math.atan2(b - y, a - x) * 180) / Math.PI };
    },
    destruir: () => {
      if (!vivo) return; vivo = false;
      cancelAnimationFrame(pedido); ro.disconnect();
      lienzo.removeEventListener("pointerdown", abajo); lienzo.removeEventListener("pointermove", mover); lienzo.removeEventListener("pointerup", arriba); lienzo.removeEventListener("pointercancel", arriba);
      escena.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
      tinta.destruir(); r.dispose(); r.forceContextLoss();
    },
  };
}
export type Fumada = Awaited<ReturnType<typeof crearFumada>>;

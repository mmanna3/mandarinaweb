import * as THREE from "three";
import { esculpir, fundir, huevo, type Forma } from "./pochi";
import { tubo } from "./piezas";
import * as sonido from "./sonidos";
import { crearTinta } from "./tinta";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
const entre = (t: number, a: number, b: number) => { const k = limitar((t - a) / (b - a)); return k * k * (3 - 2 * k); };
/** Llega pasándose un poco y vuelve, como un resorte. */
const resorte = (t: number, a: number, dura = 0.9) => { const k = (t - a) / dura; return k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6.5 * k) * Math.cos(k * 13) * (1 - k); };
/** Un temblor que se apaga, desde el segundo `a`. */
const temblor = (t: number, a: number, rapido = 17) => (t < a ? 0 : Math.exp((a - t) * 4.2) * Math.sin((t - a) * rapido));

/** R: radio de la fruta. Se esculpe chica y se agranda ESCALA veces. */
const R = 0.3, ACHATADA = 0.86, ESCALA = 3.3;
const h = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** Un gajo de una fruta de `n`: mira hacia +x, con el eje de la fruta en el origen. */
function geometriaGajo(n: number) {
  const a = Math.PI / Math.max(3, n) - 0.035, s = Math.sin(a), c = Math.cos(a), centro = n > 8 ? 0.19 : 0.155;
  const cuerpo = huevo([0, 0, 0], [R, R * ACHATADA, R]), al = (sg: number): Forma => (p) => -(p.x * s + sg * p.z * c), negado = (f: Forma): Forma => (p) => -f(p);
  // Lo que está adentro de la fruta y entre los dos cortes, con los cantos redondeados.
  const forma = negado(fundir(Math.min(0.075, a * 0.12), negado(cuerpo), (p) => -al(1)(p) - 0.006, (p) => -al(-1)(p) - 0.006));
  const pulpa = new THREE.Color("#ee7f12"), clara = new THREE.Color("#ffac38"), hollejo = new THREE.Color("#f8d9a0"), k = new THREE.Color();
  return esculpir(forma, [centro, 0, 0], (p) => {
    const lomo = limitar(1 + cuerpo(p) / 0.03), r = Math.hypot(p.x, p.z), ang = Math.atan2(p.y, r - 0.02), lado = Math.sign(p.z);
    // Pancitas de jugo que salen del eje en las caras; en el lomo, hilitos blancos.
    const fibra = 0.5 + 0.5 * Math.sin(ang * 21 + Math.sin(r * 38 + lado) * 1.5) * Math.sin(r * 62 + ang * 5), hilo = Math.max(0, 1 - Math.abs(Math.sin(Math.atan2(p.z, p.x) * 6.5 + Math.sin(p.y * 24) * 0.75)) * 7) * lomo;
    const canto = limitar(1 - Math.abs(cuerpo(p) + 0.022) / 0.02) * (1 - lomo), eje = limitar(1 - r / 0.055);
    k.copy(pulpa).lerp(clara, fibra * 0.75 * (1 - lomo * 0.6)).lerp(hollejo, Math.max(hilo * 0.75, canto * 0.55, eje * 0.85));
    return `#${k.getHexString()}`;
  }, 132, 96);
}

const PETALOS = 5;
/** Una tira de cáscara. `abre`: 0 cerrada sobre la fruta, 1 desplegada como una flor. */
function doblarCascara(g: THREE.BufferGeometry, abre: number, r: number) {
  const p = g.attributes.position as THREE.BufferAttribute, NU = 20, NV = 34, curva = (1 - 1.18 * abre) / r;
  for (let j = 0, i = 0; j <= NV; j++) {
    const th = (j / NV) * Math.PI, l = th * r, x = Math.abs(curva) < 1e-3 ? l : Math.sin(l * curva) / curva, y = Math.abs(curva) < 1e-3 ? 0 : (1 - Math.cos(l * curva)) / curva, ancho = r * Math.sin(th);
    for (let q = 0; q <= NU; q++, i++) { const f = ((q / NU) * 2 - 1) * (Math.PI / PETALOS) * (1 - 0.012 * abre); p.setXYZ(i, x - ancho * (1 - Math.cos(f)), (y - r) * mezcla(ACHATADA, 0.94, abre), ancho * Math.sin(f)); }
  }
  p.needsUpdate = true;
  g.computeVertexNormals();
}

interface Opciones {
  lienzo: HTMLCanvasElement;
  /** Cuántos había antes de este, y cuántos son en total. */
  habia: number; total: number;
  quieto: boolean;
  /** El gajo nuevo se encajó con los demás. */
  onEncaja?: () => void;
  /** Se completó la mandarina. */
  onCompleta?: () => void;
  /** Ya se vio todo: se puede seguir. */
  onFin?: () => void;
  /** Sin animación: la mandarina como está, girando. */
  mirar?: boolean;
}

/** "Gajo conseguido": el gajo aparece, se junta con los anteriores y, si era el último, se arma la mandarina. No se toca: solo se mira. */
export function crearGajo({ lienzo, habia, total, quieto, onEncaja, onCompleta, onFin, mirar = false }: Opciones) {
  const completa = habia + 1 >= total;
  /** Cuándo pasa cada cosa, en segundos. */
  const T = quieto || mirar ? { sale: 0, junta: 0, encaja: 0.4, cascara: 0.5, cierra: 0.6, fin: 1.6 } : { sale: 0.55, junta: 3.3, encaja: 4.55, cascara: 5.9, cierra: 7.7, fin: completa ? 9.6 : 6 };
  const r = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, premultipliedAlpha: true, antialias: false });
  r.setClearColor(0, 0);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 16 / 9, 0.1, 40);
  escena.add(new THREE.HemisphereLight("#ffe3b4", "#6a3014", 1.7));
  const luz = new THREE.DirectionalLight("#ffdca6", 3), contra = new THREE.DirectionalLight("#ffb56a", 1.1);
  luz.position.set(2.6, 5, 4.4); luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); luz.shadow.radius = 5; luz.shadow.bias = -0.0008; luz.shadow.normalBias = 0.03;
  Object.assign(luz.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 12 });
  contra.position.set(-4, 1.5, -3);
  escena.add(luz, contra);

  const fruta = new THREE.Group(), gajos = new THREE.Group();
  escena.add(fruta); fruta.add(gajos);
  const jugoso = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35, emissive: "#c2480a", emissiveIntensity: 0.16 });
  const geo = geometriaGajo(total);
  // `pintar` guarda los colores para el cuarto (tinte); acá los usa el material común de three.
  geo.setAttribute("color", geo.getAttribute("tinte"));
  const poner = (g: THREE.BufferGeometry, m: THREE.Material, padre: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
  const lugar = (i: number) => -(i / total) * Math.PI * 2;
  for (let i = 0; i < habia; i++) { const g = poner(geo, jugoso, gajos); g.scale.setScalar(ESCALA); g.rotation.y = lugar(i); }
  const nuevo = poner(geo, jugoso, escena);

  // La cáscara y el cabito, para el final.
  const cascara = new THREE.Group(), tiras: THREE.BufferGeometry[] = [], RC = R * ESCALA * 1.045;
  const cabito = new THREE.Group();
  let entera: THREE.Mesh | null = null; // ya cerrada, sin costuras
  if (completa) {
    fruta.add(cascara, cabito);
    const poros = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; g.fillStyle = "#e9790f"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 520; i++) { g.fillStyle = i % 3 ? "rgba(168,62,4,.3)" : "rgba(255,190,90,.35)"; g.beginPath(); g.arc(h(i) * 256, h(i + 900) * 256, 1 + h(i + 50) * 1.8, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const afuera = new THREE.MeshPhysicalMaterial({ map: poros, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5, side: THREE.FrontSide }), adentro = new THREE.MeshStandardMaterial({ color: "#f3dcae", roughness: 0.95, side: THREE.BackSide });
    for (let i = 0; i < PETALOS; i++) {
      const g = new THREE.PlaneGeometry(1, 1, 20, 34), eje = new THREE.Group();
      eje.rotation.y = ((i + 0.5) / PETALOS) * Math.PI * 2; cascara.add(eje); tiras.push(g);
      doblarCascara(g, 1, RC);
      for (const m of [afuera, adentro]) poner(g, m, eje);
    }
    poros.wrapS = THREE.RepeatWrapping;
    const lisa = afuera.clone(); lisa.map = poros.clone(); lisa.map.repeat.set(PETALOS, 1);
    entera = poner(new THREE.SphereGeometry(RC, 96, 64), lisa, fruta); entera.scale.y = ACHATADA; entera.visible = false;
    const verde = new THREE.MeshStandardMaterial({ color: "#6f9234", roughness: 0.6, emissive: "#4d6a1c", emissiveIntensity: 0.35, side: THREE.DoubleSide }), palito = new THREE.MeshStandardMaterial({ color: "#6b4a22", roughness: 0.9 });
    poner(tubo([[0, -0.02, 0], [0.01, 0.09, 0], [0.05, 0.2, 0.01]], 0.03, 12, 8), palito, cabito);
    for (let i = 0; i < 5; i++) { const s = new THREE.SphereGeometry(0.1, 12, 6); s.scale(1, 0.16, 0.42).translate(0.08, 0.012, 0).rotateY((i / 5) * 6.283 + 0.3); poner(s, verde, cabito); }
    const hoja = new THREE.PlaneGeometry(0.72, 1, 16, 8), p = hoja.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = p.getX(i) / 0.72 + 0.5, w = 0.23 * Math.max(0, Math.sin(Math.PI * limitar(k) ** 0.8)) ** 0.9 * p.getY(i) * 2; p.setXYZ(i, k * 0.72, 0.25 * Math.sin(k * 2.3) + Math.abs(w) * 0.35, w); }
    hoja.computeVertexNormals();
    const o = poner(hoja, verde, cabito); o.position.set(0.045, 0.17, 0.01); o.rotation.set(0.95, -0.35, 0.12);
    cabito.position.y = RC * ACHATADA - 0.015;
  }

  // Gotitas de jugo.
  const GOTAS = 90, gotas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 2), new THREE.MeshPhysicalMaterial({ color: "#ff9a24", roughness: 0.15, clearcoat: 1, emissive: "#e0650c", emissiveIntensity: 0.35 }), GOTAS);
  gotas.frustumCulled = false; escena.add(gotas);
  const datos = Array.from({ length: GOTAS }, () => ({ p: V(), v: V(), tam: 0, edad: 9 }));
  let turno = 0;
  const salpicar = (p: THREE.Vector3, n: number, fuerza: number) => { if (quieto) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, f = fuerza * (0.45 + 0.55 * Math.random()); Object.assign(datos[(turno = (turno + 1) % GOTAS)], { p: p.clone(), v: V(Math.cos(a) * f, Math.sin(a) * f + 1.1, (Math.random() - 0.3) * f * 0.9), tam: 0.45 + Math.random(), edad: 0 }); } };

  const tinta = crearTinta(r, escena);
  // Con pocos gajos, el grupito se corre para que quede en el medio.
  const corrido = (n: number) => { const c = V(); if (n < total) for (let i = 0; i < n; i++) c.add(V(Math.cos(lugar(i)), 0, -Math.sin(lugar(i))).multiplyScalar((0.55 * ESCALA * R) / n)); return c; };
  const antesDe = corrido(habia), despues = corrido(habia + 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), q0 = V(), q1 = V(), S = V();
  const INCLINA = 0.62;
  let t = 0, hora = 0, vivo = true, pedido = 0, antes = performance.now(), listo = false, junto = false, armada = false, abierta = -1;
  const una = new Set<string>(), alPasar = (n: string, cuando: number, f: () => void) => { if (t >= cuando && !una.has(n)) { una.add(n); f(); } };

  const poses = (dt: number) => {
    const s = quieto || mirar ? 60 : t, baja = entre(s, T.junta, T.junta + 0.9), golpe = temblor(s, T.encaja), cierra = completa ? entre(s, T.cierra - 0.75, T.cierra) : 0;
    // El grupito que ya había sube desde abajo; todo gira despacio.
    const giro = 0.5 + (quieto ? 0 : hora * 0.32) + (completa ? entre(s, T.cascara, T.cierra + 1.1) * Math.PI * 2 : 0), salto = completa ? Math.abs(Math.sin(limitar((s - T.cierra) / 1.1) * Math.PI * 2)) * 0.3 * (1 - limitar((s - T.cierra) / 1.1)) : 0;
    fruta.position.set(0, mezcla(habia ? -4 : 0, completa ? -0.1 : 0, habia ? resorte(s, T.junta, 1.1) : 1) + salto + (quieto ? 0 : Math.sin(hora * 1.5) * 0.035), 0);
    fruta.rotation.set(mezcla(INCLINA, 0.24, completa ? entre(s, T.cascara, T.cierra) : 0), giro, 0, "XYZ");
    const aplasta = 1 + golpe * 0.1 + (completa ? temblor(s, T.cierra, 15) * 0.13 : 0);
    fruta.scale.set(aplasta, 2 - aplasta, aplasta);
    gajos.position.copy(antesDe).lerp(despues, entre(s, T.encaja - 0.15, T.encaja + 0.35)).multiplyScalar(-1);
    gajos.visible = habia > 0;
    fruta.updateMatrixWorld(true);

    // El gajo nuevo: aparece de golpe, se luce girando, toma carrera y se encaja.
    const sale = resorte(s, T.sale, 1), va = entre(s, T.encaja - 0.42, T.encaja), carrera = entre(s, T.junta + 0.35, T.encaja - 0.45), pega = s >= T.encaja;
    q1.copy(gajos.position); q0.copy(q1).applyMatrix4(fruta.matrixWorld);
    Q2.copy(fruta.quaternion).multiply(Q.setFromEuler(E.set(0, lugar(habia), 0)));
    if (pega) M.compose(q1, Q.setFromEuler(E.set(0, lugar(habia), 0)), S.setScalar(ESCALA)).premultiply(fruta.matrixWorld).decompose(nuevo.position, nuevo.quaternion, nuevo.scale);
    else {
      const vueltas = (1 - entre(s, T.sale, T.sale + 1.5)) * 9 + Math.sin(hora * 0.9) * 0.5;
      q1.set(habia ? -0.1 * baja : 0, 0.05 + Math.sin(hora * 2) * 0.05 + (habia ? 0.95 * baja + 0.12 * carrera : 0), 0.3 * (1 - va));
      // El eje de la fruta queda atrás: se lo corre para que gire sobre su propio medio.
      Q.setFromEuler(E.set(0.35 + Math.sin(hora * 1.3) * 0.12, -Math.PI / 2 + 0.75 + vueltas, 0.32));
      const tam = sale * mezcla(1.2, 1, Math.max(baja, va)) * ESCALA; S.set(0.155, 0, 0).applyQuaternion(Q).multiplyScalar(tam * (1 - va)); q1.sub(S);
      nuevo.position.lerpVectors(q1, q0, va * va); nuevo.quaternion.slerpQuaternions(Q, Q2, habia ? Math.max(baja * 0.75, va) : baja);
      nuevo.scale.set(tam * (1 - 0.1 * carrera * (1 - va)), tam * (1 + 0.1 * carrera * (1 - va)), tam);
    }
    nuevo.visible = sale > 0.01;

    if (completa) {
      const llega = resorte(s, T.cascara, 0.9), abre = 1 - cierra ** 1.4;
      cascara.visible = s > T.cascara && cierra < 1; entera!.visible = cierra >= 1; cascara.scale.setScalar(Math.max(0.01, mezcla(0.2, 1, llega)));
      if (abre !== abierta) { abierta = abre; for (const g of tiras) doblarCascara(g, abre, RC); }
      const brota = resorte(s, T.cierra + 0.12, 0.9); cabito.visible = brota > 0; cabito.scale.setScalar(Math.max(0.01, brota * 1.25));
    }
    const lejos = Math.max(1, 1.25 / cam.aspect); cam.position.set(0, 0.62, 8.1 * lejos); cam.lookAt(0, 0.08, 0); cam.updateMatrixWorld();

    datos.forEach((d, i) => { d.edad += dt; d.v.y -= 5.2 * dt; d.p.addScaledVector(d.v, dt); const k = limitar(1 - d.edad / 1.3), l = 1 + Math.min(0.9, d.v.length() * 0.16); gotas.setMatrixAt(i, M.compose(d.p, Q.setFromUnitVectors(q0.set(0, 1, 0), q1.copy(d.v).normalize()), S.set(1 / Math.sqrt(l), l, 1 / Math.sqrt(l)).multiplyScalar(d.tam * Math.min(1, k * 2)))); });
    gotas.instanceMatrix.needsUpdate = true;
  };

  const cuadroA = (ahora: number) => {
    pedido = requestAnimationFrame(cuadroA);
    const dt = limitar((ahora - antes) / 1000, 0.001, 0.05); antes = ahora; t += dt; hora += dt;
    if (!mirar) {
    alPasar("sale", T.sale, () => { salpicar(V(0, 0.05, 0.2), 34, 3); sonido.gajoSale(); });
    alPasar("vuela", T.encaja - 0.42, () => { if (habia) sonido.gajoVuela(); });
    if (completa) { alPasar("cascara", T.cascara, sonido.papel); alPasar("cierra", T.cierra - 0.5, sonido.papel); }
    if (t >= T.encaja && !junto) { junto = true; if (habia) salpicar(V(0, 0.1, 0.8), 22, 2.4); sonido.gajoEncaja(habia); onEncaja?.(); }
    if (completa && t >= T.cierra && !armada) { armada = true; salpicar(V(0, 0.3, 0.6), 60, 4); sonido.mandarinaCompleta(); onCompleta?.(); }
    }
    poses(dt);
    tinta.dibujar(cam);
    if (t > T.fin && !listo) { listo = true; onFin?.(); }
  };
  const medir = () => {
    const { clientWidth: w, clientHeight: alto } = lienzo;
    if (w < 1 || alto < 1) return;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, alto, false); tinta.medir(); cam.aspect = w / alto; cam.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(medir); ro.observe(lienzo);
  medir();
  pedido = requestAnimationFrame((a) => { antes = a; cuadroA(a); });
  return {
    /** Para las pruebas: ir a un segundo dado. */
    ir: (x: number) => { t = x; },
    segundo: () => t,
    destruir: () => {
      if (!vivo) return; vivo = false;
      cancelAnimationFrame(pedido); ro.disconnect();
      escena.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
      tinta.destruir(); r.dispose(); r.forceContextLoss();
    },
  };
}
export type EscenaGajo = ReturnType<typeof crearGajo>;

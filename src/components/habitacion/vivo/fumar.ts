import * as THREE from "three";
import { CEPAS, cogollo, crearFrasco, materialFlor } from "./frasco";
import { REVELADO } from "./color.js";
import * as sonido from "./sonidos";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
/** Cuánto avanzó algo que empieza en el segundo `a` y termina en el `b`. */
const entre = (t: number, a: number, b: number) => { const k = limitar((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const campana = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)) ** 0.7);

/** Cuándo arranca cada parte, en segundos. */
const PASOS: [number, string][] = [[0, "Un cogollito…"], [2.6, "Picando"], [5.7, "Al papel"], [8.4, "Enrolando"], [11.7, "Fuego"], [14.8, ""]];
const PITADAS = [15.1, 17, 18.9], FIN = 21;

/** El frasco en primer plano y, si se fuma, todo lo que sigue. Los gestos dependen solo del tiempo. */
export async function crearFumada({ lienzo, cepa, onPaso, onFin }: { lienzo: HTMLCanvasElement; cepa: string; onPaso: (p: string) => void; onFin: () => void }) {
  const c = CEPAS[cepa], logo = new Image(); logo.src = "/mandarina.png";
  await logo.decode();
  const r = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, premultipliedAlpha: true, antialias: false });
  r.setClearColor(0, 0);
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 16 / 9, 0.1, 40), aire = new THREE.Scene();

  escena.add(new THREE.HemisphereLight("#ffdca8", "#4a2412", 1.5));
  const luz = new THREE.DirectionalLight("#ffd39a", 3.1);
  luz.position.set(3, 5.5, 4.2); luz.castShadow = true;
  luz.shadow.mapSize.set(2048, 2048); luz.shadow.radius = 5; luz.shadow.bias = -0.0008; luz.shadow.normalBias = 0.02;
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
  const flor = malla(cogollo(c, 29), materialFlor());

  // El picador: dos mitades de metal con dientes; la de arriba, con la mandarina.
  const metal = mat("#a39a86", 0.38, { metalness: 0.5 }), oscuro = mat("#57503f", 0.6, { metalness: 0.4 }), R = 0.46;
  const moleteado = (h: number) => { const g = new THREE.CylinderGeometry(R, R, h, 96, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (i % 2) { p.setX(i, p.getX(i) * 1.025); p.setZ(i, p.getZ(i) * 1.025); } g.computeVertexNormals(); return g; };
  const base = grupo(), tapa = grupo(), dientes = (padre: THREE.Object3D, y: number, s: number) => { for (const [n, rr] of [[6, 0.17], [11, 0.32]]) for (let i = 0; i < n; i++) malla(new THREE.ConeGeometry(0.026, 0.13, 4), metal, [Math.cos((i / n) * 6.283) * rr, y, Math.sin((i / n) * 6.283) * rr], padre).rotation.x = s < 0 ? Math.PI : 0; };
  malla(moleteado(0.24), metal, [0, 0.12, 0], base); malla(new THREE.CylinderGeometry(R * 0.9, R * 0.9, 0.22, 48, 1, true), oscuro, [0, 0.13, 0], base);
  malla(new THREE.CircleGeometry(R, 48).rotateX(-Math.PI / 2), oscuro, [0, 0.05, 0], base); malla(new THREE.RingGeometry(R * 0.9, R, 64).rotateX(-Math.PI / 2), metal, [0, 0.241, 0], base); malla(new THREE.CircleGeometry(R, 48).rotateX(Math.PI / 2), metal, [0, 0.002, 0], base);
  dientes(base, 0.11, 1);
  malla(moleteado(0.2), metal, [0, 0.1, 0], tapa); malla(new THREE.CylinderGeometry(R * 0.95, R, 0.03, 64), metal, [0, 0.21, 0], tapa); malla(new THREE.CircleGeometry(R * 0.9, 48).rotateX(Math.PI / 2), oscuro, [0, 0.05, 0], tapa); dientes(tapa, 0.0, -1);
  const sello = textura(512, 512, (g) => { g.fillStyle = "#e8b765"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.strokeStyle = "#5a2b10"; g.lineWidth = 10; g.beginPath(); g.arc(256, 256, 232, 0, 7); g.stroke(); g.drawImage(logo, 90, 20, 1020, 710, 66, 120, 380, 264); });
  malla(new THREE.CircleGeometry(R * 0.84, 64).rotateX(-Math.PI / 2), mat("#fff", 0.7, { map: sello }), [0, 0.2265, 0], tapa);
  const mota = new THREE.OctahedronGeometry(0.021, 0).scale(1.4, 0.6, 1);
  const migas = (n: number) => { const m = new THREE.InstancedMesh(mota, mat("#fff", 0.95), n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const k = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, k.set(i % 9 === 0 ? c.pistilo : i % 4 === 0 ? c.hojita : c.calices[i % c.calices.length]).multiplyScalar(azar(0.6, 1.15))); return m; };
  const picado = migas(420), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  for (let i = 0; i < 420; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * R * 0.84; picado.setMatrixAt(i, M.compose(V(Math.cos(a) * d, 0.06 + (1 - d / R) * 0.12 * Math.random() + 0.05, Math.sin(a) * d), Q.setFromEuler(E.set(azar(0, 6), azar(0, 6), azar(0, 6))), V(1.3, 1.3, 1.3))); }
  base.add(picado);

  // Papel: una hoja que se curva hasta cerrarse en tubo.
  const LARGO = 1.7, ANCHO = 0.66, NU = 40, NV = 34, RADIO = [0.074, 0.1];
  const hojaTex = textura(512, 256, (g) => { g.fillStyle = "#f3e7c9"; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 128; i += 2) { g.fillStyle = "rgba(150,115,60,.07)"; g.fillRect(i * 4, 0, 2, 256); } g.fillStyle = "rgba(255,255,245,.6)"; g.fillRect(0, 0, 512, 16); });
  const papel = malla(new THREE.PlaneGeometry(1, 1, NU, NV), mat("#fff", 0.9, { map: hojaTex })), pp = papel.geometry.attributes.position as THREE.BufferAttribute;
  const curvar = (k: number) => {
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const u = i / NU, s = (j / NV - 0.5) * ANCHO, cu = mezcla(1.1, 1 / mezcla(RADIO[0], RADIO[1], u), k ** 1.6), a = s * cu, rr = 1 / cu + 0.012 * k * (j / NV);
      pp.setXYZ(j * (NU + 1) + i, (u - 0.5) * LARGO, 1 / cu - rr * Math.cos(a), rr * Math.sin(a));
    }
    pp.needsUpdate = true; papel.geometry.computeVertexNormals();
  };
  const N = 460, relleno = migas(N), destino = Array.from({ length: N }, () => ({ x: azar(-0.78, 0.78), z: (Math.random() + Math.random() - 1) * 0.12, y: Math.random() ** 2 * 0.075, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(azar(0, 6), azar(0, 6), azar(0, 6))), s: azar(0.7, 1.3), d: azar(0, 0.12) }));
  escena.add(relleno);

  // El porro armado: el papel se acorta al fumar; la boca queda en -x.
  const porro = grupo(), cuerpoP = malla(new THREE.CylinderGeometry(RADIO[1], RADIO[0], 1, 36, 1).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), mat("#f3e7c9", 0.9), [0, 0, 0], porro);
  const puntita = malla(new THREE.LatheGeometry([[0.1, 0], [0.085, 0.05], [0.03, 0.1], [0.02, 0.15], [0.034, 0.22], [0, 0.23]].map(([x, y]) => new THREE.Vector2(x, y)), 14).rotateZ(-Math.PI / 2), mat("#ecdcb6", 0.95, { flatShading: true }), [LARGO, 0, 0], porro);
  const costura = malla(new THREE.CylinderGeometry(0.004, 0.004, 1, 5).rotateZ(Math.PI / 2 - 0.0).translate(0.5, 0, 0), mat("#c9b587"), [0, 0.092, 0.03], porro);
  const quemado = malla(new THREE.CylinderGeometry(RADIO[1] * 1.01, RADIO[1] * 1.02, 0.035, 30).rotateZ(-Math.PI / 2), mat("#2c1d14", 1), [0, 0, 0], porro);
  const ascua = mat("#4a1505", 1, { emissive: new THREE.Color("#ff5a14"), emissiveIntensity: 0 }), rugosa = (g: THREE.BufferGeometry, k: number) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + k * Math.sin(p.getX(i) * 90 + p.getY(i) * 70) * Math.cos(p.getZ(i) * 80); p.setXYZ(i, p.getX(i), p.getY(i) * n, p.getZ(i) * n); } g.computeVertexNormals(); return g; };
  const brasa = malla(rugosa(new THREE.CylinderGeometry(0.085, RADIO[1], 0.06, 30, 3).rotateZ(-Math.PI / 2), 0.05), ascua, [0, 0, 0], porro);
  const ceniza = malla(rugosa(new THREE.CylinderGeometry(0.046, 0.086, 1, 26, 14).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), 0.14), mat("#7d766c", 1), [0, 0, 0], porro);

  // Encendedor, con la etiqueta gastada en la base.
  const encendedor = grupo(), eliptico = (r1: number, r2: number, h: number, y: number, m: THREE.Material, z = 0) => malla(new THREE.CylinderGeometry(r1, r2, h, 48).scale(1, 1, 0.62), m, [0, y, z], encendedor);
  const plastico = mat("#c8401f", 0.3);
  eliptico(0.215, 0.205, 0.8, 0.42, plastico); eliptico(0.205, 0.19, 0.03, 0.005, plastico); eliptico(0.2, 0.215, 0.03, 0.835, mat("#8f2a12", 0.4));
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
  const humos = Array.from({ length: 150 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: nube, transparent: true, depthTest: false, depthWrite: false, opacity: 0 })); m.visible = false; aire.add(m); return { m, v: V(), edad: 1, dura: 1, tam: 1, crece: 1, op: 0 }; });
  let turno = 0;
  const humear = (p: THREE.Vector3, v: THREE.Vector3, tam: number, crece: number, dura: number, op: number) => { const h = humos[(turno = (turno + 1) % humos.length)]; h.m.position.copy(p); h.m.material.rotation = Math.random() * 6; Object.assign(h, { v, edad: 0, dura, tam, crece, op }); };

  // ───── Tinta ─────
  const tColor = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), tTrazos = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), res = new THREE.Vector2(1, 1);
  const cambios: { o: THREE.Mesh; m: THREE.Material | THREE.Material[]; t: THREE.Material | null }[] = [];
  let id = 0;
  escena.traverse((o) => {
    const x = o as THREE.Mesh;
    if (!x.isMesh) return;
    const n = ++id, vidrio = x.userData.contorno;
    cambios.push({ o: x, m: x.material, t: x.userData.sinTinta || (x as unknown as THREE.InstancedMesh).isInstancedMesh ? null : new THREE.ShaderMaterial({ side: vidrio ? THREE.BackSide : THREE.DoubleSide, blending: THREE.NoBlending, uniforms: { id: { value: new THREE.Vector2(((n * 97) % 255 + 1) / 255, ((n * 31) % 199 + 1) / 255) } },
      vertexShader: "varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: "uniform vec2 id; varying vec3 n; void main(){ vec3 m = normalize(n) * (gl_FrontFacing ? 1. : -1.); gl_FragColor = vec4(id, m.x * .5 + .5, m.y * .5 + .5); }" }) });
  });
  const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { tColor: { value: tColor.texture }, tTrazos: { value: tTrazos.texture }, res: { value: res }, esc: { value: 1 } }, vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `uniform sampler2D tColor, tTrazos; uniform vec2 res; uniform float esc; ${REVELADO}
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 s = gl_FragCoord.xy / res, px = 1. / res, g = gl_FragCoord.xy / esc / 1000.;
        vec4 c = texture2D(tColor, s); vec3 p = c.a > .001 ? revelado(c.rgb / c.a, vec2(.52, .5)) : vec3(0.);
        vec2 w = s + (vec2(ns(g * 230.), ns(g * 230. + 40.)) - .5) * px * 1.8 * esc, o = px * esc * (.75 + .5 * ns(g * 60.)); vec4 a = texture2D(tTrazos, w); float li = 0., ln = 0.;
        for (int k = 0; k < 4; k++) { vec2 d = k == 0 ? vec2(o.x,0) : k == 1 ? vec2(-o.x,0) : k == 2 ? vec2(0,o.y) : vec2(0,-o.y); vec4 b = texture2D(tTrazos, w + d); li = max(li, step(.003, distance(a.rg, b.rg))); ln = max(ln, distance(a.ba, b.ba) * step(.001, a.r) * step(.001, b.r)); }
        float t = clamp(max(li * .8, smoothstep(.3, .8, ln) * .5) * (.65 + .5 * ns(g * 90.)), 0., 1.);
        p = mix(p, p * vec3(.24, .16, .11), t) + (h(gl_FragCoord.xy) - .5) * .024; float al = max(c.a, t * .8);
        gl_FragColor = vec4(mix(vec3(.09, .05, .03), p, c.a) * al, al); }` }));
  cuadro.frustumCulled = false;
  const escCuadro = new THREE.Scene().add(cuadro), camCuadro = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ───── La coreografía ─────
  let t = -1, hora = 0, giro = 0, vGiro = 0, paso = "", vivo = true, pedido = 0, antes = performance.now(), avisado = false;
  const sonados = new Set<string>(), una = (nombre: string, cuando: number, f: () => void) => { if (t >= cuando && t < cuando + 0.5 && !sonados.has(nombre)) { sonados.add(nombre); f(); } };
  const CAMARAS: [number, number, THREE.Vector3, THREE.Vector3][] = [[0, 0, V(0.6, 1.9, 6.6), V(0.6, 0.98, 0)], [0, 1.7, V(0.1, 3.7, 5.3), V(0.05, 0.42, 0)], [5.6, 6.7, V(-0.1, 2.9, 3.9), V(0, 0.22, 0.4)], [10.8, 12, V(0.15, 1.5, 4.9), V(0.15, 0.82, 0.5)], [14.6, 16.4, V(0.1, 1.45, 4.1), V(0.02, 1.02, 0.6)]];
  const q0 = V(), q1 = V();
  const poses = (dt: number) => {
    const T = Math.max(0, t);
    cam.position.copy(CAMARAS[0][2]); q0.copy(CAMARAS[0][3]);
    for (const [a, b, p, m] of CAMARAS.slice(1)) { const k = entre(T, a, b); cam.position.lerp(p, k); q0.lerp(m, k); }
    // En pantallas angostas se aleja para que entre todo.
    const lejos = Math.max(1, 1.5 / cam.aspect); cam.position.sub(q0).multiplyScalar(lejos).add(q0);
    cam.position.x += Math.sin(hora * 0.5) * 0.03; cam.position.y += Math.sin(hora * 0.37) * 0.02;
    cam.lookAt(q0); cam.updateMatrixWorld();

    // Frasco
    const s = entre(T, 0, 1.2);
    frasco.position.set(mezcla(-0.35, -1.75, s), 0, mezcla(0, -0.6, s)); frasco.scale.setScalar(mezcla(1, 0.78, s));
    frasco.rotation.y = giro + 0.12 + Math.sin(hora * 0.6) * 0.05 * (1 - s);
    const lt = entre(T, 0.1, 0.7), lb = entre(T, 0.6, 1.5);
    f.tapa.position.set(mezcla(0, 1.15, lb), f.cuerpo + 0.8 * lt - (f.cuerpo + 0.72) * lb ** 1.6, mezcla(0, 0.85, lb)); f.tapa.rotation.z = -0.35 * lt * (1 - lb);
    // Cogollo: sale, salta al picador y ahí se pica.
    const sale = entre(T, 0.7, 1.5), cae = limitar((T - 1.5) / 0.75);
    q0.set(frasco.position.x, mezcla(1.2, 2.05, sale), frasco.position.z); q1.set(0.35, 0.33, 0.15);
    flor.position.lerpVectors(q0, q1, cae); flor.position.y += Math.sin(cae * Math.PI) * 0.35;
    flor.rotation.set(cae * 1.45, hora * 0.8 * (1 - cae) + 1, cae * 0.5); flor.scale.setScalar(0.62); flor.visible = t >= 0.7 && T < 3;

    // Picador
    const entra = entre(T, 0.2, 1.3), tuerce = entre(T, 2.95, 3.2) * (1 - entre(T, 4.8, 5.05)), ang = Math.sin((T - 3) * 5.4) * 0.95 * tuerce, vibra = tuerce * Math.sin(hora * 60) * 0.004;
    const alza = entre(T, 6, 6.6), va = entre(T, 6.6, 8), sev = entre(T, 8, 8.8);
    base.visible = tapa.visible = t >= 0;
    base.position.set(mezcla(mezcla(mezcla(3.8, 0.35, entra), -0.85, alza), 0.75, va) + sev * 1.0 + vibra, alza * 0.72 * (1 - sev), mezcla(mezcla(0.15, 0.5, alza), 0.35, sev));
    base.rotation.set(0, -ang * 0.35, 0); base.rotation.z = -1.95 * alza * (1 - sev); base.rotation.x = Math.sin(hora * 30) * 0.05 * va * (1 - sev);
    const pone = entre(T, 2.3, 2.9), saca = entre(T, 5.05, 5.7), arr = pone * (1 - saca);
    tapa.position.set(mezcla(mezcla(4.9, 1.5, entra), base.position.x, arr) + saca * 0.15, mezcla(0, 0.245, arr) + Math.sin(Math.PI * (pone < 1 ? pone : saca)) * 0.55, mezcla(-0.45, 0.15, arr) - saca * 0.35);
    tapa.rotation.y = 0.3 + ang + saca;
    picado.visible = T > 3; picado.scale.setScalar(1); picado.count = Math.round(420 * (1 - entre(T, 6.6, 8)));

    // Papel y relleno
    const llega = entre(T, 5.4, 6.2), k = entre(T, 8.4, 10.3), vaiven = Math.sin((T - 8.4) * 6.5) * entre(T, 8.6, 9.2) * (1 - entre(T, 10, 10.6)), armado = T > 10.3;
    papel.visible = t >= 0 && !armado; curvar(k);
    papel.position.set(0, 0.012, mezcla(2.6, 0.55, llega) + vaiven * 0.09); papel.rotation.x = vaiven * 0.75 * k;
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
    porro.visible = armado;
    porro.position.set(-LARGO / 2 - 0.02 * sube, mezcla(0.1, 1.02, sube), mezcla(0.55 + vaiven * 0.09, 0.6, sube)); porro.rotation.set(vaiven * 0.75, 0, 0.16 * sube + Math.sin(hora * 1.1) * 0.012 * sube);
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
    encendedor.position.set(punta.x + 0.07 + (1 - viene) * 0.9 + seVa * 1.4, punta.y - 1.36 - (1 - viene) * 1.6 - seVa * 1.5, punta.z + 0.02); encendedor.rotation.set(0, -0.12, (1 - viene) * -0.4 - seVa * 0.4);
    rueda.rotation.z = -entre(T, 12.75, 12.95) * 3; boton.position.y = 0.88 - 0.03 * entre(T, 12.8, 12.95) * (1 - entre(T, 14.25, 14.4));
    const fuego = entre(T, 12.92, 13.08) * (1 - entre(T, 14.25, 14.4));
    encendedor.updateMatrixWorld(); llama.position.set(-0.07, 1.02, 0).applyMatrix4(encendedor.matrixWorld); llama.quaternion.copy(cam.quaternion); llama.visible = fuego > 0;
    (llama.material as THREE.ShaderMaterial).uniforms.k.value = fuego; (llama.material as THREE.ShaderMaterial).uniforms.hora.value = hora;
    luzLlama.position.copy(punta).add(V(0.05, 0.05, 0.35)); luzLlama.intensity = fuego * (3.2 + 0.4 * Math.sin(hora * 23)) + pit * 1.4;

    // Humo
    if (prende > 0.3) {
      punta.set(largo + 0.1, 0.03, 0).applyMatrix4(porro.matrixWorld);
      if (Math.random() < dt * 22) humear(punta, V(azar(-0.03, 0.05), azar(0.3, 0.42), 0), 0.05, 0.13, azar(1.8, 2.8), 0.3);
      PITADAS.forEach((p, i) => { const b = campana(T, p + 1.05, p + 2.1); if (b > 0 && Math.random() < dt * (26 + 22 * i)) humear(q1.set(-LARGO / 2 - 0.25, 1, 0.8), V(azar(0.25, 0.75), azar(-0.02, 0.4), azar(0.1, 0.5)), 0.22 + 0.16 * i, 0.45 + 0.45 * i, azar(2.2, 3.4), 0.13 + 0.06 * i); });
      if (T > 19.6 && Math.random() < dt * 60) humear(q1.set(azar(-1.3, 1.3), azar(0, 1.7), 1.6), V(azar(-0.2, 0.2), azar(0, 0.25), 0.2), 0.5, 1, 3, 0.45);
    }
    una("frasco", 0.12, sonido.destapar); una("picar1", 3, sonido.picar); una("picar2", 3.6, sonido.picar); una("picar3", 4.2, sonido.picar); una("papel", 5.6, sonido.papel); una("cae", 6.7, sonido.papel); una("rolar", 8.6, sonido.papel); una("rolar2", 9.5, sonido.papel);
    una("chispa", 12.8, sonido.encendedor); PITADAS.forEach((p, i) => una(`pitada${i}`, p, sonido.pitada));
  };

  const cuadroA = (ahora: number) => {
    pedido = requestAnimationFrame(cuadroA);
    const dt = limitar((ahora - antes) / 1000, 0.001, 0.05); antes = ahora; hora += dt;
    if (t >= 0) t += dt;
    giro += vGiro * dt; if (!agarrado) { vGiro *= 1 - Math.min(1, dt * 3); giro += (0 - giro) * Math.min(1, dt * (t >= 0 ? 3 : 0.5)); }
    poses(dt);
    for (const h of humos) { h.edad += dt; const k = h.edad / h.dura; h.m.visible = k < 1; if (k >= 1) continue; h.m.position.addScaledVector(h.v, dt); h.v.multiplyScalar(1 - dt * 0.5); h.m.scale.setScalar(h.tam + h.crece * h.edad); h.m.material.opacity = h.op * Math.min(1, k * 7) * (1 - k) ** 1.2; }
    r.setRenderTarget(tColor); r.render(escena, cam);
    for (const x of cambios) if (x.t) x.o.material = x.t; else x.o.layers.set(3);
    r.shadowMap.autoUpdate = false; r.setRenderTarget(tTrazos); r.render(escena, cam); r.shadowMap.autoUpdate = true;
    for (const x of cambios) { x.o.material = x.m; x.o.layers.set(0); }
    r.setRenderTarget(null); r.render(escCuadro, camCuadro);
    r.autoClear = false; r.render(aire, cam); r.autoClear = true;
    if (t >= 0) { const p = PASOS.filter(([a]) => t >= a).at(-1)![1]; if (p !== paso) onPaso((paso = p)); }
    if (t > FIN && !avisado) { avisado = true; onFin(); }
  };
  const medir = () => {
    const { clientWidth: w, clientHeight: h } = lienzo, dpr = Math.min(devicePixelRatio || 1, 2);
    r.setPixelRatio(dpr); r.setSize(w, h, false); r.getDrawingBufferSize(res); tColor.setSize(res.x, res.y); tTrazos.setSize(res.x, res.y);
    (cuadro.material as THREE.ShaderMaterial).uniforms.esc.value = res.y / 1000; cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  let agarrado = false, xAntes = 0;
  const abajo = (e: PointerEvent) => { if (t >= 0) return; agarrado = true; xAntes = e.clientX; lienzo.setPointerCapture(e.pointerId); };
  const mover = (e: PointerEvent) => { if (!agarrado) return; const d = (e.clientX - xAntes) * 0.009; xAntes = e.clientX; giro += d; vGiro = d * 40; };
  const arriba = () => { agarrado = false; };
  lienzo.addEventListener("pointerdown", abajo); lienzo.addEventListener("pointermove", mover); lienzo.addEventListener("pointerup", arriba); lienzo.addEventListener("pointercancel", arriba);
  const ro = new ResizeObserver(medir); ro.observe(lienzo);
  medir();
  pedido = requestAnimationFrame(cuadroA);
  return {
    fumar: () => { if (t < 0) t = 0; },
    /** Para las pruebas: ir a un segundo dado. */
    ir: (x: number) => { t = x; },
    segundo: () => t,
    destruir: () => {
      if (!vivo) return; vivo = false;
      cancelAnimationFrame(pedido); ro.disconnect();
      lienzo.removeEventListener("pointerdown", abajo); lienzo.removeEventListener("pointermove", mover); lienzo.removeEventListener("pointerup", arriba); lienzo.removeEventListener("pointercancel", arriba);
      escena.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
      tColor.dispose(); tTrazos.dispose(); r.dispose(); r.forceContextLoss();
    },
  };
}
export type Fumada = Awaited<ReturnType<typeof crearFumada>>;

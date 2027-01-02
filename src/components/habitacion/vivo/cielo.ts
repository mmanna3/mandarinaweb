import * as THREE from "three";
import type { crearAmbiente } from "./ambientes";
import { ESTRELLAS, VENTANA, VIDRIOS } from "./medidas.js";

/** Lo que tarda en dar toda la vuelta, de luna a luna, en segundos. */
export const DURA_CICLO = 480;
/** Cuántos segundos reales dura cada uno del ciclo: con 5, el día entero son 40 minutos. */
const LENTO = 5, REAL = 1000 * LENTO;
/** Cuánta luz de día entra al cuarto: está siempre nublado, para que no cambie tanto respecto de la noche. */
const LUZ_DIA = 0.5;
/** Lo que tarda en irse la última frutilla después de que deja de llover, en segundos. */
const CAEN = 9;
const CLAVE = "mandarina:cielo:v1";

type Color = [number, number, number];
interface Momento {
  t: number; etapa: string;
  /** Cielo: arriba, al medio y sobre los techos. */
  a: Color; m: Color; b: Color;
  /** Edificios de atrás y de adelante. */
  lejos: Color; cerca: Color;
  /** Nubes: del lado de la luz y la panza. */
  nube: Color; panza: Color;
  /** cubre: cuánto tapan las nubes; claro: cuánta luz de día entra; brillo: qué tan fuerte. */
  cubre: number; lluvia: number; gotas: number; estrellas: number; luces: number; claro: number; brillo: number;
}
const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as Color;
const paleta = (s: string) => { const [a, m, b, lejos, cerca, nube, panza] = s.split(" ").map(hex); return { a, m, b, lejos, cerca, nube, panza }; };
const NOCHE = paleta("#282825 #3a3328 #644a2e #6b4125 #2e1d13 #4b4a48 #2b2d2f");
const ALBA = paleta("#4a5568 #a77f72 #eda766 #8d5d4a #3f2a2a #f0b48a #87697a");
const MANANA = paleta("#6f9aa6 #a9bfae #f0d29a #a98a70 #5c4a44 #fbe6be #b0a294");
const DIA = paleta("#7b9ca3 #9db6b0 #d2d0b4 #a99a84 #62605a #fbf3dc #b3bdb6");
const TORMENTA = paleta("#59646a #6f7a7c #98a09a #6f7572 #3a4042 #929a99 #565f64");
const NUBLADO = paleta("#8b9797 #a4aca6 #c6c6b4 #918f86 #55544f #c9ccc2 #8f9896");
const TARDE = paleta("#7d9a9c #cdb68a #f2c274 #a97a58 #553c34 #fde0a4 #b38d78");
const OCASO = paleta("#5b5a70 #c4765a #f39a4a #8a4a38 #38211f #f7a566 #834f58");
const ANOCHECE = paleta("#30364a #5e4a55 #a8644a #6d4038 #2c1b1b #7d5a5f #40384a");

const seco = { cubre: 0.28, lluvia: 0, gotas: 0, estrellas: 0, luces: 0, claro: 1, brillo: 1 };
/** El día entero. Entre un momento y el siguiente va cambiando de a poco. */
const CICLO: Momento[] = [
  { t: 0, etapa: "noche", ...NOCHE, ...seco, cubre: 0, estrellas: 1, luces: 1, claro: 0 },
  { t: 68, etapa: "noche", ...NOCHE, ...seco, cubre: 0, estrellas: 1, luces: 1, claro: 0 },
  { t: 92, etapa: "amanecer", ...ALBA, ...seco, cubre: 0.2, estrellas: 0.12, luces: 0.55, claro: 0.45, brillo: 0.86 },
  { t: 112, etapa: "amanecer", ...MANANA, ...seco, cubre: 0.72, luces: 0.12, claro: 0.9, brillo: 0.96 },
  { t: 135, etapa: "sol", ...DIA, ...seco, cubre: 0.9, brillo: 0.88 },
  { t: 182, etapa: "sol", ...DIA, ...seco, cubre: 0.95, brillo: 0.86 },
  { t: 206, etapa: "tormenta", ...TORMENTA, ...seco, cubre: 1, luces: 0.25, brillo: 0.8 },
  { t: 216, etapa: "lluvia", ...TORMENTA, ...seco, cubre: 1, lluvia: 0.7, gotas: 0.75, luces: 0.4, brillo: 0.74 },
  { t: 264, etapa: "lluvia", ...TORMENTA, ...seco, cubre: 1, lluvia: 0.7, gotas: 1, luces: 0.4, brillo: 0.76 },
  { t: 280, etapa: "escampa", ...NUBLADO, ...seco, cubre: 0.7, gotas: 0.75, luces: 0.1, brillo: 0.92 },
  { t: 298, etapa: "sol", ...DIA, ...seco, cubre: 0.92, gotas: 0.2, brillo: 0.9 },
  { t: 326, etapa: "sol", ...DIA, ...seco, cubre: 0.9, brillo: 0.88 },
  { t: 348, etapa: "nublado", ...NUBLADO, ...seco, cubre: 1, brillo: 0.88 },
  { t: 372, etapa: "nublado", ...NUBLADO, ...seco, cubre: 1, brillo: 0.88 },
  { t: 394, etapa: "atardecer", ...TARDE, ...seco, cubre: 0.62, luces: 0.08, brillo: 0.97 },
  { t: 416, etapa: "atardecer", ...OCASO, ...seco, cubre: 0.38, luces: 0.45, claro: 0.66, brillo: 0.88 },
  { t: 438, etapa: "anochecer", ...ANOCHECE, ...seco, cubre: 0.24, estrellas: 0.3, luces: 0.85, claro: 0.2, brillo: 0.8 },
  { t: 460, etapa: "noche", ...NOCHE, ...seco, cubre: 0, estrellas: 1, luces: 1, claro: 0 },
  { t: DURA_CICLO, etapa: "noche", ...NOCHE, ...seco, cubre: 0, estrellas: 1, luces: 1, claro: 0 },
];
const COLORES = ["a", "m", "b", "lejos", "cerca", "nube", "panza"] as const, NUMEROS = ["cubre", "lluvia", "gotas", "estrellas", "luces", "claro", "brillo"] as const;
/** El color `c` teñido del de la canción: queda igual de claro u oscuro. */
const tenir = (c: Color, tono: Color, k: number) => { const luz = ([r, g, b]: Color) => r * 0.3 + g * 0.59 + b * 0.11, f = luz(c) / luz(tono); return c.map((x, i) => x + (Math.min(1, tono[i] * f) - x) * k) as Color; };
/** Cuánto manda el color de la canción en el cielo. */
const TIÑE = 0.72;
/** Lo que tarda el plato volador en cruzar y lo que tarda en volver, y cada cuánto pasa una estrella fugaz y cuánto dura. En segundos. */
const CRUZA = 34, VUELVE = 22, FUGAZ = [11, 26], ESTELA = 1.5;
const suave = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Dónde andan la luna y el sol, en una imagen de 1440 × 810. La luna sale a la izquierda, cruza y se va; atrás viene el sol. */
const donde = (t: number) => {
  const tl = t > DURA_CICLO / 2 ? t - DURA_CICLO : t, lx = 283.1 + 3.1 * tl, k = (t - 78) / 356;
  return { luna: [lx, 149.9 + 0.00186 * (lx - 400) ** 2], sol: k > 0 && k < 1 ? [252 + k * 336, 425 - Math.sin(k * Math.PI) * 268] : [-900, 900] };
};
/** Con el astro ahí, para dónde sale el rayo que entra: cuánto se corre y cuánto baja por cada metro. */
const rumbo = ([x, y]: number[]) => [Math.max(-1.6, Math.min(1.5, (1.2 * (400 - x)) / 116.9)), 1.05 * Math.max(0.42, Math.min(1.1, (335 - y) / 159.7))];

export function crearCielo(mascara: THREE.Texture, ciudad: THREE.Texture, calmo: boolean, pinta?: ReturnType<typeof crearAmbiente>["pinta"]) {
  const c3 = () => ({ value: new THREE.Vector3() });
  const u = {
    tCielo: { value: mascara }, tCiudad: { value: ciudad },
    cA: c3(), cM: c3(), cB: c3(), cLejos: c3(), cCerca: c3(), cNube: c3(), cPanza: c3(),
    /** Nubes, lluvia, gotas en el vidrio, estrellas. */
    clima: { value: new THREE.Vector4(0, 0, 0, 1) },
    luces: { value: 1 }, luna: { value: new THREE.Vector3() }, sol: { value: new THREE.Vector3() }, viento: { value: 0 }, llueve: { value: 0 },
    relampago: { value: new THREE.Vector2(0, 400) },
    rayo: { value: new THREE.Vector4(1.2, 1.05, 1, 1) }, cRayo: { value: new THREE.Vector3(0.76, 0.87, 1) },
    rotos: { value: [0, 0, 0, 0, 0, 0] },
    /** La lluvia de frutillas: hace cuánto empezó, y entre qué momentos no salió ninguna. */
    tFrutilla: { value: null as THREE.Texture | null }, frutillas: { value: new THREE.Vector3(-1, 0, 0) },
    /** El plato volador: por dónde va; con -1 no hay. Y la estrella fugaz: de dónde sale y por qué parte va. */
    ovni: { value: -1 }, fugaz: { value: new THREE.Vector3(0, 0, -1) },
    /** Lo que se moja del otro lado de un vidrio roto: centro, ancho y cuánto. */
    charco: { value: new THREE.Vector3(VENTANA.x, 0.4, 0) },
  };
  // El cielo sigue donde quedó en la visita anterior; la primera vez, con la luna.
  const quedo = (() => { try { const s = parseFloat(localStorage.getItem(CLAVE) ?? ""); return Number.isFinite(s) ? Math.min(DURA_CICLO, Math.max(0, s)) : 0; } catch { return 0; } })();
  let despierto = performance.now(), desde = despierto - quedo * REAL, llovido = 0, proximo = 5, brilla = 9, trueno = -1, estado = { ...CICLO[0] }, t = 0, antes = -1;
  const caen = u.frutillas.value;
  let quiereFrutillas = false, propio: string | undefined, vuelve = 0, falta = 0;
  return {
    u,
    /** Empieza o deja de llover frutillas, como la de la tapa del tema. Las que ya venían cayendo terminan de caer. */
    async frutillas(si: boolean) {
      if (quiereFrutillas === si) return;
      quiereFrutillas = si;
      if (!si) { if (caen.x >= 0) { caen.y = caen.x; caen.z = 1e6; } return; }
      if (!u.tFrutilla.value) {
        const t = await new THREE.TextureLoader().loadAsync("/habitacion/frutilla.webp").catch(() => null);
        if (!t) { quiereFrutillas = false; return; }
        t.minFilter = THREE.LinearMipmapLinearFilter;
        u.tFrutilla.value ??= t;
        if (!quiereFrutillas) return;
      }
      if (caen.x < 0) caen.set(0, 0, 0); else caen.z = caen.x;
    },
    /** Lo que suma la canción en la ventana. Lo que ya estaba cruzando termina de cruzar. */
    propio(que?: string) { if (propio === que) return; propio = que; vuelve = 2; falta = 3; },
    /** Si cruza algo que hay que dibujar seguido. */
    cruza: () => caen.x >= 0 || u.ovni.value >= 0 || u.fugaz.value.z >= 0,
    /** Si hay alguna frutilla cayendo. */
    caenFrutillas: () => caen.x >= 0,
    estado: () => ({ ...estado, t }),
    /** Cuántos días enteros pasaron desde que se abrió la página o se ordenó el cuarto (aunque se haya cambiado de pestaña). */
    dias: () => Math.floor((performance.now() - despierto) / REAL / DURA_CICLO),
    /** Vuelve a contar los días desde ahora. El cielo sigue como está. */
    descansar() { despierto = performance.now(); },
    /** Va a ese segundo del ciclo (para las pruebas). */
    saltar(s: number) { desde = despierto = performance.now() - s * REAL; },
    /** Anota por dónde va, para la próxima visita. */
    guardar() { try { localStorage.setItem(CLAVE, String(Math.round((((performance.now() - desde) / REAL) % DURA_CICLO) * 10) / 10)); } catch { /* la próxima empieza de noche */ } },
    /** Un relámpago ya (para las pruebas; solo si llueve). */
    tronar() { proximo = 0; },
    /** Pone el cielo en hora. Devuelve si justo ahora tiene que sonar un trueno. */
    paso(ahora: number) {
      t = (((ahora - desde) / REAL) % DURA_CICLO + DURA_CICLO) % DURA_CICLO;
      const dt = antes < 0 ? 0 : Math.min(1.2, (ahora - antes) / 1000);
      antes = ahora;
      const i = Math.max(0, CICLO.findLastIndex((m) => m.t <= t)), p = CICLO[i], q = CICLO[Math.min(i + 1, CICLO.length - 1)], k = q.t > p.t ? suave(p.t, q.t, t) : 0;
      estado = { ...(k < 0.5 ? p : q) };
      for (const c of COLORES) estado[c] = p[c].map((x, j) => x + (q[c][j] - x) * k) as Color;
      if (pinta?.k) { const [a, m, b] = pinta.cielo; for (const [c, tono, cuanto] of [["a", a, 1], ["m", m, 1], ["b", b, 1], ["nube", b, 0.6], ["panza", m, 0.6], ["lejos", m, 0.6], ["cerca", a, 0.5]] as const) estado[c] = tenir(estado[c], tono, pinta.k * TIÑE * cuanto); }
      for (const n of NUMEROS) estado[n] = p[n] + (q[n] - p[n]) * k;
      const e = estado;
      u.cA.value.fromArray(e.a); u.cM.value.fromArray(e.m); u.cB.value.fromArray(e.b); u.cLejos.value.fromArray(e.lejos); u.cCerca.value.fromArray(e.cerca); u.cNube.value.fromArray(e.nube); u.cPanza.value.fromArray(e.panza);
      u.clima.value.set(e.cubre, e.lluvia, e.gotas, e.estrellas);
      u.luces.value = e.luces;
      // Dan la vuelta con el ciclo, de noche y sin nubes ni gotas: ahí el salto no se ve.
      u.viento.value = t * 2.4;
      // La lluvia cae a su velocidad, no a la del día; vuelve a cero cuando no hay ni una gota.
      llovido = e.lluvia > 0 || e.gotas > 0 ? llovido + dt : 0;
      u.llueve.value = llovido;
      if (caen.x >= 0) { caen.x += dt; if (!quiereFrutillas && caen.x > caen.y + CAEN) caen.x = -1; }
      if (u.ovni.value >= 0) { u.ovni.value += dt / CRUZA; if (u.ovni.value >= 1) { u.ovni.value = -1; vuelve = VUELVE; } }
      else if (propio === "ovni" && (vuelve -= dt) <= 0) u.ovni.value = 0;
      if (u.fugaz.value.z >= 0) { u.fugaz.value.z += dt / ESTELA; if (u.fugaz.value.z >= 1) { u.fugaz.value.z = -1; falta = FUGAZ[0] + Math.random() * (FUGAZ[1] - FUGAZ[0]); } }
      else if (propio === "fugaz" && (falta -= dt) <= 0) u.fugaz.value.set(400 + Math.random() * 170, 138 + Math.random() * 40, 0);
      const { luna, sol } = donde(t);
      u.luna.value.set(luna[0], luna[1], 1 - 0.72 * e.claro);
      u.sol.value.set(sol[0], sol[1], suave(425, 330, sol[1]));
      // Los dos rayos nunca se cruzan: uno se apaga del todo antes de que aparezca el otro.
      const fl = e.estrellas ** 1.5 * suave(0.2, 0, e.claro) * suave(196, 250, luna[0]), fs = suave(0.5, 1, e.claro) * suave(385, 285, sol[1]) * suave(0.85, 0.35, e.cubre);
      const [rx, ry] = rumbo(fs > fl ? sol : luna), bajo = suave(200, 330, sol[1]);
      if (fs > fl) { u.rayo.value.set(rx, ry, fs * 0.95, fs * 1.05); u.cRayo.value.set(1, 0.8 - 0.2 * bajo, 0.42 - 0.2 * bajo); } else { u.rayo.value.set(rx, ry, fl, fl); u.cRayo.value.set(0.76, 0.87, 1); }
      // Relámpagos: un destello doble y suave, lejos; el trueno llega después.
      let suena = false;
      if (e.lluvia > 0.5 && !calmo) { proximo -= dt; if (proximo < 0) { proximo = 25 + Math.random() * 30; brilla = 0; trueno = 1.1 + Math.random() * 1.6; u.relampago.value.y = 270 + Math.random() * 290; } }
      brilla += dt;
      if (trueno > 0 && (trueno -= dt) <= 0) suena = true;
      u.relampago.value.x = brilla < 1.3 ? 0.55 * suave(0, 0.08, brilla) * suave(0.32, 0.12, brilla) + suave(0.3, 0.42, brilla) * suave(1.3, 0.45, brilla) : 0;
      return suena;
    },
    /** Cuánta luz de día entra al cuarto y con qué fuerza. */
    adentro: () => ({ claro: estado.claro * LUZ_DIA, brillo: estado.brillo * 0.94 + u.relampago.value.x * 0.1 }),
  };
}
export type Cielo = ReturnType<typeof crearCielo>;

const f = (n: number) => n.toFixed(4);
/** Pinta el cielo. `X` es el lugar en una imagen de 1440 × 810; `V`, el lugar en el paisaje, de 0 a 1 desde arriba a la izquierda. Usa h() y ns() de la composición. */
export const GLSL_CIELO = `
  uniform sampler2D tCielo, tCiudad; uniform vec3 cA, cM, cB, cLejos, cCerca, cNube, cPanza, luna, sol, charco; uniform vec4 clima; uniform vec2 relampago; uniform float luces, viento, llueve, rotos[6]; uniform sampler2D tFrutilla; uniform vec3 frutillas, fugaz; uniform float ovni;
  const vec3 ESTRELLAS[${ESTRELLAS.length}] = vec3[](${ESTRELLAS.map((e) => `vec3(${e.map((x) => x.toFixed(1)).join()})`).join()});
  float nubosa(vec2 p){ return ns(p) * .52 + ns(p * 2.1 + 7.) * .28 + ns(p * 4.3 + 19.) * .14 + ns(p * 9. + 3.) * .06; }
  // Gotas en el vidrio: hacia dónde desvían lo que se ve (xy) y cuánta gota hay (z).
  vec3 gotas(vec2 X, float cuanto, float t){
    vec3 s = vec3(0.);
    for (int i = 0; i < 2; i++) { // quietas: aparecen, se secan y vuelven en otro lado
      float lado = i == 0 ? 15. : 8.; vec2 p = X / lado + float(i) * 31.7, c = floor(p); float n = h(c), vez = t * .07 + n * 9., r2 = h(c + floor(vez) * 3.1);
      vec2 d = fract(p) - .5 - (vec2(r2, fract(r2 * 57.)) - .5) * .5; d.y *= .85; float radio = (.12 + .2 * fract(r2 * 91.)) * smoothstep(0., .15, fract(vez)) * smoothstep(1., .7, fract(vez)) * step(r2, cuanto * .55);
      float k = smoothstep(radio, radio * .72, length(d)); s = mix(s, vec3(d / max(radio, .01), 1.), k);
    }
    { // las que resbalan, a los tirones, con su rastro
      vec2 g = vec2(24., 150.); float col = floor(X.x / g.x), n = h(vec2(col, 5.)), baja = t * (9. + 13. * n); baja += 16. * sin(baja * .09 + n * 40.);
      float y = X.y - baja + n * 700., fila = floor(y / g.y), m = h(vec2(col, fila)); float ly = fract(y / g.y) * g.y - 118.;
      float cx = (col + .5) * g.x + (m - .5) * 11. + 2.2 * sin(X.y * .09 + m * 30.) + 1.1 * sin(X.y * .23 + n * 9.), hay = step(m, cuanto * .62);
      vec2 d = vec2(X.x - cx, ly); d.y *= d.y < 0. ? .62 : 1.; float R = 2.5 + 1.5 * n, k = hay * smoothstep(R, R * .75, length(d)); s = mix(s, vec3(d / R, 1.), k);
      float ras = hay * step(ly, 0.) * smoothstep(-105., -10., ly) * smoothstep(1.7, .7, abs(X.x - cx)); s = mix(s, vec3((X.x - cx) * .4, 0., .4), ras * .6 * (1. - k));
    }
    return s;
  }
  // Frutillas de lejos a cerca: cada una en su casillero, que baja entero. Se ve solo si asomó por arriba mientras llovían.
  vec3 lloverFrutillas(vec3 c, vec2 X){
    for (int i = 0; i < 3; i++) {
      float z = float(i), lado = 26. + 17. * z, an = lado * 1.75, L = lado * 3.6, vel = 58. + 30. * z, col = floor(X.x / an + z * .37), n = h(vec2(col, z * 7. + 2.));
      vel *= .88 + .24 * n; float y = (X.y - 100. - frutillas.x * vel) / L + n * 13., fila = floor(y), sale = ((n * 13. - fila - 1.) * L) / vel; // cuándo asoma
      if (sale < 0. || (sale > frutillas.y && sale < frutillas.z)) continue;
      float m = h(vec2(col, fila + z * 31.)), m2 = fract(m * 57.); if (m > .7 - .06 * z) continue;
      vec2 d = vec2((fract(X.x / an + z * .37) - .5) * an, (fract(y) - .3 - .4 * m2) * L); d.x -= (fract(m * 91.) - .5) * (an - lado * 1.2);
      float g = sin(frutillas.x * (1.1 + m2) + m * 40.) * .42; d = mat2(cos(g), sin(g), -sin(g), cos(g)) * d / lado + .5;
      if (min(d.x, d.y) < 0. || max(d.x, d.y) > 1.) continue;
      vec4 f = textureLod(tFrutilla, vec2(d.x, 1. - d.y), max(0., log2(192. / (lado * esc * 1.778))));
      c = mix(c, mix(f.rgb * (.8 + .2 * clamp(cM.g * 2., 0., 1.)), cM, .3 - .15 * z), f.a);
    }
    return c;
  }
  // El plato volador, atrás de los edificios: va de lado a lado, sube y baja apenas, y sus luces giran.
  vec3 volarOvni(vec3 c, vec2 X){
    float x = mix(205., 640., ovni); vec2 d = X - vec2(x, 262. + 9. * sin(ovni * 25.) - 26. * sin(ovni * 3.1416)); if (abs(d.x) > 60. || d.y < -30. || d.y > 130.) return c;
    float an = .1 * sin(ovni * 31.); d = mat2(cos(an), sin(an), -sin(an), cos(an)) * d; vec3 verde = vec3(.72, 1., .62);
    float ancho = 9. + d.y * .24; c += (1. - c) * verde * .3 * step(3., d.y) * smoothstep(ancho, ancho * .45, abs(d.x)) * smoothstep(125., 10., d.y) * (.85 + .15 * ns(X * .2)); // la luz que tira
    c += (1. - c) * verde * .2 * exp(-dot(d * vec2(.6, 1.2), d * vec2(.6, 1.2)) / 260.);
    float cu = length((d - vec2(0., -4.)) / vec2(12., 11.)), pl = length(d / vec2(31., 7.5));
    if (cu < 1.) { c = mix(c, mix(vec3(.55, .78, .66), vec3(.9, 1., .86), smoothstep(.5, -.6, d.x / 12. + d.y / 11.)), smoothstep(1., .9, cu)); c = mix(c, vec3(.1, .16, .1), smoothstep(1., .8, length((d - vec2(0., -6.)) / vec2(3.6, 5.)))); }
    if (pl < 1.12) { vec3 m = mix(vec3(.62, .64, .55), vec3(.24, .27, .26), smoothstep(-5., 5., d.y)); m = mix(m, vec3(.12, .1, .08), smoothstep(.9, 1.02, pl)); c = mix(c, m, smoothstep(1.12, 1.04, pl));
      for (int i = 0; i < 5; i++) { float a = fract(float(i) / 5. + hora * .11) * 2. - 1., r = length(d - vec2(a * 26., 2.2 * (1. - a * a) + .6)); c = mix(c, mix(vec3(1., .78, .3), vec3(1., .36, .24), step(.5, fract(float(i) * .5))), smoothstep(2.1, 1.3, r) * (1. - a * a * .6)); } }
    return c;
  }
  vec3 pintarCielo(vec2 X, vec2 V, float roto){
    float cubre = clima.x, lluvia = clima.y; vec3 g = clima.z > .01 && roto < .5 ? gotas(X, clima.z, llueve) : vec3(0.);
    vec2 corre = -g.xy * g.z * 20.; X += corre; V += corre / vec2(362., 392.);
    vec3 c = mix(mix(cA, cM, smoothstep(0., .42, V.y)), cB, smoothstep(.3, .66, V.y));
    // Estrellas: las chiquitas de fondo, y las que titilan y destellan.
    if (clima.w > .01) {
      vec2 ce = floor(X / 17.), d = fract(X / 17.) - .15 - .7 * vec2(h(ce), h(ce + 9.)); float hay = step(h(ce + 3.), .3) * smoothstep(.55, .3, V.y);
      vec3 e = vec3(.95, .86, .64) * hay * (.12 + .35 * h(ce + 5.)) * smoothstep(.058, .025, length(d));
      for (int i = 0; i < ${ESTRELLAS.length}; i++) {
        vec3 s = ESTRELLAS[i]; vec2 a = X - s.xy; if (dot(a, a) > 90.) continue; float n = float(i);
        float lat = .68 + .32 * sin(hora * (2.1 + .23 * mod(n * 7., 11.)) + n * 2.4) * cos(hora * 1.27 + n * 5.1), r = s.z * .23 * (.75 + .35 * lat);
        e = max(e, vec3(1., .965, .863) * lat * smoothstep(r + .45, r - .25, length(a)));
        float vez = fract(hora / (5. + .7 * mod(n * 5., 9.)) + n * .371), k = smoothstep(.8, .87, vez) * smoothstep(1., .93, vez), an = .35 * k; if (k < .01) continue;
        a = abs(mat2(cos(an), sin(an), -sin(an), cos(an)) * a); float L = s.z * 1.15 * k;
        e = max(e, vec3(1., .984, .918) * k * smoothstep(.35, -.2, min(a.x, a.y) - s.z * .13 * (1. - max(a.x, a.y) / L)) * step(max(a.x, a.y), L));
      }
      c += (1. - c) * e * clima.w;
    }
    { // La luna, con sus dos puntas y el resplandor
      vec2 a = X - luna.xy; float d = length(a), luz = 1. + .1 * sin(hora * .9), m = smoothstep(25.7, 24.9, d) * smoothstep(21.7, 22.5, length(a + vec2(12.1, 6.1)));
      float di = length(a + vec2(12.1, 6.1)), lado = smoothstep(-24., 6., dot(a, vec2(.895, .446)));
      float cerquita = .42 * (di < 22.1 ? exp(-(22.1 - di) * .2) * lado : exp(-max(d - 25., 0.) * .15) * mix(lado, 1., .12 * smoothstep(25., 40., d)));
      vec3 halo = vec3(.8, .89, 1.) * (.17 * exp(-d * d / 1500.) + .17 * exp(-d * d / 6000.)) * luz; c = 1. - (1. - c) * (1. - (halo + vec3(.8, .89, 1.) * cerquita) * luna.z * luna.z);
      c = mix(c, vec3(.984, .992, 1.), m * luna.z);
    }
    if (sol.z > 0.) { // El sol: más naranja cuanto más bajo
      float d = length(X - sol.xy), bajo = smoothstep(180., 340., sol.y), ve = 1. - .92 * smoothstep(.45, 1., cubre); vec3 tono = mix(vec3(1., .93, .7), vec3(1., .62, .26), bajo);
      c = mix(c, tono, (.5 * exp(-d * d / 2600.) + .34 * exp(-d / 95.)) * ve); c = mix(c, mix(vec3(1., .985, .9), vec3(1., .82, .5), bajo), smoothstep(24.6, 23.4, d + 1.1 * ns(X * .2)) * ve);
    }
    if (cubre > .01) { // Nubes pintadas en tres tonos
      vec2 p = (X + vec2(-viento, 0.)) * vec2(.0105, .021); float n = nubosa(p), corte = mix(.74, .12, cubre), k = smoothstep(corte, corte + mix(.07, .24, cubre), n) * smoothstep(.0, .2, cubre);
      vec2 al = normalize(sol.xy - X + .01) * vec2(1., 1.6); float luz = clamp(.5 + (n - nubosa(p + al * .16)) * 3.4, 0., 1.); luz = mix(luz, (floor(luz * 3. + ns(X * .11) * .7) + .2) / 3.4, .6);
      vec3 nb = mix(cPanza, cNube, clamp(luz, 0., 1.)); float d = length(X - sol.xy); nb += (1. - nb) * vec3(1., .8, .5) * exp(-d / 60.) * .5 * sol.z * (1. - smoothstep(.6, 1., cubre));
      float asoma = sol.z * (1. - smoothstep(.45, .9, cubre)); k *= 1. - asoma * (.72 * smoothstep(27., 21., d) + .3 * exp(-d / 40.)); // el sol se adivina atrás
      c = mix(c, nb, k * mix(.88, 1., cubre) * mix(1., .55, smoothstep(.45, .7, V.y) * (1. - cubre)));
    }
    c += (1. - c) * vec3(.86, .9, 1.) * relampago.x * (.18 + .55 * exp(-pow((X.x - relampago.y) / 85., 2.) - pow((X.y - 250.) / 120., 2.)) * (.5 + ns(X * .03)));
    if (fugaz.z >= 0.) { // Una estrella fugaz
      const vec2 va = vec2(-.925, .38); vec2 d = X - fugaz.xy - va * 235. * (1. - pow(1. - fugaz.z, 1.6)); float l = -dot(d, va), a = abs(dot(d, vec2(va.y, -va.x))), largo = 120. * sin(fugaz.z * 3.1416) + 6.;
      float cola = step(0., l) * max(0., 1. - l / largo); c += (1. - c) * vec3(1., .97, .88) * min(1., (cola * cola * smoothstep(1.9 * cola + .5, .2, a) + exp(-dot(d, d) / 9.) + .3 * exp(-dot(d, d) / 90.))) * smoothstep(1., .8, fugaz.z);
    }
    if (ovni >= 0.) c = volarOvni(c, X);
    // La ciudad. Con lluvia, los edificios de atrás se pierden.
    vec3 q = texture2D(tCiudad, V).rgb; float fila = q.r * 3.;
    if (fila > .4) {
      q.gb = texelFetch(tCiudad, ivec2(clamp(V, 0., .9999) * vec2(textureSize(tCiudad, 0))), 0).gb; // sin mezclar: son datos de cada ventana
      float k = clamp(fila - 1., 0., 2.) * .5; vec3 e = mix(cLejos, cCerca, pow(k, .8)); e = mix(e, cB, (.12 + .4 * lluvia) * (1. - k) * smoothstep(1., .5, V.y)); e *= .96 + .08 * ns(X * .16);
      if (q.g > .2) { float on = smoothstep(q.b - .04, q.b + .04, luces * 1.09 - .045); vec3 l = q.g > .84 ? vec3(.9, .83, .55) : q.g > .53 ? vec3(.87, .72, .33) : vec3(.83, .55, .21); e = mix(e * .82 + cA * .08, l, on); }
      c = mix(c, e, smoothstep(.4, .8, fila)); c += c * relampago.x * .35;
    }
    if (lluvia > .01) for (int i = 0; i < 3; i++) { // Lluvia: tres cortinas, de lejos a cerca
      float z = float(i), an = 3.2 + z * 2.2; vec2 p = vec2(X.x + X.y * .13, X.y); float col = floor(p.x / an), n = h(vec2(col, z * 7.)), L = 70. + 50. * z, y = p.y / L - llueve * (3.6 + z * .8 + n) + n * 13.;
      float hay = step(h(vec2(col, floor(y) + z * 31.)), .34 * lluvia), hilo = smoothstep(.5, .1, abs(fract(p.x / an) - .5) * an * .75) * smoothstep(.0, .5, fract(y)) * smoothstep(.75, .5, fract(y));
      c += (vec3(.88, .93, .94) - c) * hay * hilo * (.14 + .07 * z);
    }
    if (frutillas.x >= 0.) c = lloverFrutillas(c, X);
    // Cada gota: borde oscuro abajo, brillito arriba.
    c = mix(c, c * (1.04 - .3 * smoothstep(.3, 1., length(g.xy))) + .3 * smoothstep(.42, .1, length(g.xy - vec2(-.3, -.42))), step(.9, g.z)); c += .05 * g.z * step(g.z, .9);
    return c;
  }
  /** Qué vidrio es: 0 a 2 abajo, 3 a 5 arriba. */
  float vidrioRoto(vec3 p){ int i = int(clamp(floor((p.x - ${f(VENTANA.x - VIDRIOS.ancho / 2)}) / ${f(VIDRIOS.ancho / 3)}), 0., 2.)) + (p.y > ${f(VIDRIOS.medio)} ? 3 : 0); return rotos[i]; }`;

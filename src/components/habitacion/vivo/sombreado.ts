import * as THREE from "three";
import { GLSL_CIELO, type Cielo } from "./cielo";
import { REVELADO } from "./color.js";
import { CAM, DETALLE, LUZ, PROF, QUEMA, VENTANA, VIDRIOS } from "./medidas.js";

/** Lee una imagen sin que el navegador le toque los números: son datos, no colores. */
async function datos(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`No se pudo cargar ${url}`);
  return createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}

/** Cuando la imagen ya está en la placa, se suelta la copia que queda en la memoria: en el teléfono son decenas de MB. Si la placa se pierde, el cuarto se arma de nuevo entero. */
export function soltarCopia<T extends THREE.Texture>(t: T) {
  t.onUpdate = () => { const i = t.image as ImageBitmap | HTMLCanvasElement | HTMLImageElement; t.onUpdate = null; if ("close" in i) i.close(); else if (i instanceof HTMLImageElement) i.removeAttribute("src"); else i.width = i.height = 0; };
  return t;
}

/** Un punto de cada dos, sin mezclarlos: son datos. En un teléfono la imagen sigue teniendo tantos puntos como la pantalla, y ocupa la cuarta parte. */
export function aLaMitad(img: ImageBitmap | HTMLImageElement) {
  const c = document.createElement("canvas"), g = c.getContext("2d", { alpha: false })!;
  c.width = img.width >> 1; c.height = img.height >> 1;
  g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0, c.width, c.height);
  if ("close" in img) img.close();
  return c;
}

async function profundidad(url: string, mitad = false) {
  const img = await datos(url), t = soltarCopia(new THREE.Texture<ImageBitmap | HTMLCanvasElement>(mitad ? aLaMitad(img) : img));
  Object.assign(t, { format: THREE.RGFormat, flipY: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, needsUpdate: true });
  return t;
}

async function luz(url: string) {
  const img = await datos(url), [nx, ny, nz] = LUZ.n;
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  img.close();
  const o = g.getImageData(0, 0, c.width, c.height).data, d = new Uint8Array(nx * ny * nz * 6 * 4);
  for (let f = 0; f < 6; f++)
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++) {
        const desde = ((f * ny + j) * c.width + k * nx) * 4;
        d.set(o.subarray(desde, desde + nx * 4), nx * (j + ny * (k + nz * f)) * 4);
      }
  const t = new THREE.Data3DTexture(d, nx, ny, nz * 6);
  Object.assign(t, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
  c.width = c.height = 0;
  return t;
}

export async function crearUniformes(chico = false) {
  const base = "/habitacion/";
  const [dia, noche, claro, prof, profDet] = await Promise.all([luz(base + "luz-dia.webp"), luz(base + "luz-noche.webp"), luz(base + "luz-claro.webp"), profundidad(base + "prof.webp"), profundidad(base + "detalle-prof.webp", chico)]);
  return {
    tDia: { value: dia },
    tNoche: { value: noche },
    tClaro: { value: claro },
    noche: { value: 0 },
    /** Cuánta luz de día entra por la ventana, y con qué fuerza. */
    claro: { value: 0 },
    brillo: { value: 1 },
    tapada: { value: 0 },
    tProf: { value: prof },
    tProfDet: { value: profDet },
    vista: { value: new THREE.Vector4(0, 0, 1, 1) },
    res: { value: new THREE.Vector2(1, 1) },
    tSombra: { value: null as THREE.Texture | null },
    mSombra: { value: new THREE.Matrix4() },
    /** Lo quemado del cuarto (ver fuego.ts): r carbón, g brasa, b tizne. */
    tQuema: { value: null as THREE.Data3DTexture | null },
    /** Centro de las llamas y cuánto alumbran. */
    fogata: { value: new THREE.Vector4(0, 0.4, 1, 0) },
    /** La lámpara cuando anda por ahí, prendida: dónde está y cuánto alumbra. */
    farol: { value: new THREE.Vector4(0, 1, 0, 0) },
    /** Cuánto dejan pasar las cortinas, desde el medio de la ventana hacia cada lado. */
    abertura: { value: new THREE.Vector2(0.8, 0.8) },
    bruma: { value: 0 },
    /** El reflejo que cruza lo que se señala: por dónde va, en metros. */
    reflejo: { value: -9 },
    hora: { value: 0 },
    /** La luz de la canción que suena (ver ambientes.ts): lo que pinta y lo que queda en el aire. */
    tono: { value: new THREE.Vector3(1, 1, 1) },
    aire: { value: new THREE.Vector3() },
    /** La sombra de quien baila atrás de la cortina: dónde, desde qué altura, cuánto mide y cuánto se ve. */
    baila: { value: new THREE.Vector4(VENTANA.x + 1.02, 0.92, 1.28, 0) },
  };
}
export type Uniformes = Awaited<ReturnType<typeof crearUniformes>>;

const f = (n: number) => n.toFixed(5);
const v3 = (a: number[]) => `vec3(${a.map(f).join(",")})`;
export const COMUN = `
  precision highp float; precision highp sampler3D;
  uniform sampler3D tDia, tNoche, tClaro; uniform sampler2D tProf, tProfDet, tSombra; uniform mat4 mSombra;
  uniform vec4 vista; uniform vec2 res; uniform float noche, tapada, claro, brillo;
  #define penumbra (noche * (1. - .8 * claro))
  float profundidad(vec2 q){
    vec2 d = (q - vec2(${f(DETALLE[0])}, ${f(DETALLE[1])})) / vec2(${f(DETALLE[2])}, ${f(DETALLE[3])});
    vec2 t = (all(greaterThan(d, vec2(0.))) && all(lessThan(d, vec2(1.)))) ? texture2D(tProfDet, d).rg : texture2D(tProf, q).rg;
    return 1. / (${f(PROF.min)} + ${f(PROF.max - PROF.min)} * (floor(t.r * 255. + .5) * 32. + floor(t.g * 255. + .5) / 8.) / 8191.);
  }
  // Lugar del píxel en la imagen entera, de 0 a 1, con y hacia abajo.
  vec2 lugar(){ vec2 s = gl_FragCoord.xy / res; return vista.xy + vec2(s.x, 1. - s.y) * vista.zw; }
  float libre(vec3 p, float radio){
    vec3 s = (mSombra * vec4(p, 1.)).xyz * .5 + .5; if (any(lessThan(s, vec3(0.))) || any(greaterThan(s, vec3(1.)))) return 1.;
    float giro = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283, k = 0.;
    for (int i = 0; i < 12; i++) { float a = float(i) * 2.4 + giro; k += step(s.z - .0016, texture2D(tSombra, s.xy + vec2(cos(a), sin(a)) * sqrt((float(i) + .5) / 12.) * radio).r); }
    return k / 12.;
  }`;

const VERT = `
  attribute float tipo; attribute vec3 tinte; varying vec3 vW, vN, vL, vC; varying vec2 vUv; varying float vZ, vT;
  void main(){ vL = position; vC = tinte; 
    #ifdef USE_INSTANCING
      mat4 mm = modelMatrix * instanceMatrix; vC *= .75 + .5 * fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5);
    #else
      mat4 mm = modelMatrix;
    #endif
    vec4 w = mm * vec4(position, 1.); vec4 m = viewMatrix * w; vW = w.xyz; vN = mat3(mm) * normal; vUv = uv; vZ = -m.z; vT = tipo; gl_Position = projectionMatrix * m; }`;

/** Cuánto se quemó este punto de un objeto: en las cortinas sale de su mapa; en lo demás avanza a manchones. */
const QUEMADO = `
      uniform sampler2D tela; uniform float conTela, carbon, ascua; varying vec3 vW, vN, vL; varying vec2 vUv; varying float vZ, vT;
      float rq0(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float rq(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(rq0(i), rq0(i + vec3(1,0,0)), f.x), mix(rq0(i + vec3(0,1,0)), rq0(i + vec3(1,1,0)), f.x), f.y), mix(mix(rq0(i + vec3(0,0,1)), rq0(i + vec3(1,0,1)), f.x), mix(rq0(i + vec3(0,1,1)), rq0(i + vec3(1,1,1)), f.x), f.y), f.z); }
      vec2 quemado(){
        if (conTela > .5) { vec2 q = texture2D(tela, vUv).rg; q.x += (rq(vec3(vUv * vec2(26., 60.), 1.)) - .5) * .4 * step(.04, q.x); if (q.x > .93) discard; return q; }
        if (carbon < .004) return vec2(0.);
        return vec2(carbon * 1.5 - rq(vL * 34.) * .55, ascua);
      }`;

export interface Aspecto {
  color?: string;
  mapa?: THREE.Texture | null;
  lomos?: THREE.Texture | null;
  /** Tela con pliegues: la luz de costado se nota menos. */
  pliegues?: boolean;
  /** Mapa de lo quemado sobre la tela (r carbón, g brasa). Donde se quemó del todo queda agujero. */
  quema?: THREE.Texture | null;
}

/** La silueta de quien baila, de pie en el origen y de alto 1: a qué distancia del borde cae un punto. Se hamaca, gira la cadera y mueve los brazos, despacio. */
const SOMBRA_QUE_BAILA = `
      uniform vec4 baila;
      float palo(vec2 p, vec2 a, vec2 b, float ra, float rb){ vec2 q = p - a, d = b - a; float k = clamp(dot(q, d) / dot(d, d), 0., 1.); return length(q - d * k) - mix(ra, rb, k); }
      float junta(float a, float b, float k){ float x = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, x) - k * x * (1. - x); }
      float quienBaila(vec2 p){
        float t = hora * 2.2, s = sin(t), c = cos(t), lento = sin(t * .25);
        vec2 cadera = vec2(.035 * s, .5 + .012 * abs(c)), pecho = vec2(-.014 * s, .74), cabeza = pecho + vec2(.022 * s, .17);
        float d = junta(palo(p, cadera, pecho, .046, .054), palo(p, pecho, cabeza, .022, .02), .025);
        d = junta(d, length((p - cabeza) * vec2(1.2, 1.)) - .05, .008);
        d = min(d, palo(p, cabeza + vec2(-.01, .03), cabeza + vec2(-.06 * s - .05 * c, -.15), .042, .012)); // el pelo, que va atrás
        vec2 v = p - cadera; float vuelo = .05 + .36 * clamp(-v.y, 0., .3) + .02 * sin(v.x * 40. + t * 2.) * clamp(-v.y * 4., 0., 1.); // la pollera
        d = junta(d, max(abs(v.x + .18 * s * clamp(-v.y, 0., .3)) - vuelo, max(v.y - .03, -v.y - .27)), .03);
        for (int i = 0; i < 2; i++) { float l = i == 0 ? -1. : 1.;
          vec2 h = pecho + vec2(l * .05, .035), a = h + vec2(l * (.07 + .02 * c), .06 + .07 * lento * l + .05 * s * l), m = a + vec2(l * (-.02 + .06 * c), .13 + .03 * s);
          d = junta(d, min(palo(p, h, a, .018, .015), palo(p, a, m, .015, .01)), .012);
          d = min(d, palo(p, cadera + vec2(l * .04, -.2), vec2(l * .06 + .02 * s, 0.), .026, .013)); }
        return d;
      }`;

/** `solido` pinta; `trazos` guarda qué objeto es cada píxel, para dibujarle el contorno. */
export function crearMaterial(u: Uniformes, id: number, { color = "#ffffff", mapa = null, lomos = null, pliegues = false, quema = null }: Aspecto) {
  const propios = { color: { value: new THREE.Color(color) }, mapa: { value: mapa }, conMapa: { value: mapa ? 1 : 0 }, lomos: { value: lomos }, cerca: { value: 0 }, resalta: { value: 0 }, refleja: { value: 0 }, plancha: { value: pliegues ? 0.85 : 1 }, tela: { value: quema }, conTela: { value: quema ? 1 : 0 }, carbon: { value: 0 }, ascua: { value: 0 } };
  const solido = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...u, ...propios },
    vertexShader: VERT,
    fragmentShader: `${COMUN}
      uniform vec3 color; uniform sampler2D mapa, lomos; uniform float conMapa, cerca, resalta, refleja, reflejo, plancha, hora; uniform vec4 fogata, farol; ${QUEMADO}
      varying vec3 vC;${pliegues ? SOMBRA_QUE_BAILA : ""}
      vec3 llega(sampler3D t, vec3 p, vec3 n){
        vec3 k = clamp((p - ${v3(LUZ.min)}) / ${v3(LUZ.max.map((m, i) => m - LUZ.min[i]))}, 0., 1.) * ${v3(LUZ.n.map((x) => x - 1))}, s = vec3(0.);
        for (int i = 0; i < 3; i++) { float cara = float(i * 2) + (n[i] < 0. ? 1. : 0.); s += n[i] * n[i] * texture(t, vec3((k.xy + .5) / ${`vec2(${f(LUZ.n[0])}, ${f(LUZ.n[1])})`}, (k.z + .5 + cara * ${f(LUZ.n[2])}) / ${f(LUZ.n[2] * 6)})).rgb; }
        return pow(s, vec3(2.2)) * ${f(LUZ.tope)};
      }
      void main(){
        if (cerca < .5 && vZ > profundidad(lugar()) + .008) discard;
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
        n = normalize(n * vec3(plancha, 1., 1.));
        vec3 c = color;
        if (vT < .5) { if (conMapa > .5) c = texture2D(mapa, vUv).rgb; }
        else if (vT < 1.5) c = texture2D(lomos, vUv).rgb;
        else if (vT > 2.5 && vT < 3.5) c = vec3(.72, .57, .34) * (.82 + .18 * step(.5, fract(vUv.x * 14.)));
        else if (vT > 6.5) c = texture2D(mapa, vUv).rgb;
        else if (vT > 4.5) c = vC;
        vec2 qm = quemado();
        float negro = smoothstep(.3, .75, qm.x);
        c = mix(c, vec3(.018, .013, .01) + .05 * step(.8, rq(vL * 160.)), negro);
        vec3 p = vW + n * .05;
        vec3 e = mix(llega(tDia, p, n), mix(llega(tNoche, p, n) * (1. - .45 * tapada), llega(tClaro, p, n) * (1. - .6 * tapada) * brillo * brillo, claro), noche);
        e *= mix(.62, 1., libre(vW + n * .012, .0025));
        vec3 haciaFuego = fogata.xyz - vW; float df = length(haciaFuego);
        e += vec3(1., .42, .12) * fogata.w * .45 / (.35 + df * df) * (.35 + .65 * max(dot(n, haciaFuego / max(df, .001)), 0.));
        vec3 haciaFarol = farol.xyz - vW; float dl = length(haciaFarol);
        e += vec3(1., .72, .36) * farol.w * .8 / (.18 + dl * dl) * (.3 + .7 * max(dot(n, haciaFarol / max(dl, .001)), 0.));
        e = mix(e, max(e, vec3(.95, .82, .62) * (.55 + .45 * max(n.z, 0.))), cerca);
        ${pliegues ? `if (baila.w > 0.) { vec2 b = (vW.xy - baila.xy) / baila.z; if (abs(b.x) < .5 && b.y < 1.2) { float d = quienBaila(b); e *= 1. + baila.w * (.5 * exp(-max(d, 0.) * 7.) * smoothstep(.0, .03, d) - .66 * smoothstep(.014, -.008, d)); } }` : ""}
        vec3 luzPropia = vec3(3.2, .75, .12) * qm.y * smoothstep(.15, .5, qm.x) * (1. - smoothstep(.75, 1., qm.x) * .7) * (.7 + .3 * sin(hora * 9. + vL.x * 60. + vL.y * 40.));
        if (vT > 3.5 && vT < 4.5) luzPropia += vec3(3.6, .8, .12) * ascua;
        if (vT > 6.5) luzPropia += c * .1;
        else if (vT > 5.5) luzPropia += vec3(7., 4.6, 1.9) * ascua;
        // Una franja ancha y una finita al lado, como en la puertita de la landing.
        float dr = vW.x + vW.y * .6 - reflejo, franja = refleja * (smoothstep(.034, .012, abs(dr)) * .7 + smoothstep(.012, .005, abs(dr - .052)) * .6);
        gl_FragColor = vec4(c * e * (1. + resalta * .55) + luzPropia + vec3(1., .74, .34) * franja, 1.);
      }`,
  });
  const trazos = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...u, cerca: propios.cerca, tela: propios.tela, conTela: propios.conTela, carbon: propios.carbon, ascua: propios.ascua, id: { value: new THREE.Vector2(((id * 97) % 255 + 1) / 255, ((id * 31) % 199 + 1) / 255) } },
    vertexShader: VERT,
    fragmentShader: `${COMUN} uniform vec2 id; uniform float cerca; ${QUEMADO}
      void main(){ if (cerca < .5 && vZ > profundidad(lugar()) + .008) discard; quemado(); vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.); gl_FragColor = vec4(id, n.x * .5 + .5, n.y * .5 + .5); }`,
    blending: THREE.NoBlending,
  });
  return { solido, trazos, propios };
}

/** Junta todo: pinta los objetos, les pone la tinta y oscurece el fondo donde cae su sombra. Sale transparente donde no hay nada. */
export function crearComposicion(u: Uniformes, tColor: THREE.Texture, tTrazos: THREE.Texture, tHondo: THREE.Texture, cielo: Cielo["u"], cam: THREE.PerspectiveCamera) {
  const th = Math.tan((CAM.fov * Math.PI) / 360);
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.NoBlending,
    uniforms: { ...u, ...cielo, tColor: { value: tColor }, tTrazos: { value: tTrazos }, tHondo: { value: tHondo }, ojo: { value: cam.position }, giro: { value: new THREE.Matrix3().setFromMatrix4(cam.matrixWorld) }, esc: { value: 1 } },
    vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `${COMUN} ${REVELADO}
      uniform sampler3D tQuema; uniform vec4 fogata, farol; uniform float bruma, hora;
      uniform sampler2D tColor, tTrazos, tHondo; uniform vec3 ojo; uniform mat3 giro; uniform float esc;
      uniform vec2 abertura; uniform vec4 rayo; uniform vec3 cRayo, tono, aire;
      // La luna (o el sol) entra por los vidrios: desde cada punto se va para atrás hasta la ventana y se mira si ahí hay vidrio, marco o cortina.
      float rayoEn(vec3 p, float b){
        float l = p.z - .2; if (l < 0.) return 0.;
        float x = p.x - rayo.x * l - ${f(VENTANA.x)}, y = p.y + rayo.y * l; b += .012 * l;
        float ancho = ${f(VIDRIOS.ancho / 3)}, u = abs(fract(x / ancho + .5) - .5) * ancho;
        return smoothstep(-abertura.x - b, -abertura.x + b, x) * (1. - smoothstep(abertura.y - b, abertura.y + b, x)) * (1. - smoothstep(ancho * .5 - .03 - b, ancho * .5 - .03 + b, u))
          * smoothstep(.02 - b, .02 + b, abs(y - ${f(VIDRIOS.medio)})) * smoothstep(.92 - b, .92 + b, y) * (1. - smoothstep(${f(VIDRIOS.arriba)} - b, ${f(VIDRIOS.arriba)} + b, y)) * (1. - smoothstep(2.2, 3.1, l));
      }
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      ${GLSL_CIELO}
      void main(){
        vec2 s = gl_FragCoord.xy / res, q = lugar(), g = vec2(q.x, 1. - q.y), px = 1. / res;
        vec4 c = texture2D(tColor, s);
        vec3 pintura = c.a > .001 ? revelado(c.rgb / c.a, g) : vec3(0.);
        pintura = pintura * tono + aire; // la misma cuenta que hace el fondo
        vec2 w = s + (vec2(ns(g * 230.), ns(g * 230. + 40.)) - .5) * px * 1.7 * esc, o = px * esc * (1.1 + .5 * ns(g * 60.));
        vec4 a = texture2D(tTrazos, w); float li = 0., ln = 0.;
        for (int k = 0; k < 4; k++) {
          vec2 d = k == 0 ? vec2(o.x,0) : k == 1 ? vec2(-o.x,0) : k == 2 ? vec2(0,o.y) : vec2(0,-o.y); vec4 b = texture2D(tTrazos, w + d);
          li = max(li, step(.003, distance(a.rg, b.rg))); ln = max(ln, distance(a.ba, b.ba) * step(.001, a.r) * step(.001, b.r));
        }
        float tinta = clamp(max(li * .62, smoothstep(.3, .8, ln) * .45) * (.65 + .5 * ns(g * 90.)), 0., 1.);
        float sombra = 0., negro = 0., mojado = 0.; vec3 fuego = vec3(0.), ceniza = vec3(0.);
        if (c.a < .999 || fogata.w > 0. || farol.w > 0. || charco.z > 0.) {
          vec3 dir = giro * vec3((q.x * 2. - 1.) * ${f((th * 16) / 9)}, (1. - q.y * 2.) * ${f(th)}, -1.);
          vec3 p = ojo + dir * profundidad(q);
          sombra = (1. - libre(p, .0045)) * mix(.5, .3, noche);
          if (charco.z > 0.) { float cae = (1. - smoothstep(.3, 1., abs(p.x - charco.x) / charco.y)) * step(.02, p.z) * (1. - smoothstep(.7, 1.9, p.z)) * (1. - smoothstep(.9, 1.3, p.y)); mojado = smoothstep(.62, .45, ns(p.xz * 26. + p.y * 19.) * .7 + ns(p.xz * 9. + p.y * 5.) * .5 + .45 - charco.z * cae * .75) * cae * .42; }
          vec3 k = (p - ${v3(QUEMA.min)}) / ${v3(QUEMA.n.map((n) => n * QUEMA.celda))};
          k.y = max(k.y, .002); if (k.z > -.012) k.z = max(k.z, .008); if (k.x < 1.012) k.x = min(k.x, .992); // el piso y las paredes caen justo en el borde de la grilla
          if (all(greaterThan(k, vec3(0.))) && all(lessThan(k, vec3(1.)))) {
            float r1 = ns(g * vec2(110., 62.)) * .65 + ns(g * vec2(300., 169.)) * .35, r2 = ns(g * vec2(520., 293.));
            vec3 m = texture(tQuema, k + (r1 - .5) * .035 / ${v3(QUEMA.n.map((n) => n * QUEMA.celda))}).rgb;
            float ch = m.r + (r1 * .6 + r2 * .4 - .5) * .45 * step(.02, m.r);
            negro = max(smoothstep(.22, .72, ch) * .95, m.b * (.55 + .3 * r1));
            ceniza = vec3(.2, .17, .14) * smoothstep(.45, .95, r1 * .5 + r2 * .5) * .55 * smoothstep(.75, 1., ch) * mix(1., .4, noche);
            float filo = smoothstep(.18, .45, ch) * (1. - smoothstep(.5, .85, ch) * .9);
            fuego = vec3(1., .33, .05) * m.g * filo * (.65 + .35 * sin(hora * 7. + r1 * 30.)) * 1.1;
          }
          float df = distance(p, fogata.xyz);
          // El resplandor va después del revelado, igual sobre el fondo que sobre los objetos: así no les cambia el tono.
          vec3 luz = vec3(.5, .2, .045) * fogata.w / (.8 + df * df * 1.6);
          float dl = distance(p, farol.xyz); luz += vec3(.36, .25, .1) * farol.w / (.5 + dl * dl * 1.5);
          fuego += luz * (1. - negro * .6); pintura += luz * (.25 + pintura) * .9;
        }
        vec3 dirL = giro * vec3((q.x * 2. - 1.) * ${f((th * 16) / 9)}, (1. - q.y * 2.) * ${f(th)}, -1.), pL;
        // Sobre lo que se mueve, la luna pega a su profundidad y no a la del fondo.
        float lejos = profundidad(q); if (c.a > .5) lejos = min(lejos, ${f(CAM.cerca * CAM.lejos)} / (${f(CAM.lejos)} - texture2D(tHondo, gl_FragCoord.xy / res).r * ${f(CAM.lejos - CAM.cerca)})); pL = ojo + dirL * lejos;
        // Lo que ilumina, y el rayo mismo en el aire. Con la lámpara prendida, acá o en la mano, no se ve.
        float hayLuna = noche * (1. - farol.w) * (1. - bruma * .8) * step(.001, rayo.z);
        float t0 = (3.1 - ojo.z) / dirL.z, t1 = lejos, polvo = 0.;
        if (t1 > t0 && hayLuna > 0.) { for (int k = 0; k < 16; k++) polvo += rayoEn(ojo + dirL * mix(t0, t1, (float(k) + .2 + .6 * h(gl_FragCoord.xy)) / 16.), .03); polvo *= (t1 - t0) / 16.; }
        float pega = rayoEn(pL, .012) * (.85 + .15 * ns(g * 70.)) * hayLuna, velo = pega * .15 * rayo.w;
        vec3 entra = cRayo * rayo.z * (pega * .22 * mix(1., .25 + dot(pintura, vec3(.45)), c.a) + polvo * .12 * hayLuna);
        pintura = mix(pintura, pintura * vec3(.3, .2, .14), tinta) + (h(g * vec2(1920., 1080.)) - .5) * .022;
        float oscuro = 1. - (1. - sombra) * (1. - tinta * .75) * (1. - negro) * (1. - mojado * (1. - c.a)); pintura *= 1. - mojado * .6 * c.a;
        float alfa = c.a + (1. - c.a) * oscuro;
        vec3 sale = pintura * c.a + (vec3(.07, .035, .015) * oscuro + ceniza + fuego) * (1. - c.a) + entra * (1. - tinta * .6);
        float humo = bruma * smoothstep(-.15, .75, g.y + .12 * ns(g * 5. + vec2(hora * .06, 0.))) * .62;
        // Además de aclarar, tiñe: así se ve blanca y azulada.
        sale = mix(sale, cRayo * (c.a > .5 ? .35 + dot(pintura, vec3(.3)) : .9), velo); alfa += (1. - alfa) * velo;
        // El cielo, detrás de todo: solo donde hay vidrio y nada adelante.
        float hueco = texture2D(tCielo, g).r * (1. - c.a) * (1. - negro);
        if (hueco > .003) {
          vec3 pv = ojo + dirL * ((.004 - ojo.z) / dirL.z); vec2 V = vec2((pv.x - ${f(VENTANA.x)}) / ${f(VIDRIOS.ancho)} + .5, (${f(VIDRIOS.arriba)} - pv.y) / ${f(VIDRIOS.arriba - VIDRIOS.abajo)});
          vec3 cie = pintarCielo(q * vec2(1440., 810.), V, vidrioRoto(pv)) + (h(floor(g * vec2(1920., 1080.))) - .5) * .018;
          sale = mix(sale, cie + fuego * .5, hueco); alfa = mix(alfa, 1., hueco);
        }
        gl_FragColor = vec4(mix(sale, vec3(.2, .15, .11) * mix(1., .55, noche), humo), alfa + (1. - alfa) * humo);
      }`,
  });
}

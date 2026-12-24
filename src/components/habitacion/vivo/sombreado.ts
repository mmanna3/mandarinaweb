import * as THREE from "three";
import { REVELADO } from "./color.js";
import { CAM, DETALLE, LUZ, PROF } from "./medidas.js";

/** Lee una imagen sin que el navegador le toque los números: son datos, no colores. */
async function datos(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`No se pudo cargar ${url}`);
  return createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}

async function profundidad(url: string) {
  const t = new THREE.Texture(await datos(url));
  Object.assign(t, { flipY: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, needsUpdate: true });
  return t;
}

async function luz(url: string) {
  const img = await datos(url), [nx, ny, nz] = LUZ.n;
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  const o = g.getImageData(0, 0, img.width, img.height).data, d = new Uint8Array(nx * ny * nz * 6 * 4);
  for (let f = 0; f < 6; f++)
    for (let k = 0; k < nz; k++)
      for (let j = 0; j < ny; j++) {
        const desde = ((f * ny + j) * img.width + k * nx) * 4;
        d.set(o.subarray(desde, desde + nx * 4), nx * (j + ny * (k + nz * f)) * 4);
      }
  const t = new THREE.Data3DTexture(d, nx, ny, nz * 6);
  Object.assign(t, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
  return t;
}

export async function crearUniformes() {
  const base = "/habitacion/";
  const [dia, noche, prof, profDet] = await Promise.all([luz(base + "luz-dia.webp"), luz(base + "luz-noche.webp"), profundidad(base + "prof.webp"), profundidad(base + "detalle-prof.webp")]);
  return {
    tDia: { value: dia },
    tNoche: { value: noche },
    noche: { value: 0 },
    tapada: { value: 0 },
    tProf: { value: prof },
    tProfDet: { value: profDet },
    vista: { value: new THREE.Vector4(0, 0, 1, 1) },
    res: { value: new THREE.Vector2(1, 1) },
    tSombra: { value: null as THREE.Texture | null },
    mSombra: { value: new THREE.Matrix4() },
  };
}
export type Uniformes = Awaited<ReturnType<typeof crearUniformes>>;

const f = (n: number) => n.toFixed(5);
const v3 = (a: number[]) => `vec3(${a.map(f).join(",")})`;
const COMUN = `
  precision highp float; precision highp sampler3D;
  uniform sampler3D tDia, tNoche; uniform sampler2D tProf, tProfDet, tSombra; uniform mat4 mSombra;
  uniform vec4 vista; uniform vec2 res; uniform float noche, tapada;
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
  attribute float tipo; varying vec3 vW, vN; varying vec2 vUv; varying float vZ, vT;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.); vec4 m = viewMatrix * w; vW = w.xyz; vN = mat3(modelMatrix) * normal; vUv = uv; vZ = -m.z; vT = tipo; gl_Position = projectionMatrix * m; }`;

export interface Aspecto {
  color?: string;
  mapa?: THREE.Texture | null;
  lomos?: THREE.Texture | null;
  /** Tela con pliegues: la luz de costado se nota menos. */
  pliegues?: boolean;
}

/** `solido` pinta; `trazos` guarda qué objeto es cada píxel, para dibujarle el contorno. */
export function crearMaterial(u: Uniformes, id: number, { color = "#ffffff", mapa = null, lomos = null, pliegues = false }: Aspecto) {
  const propios = { color: { value: new THREE.Color(color) }, mapa: { value: mapa }, conMapa: { value: mapa ? 1 : 0 }, lomos: { value: lomos }, cerca: { value: 0 }, brillo: { value: 0 }, plancha: { value: pliegues ? 0.85 : 1 } };
  const solido = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...u, ...propios },
    vertexShader: VERT,
    fragmentShader: `${COMUN}
      uniform vec3 color; uniform sampler2D mapa, lomos; uniform float conMapa, cerca, brillo, plancha;
      varying vec3 vW, vN; varying vec2 vUv; varying float vZ, vT;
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
        else if (vT > 2.5) c = vec3(.72, .57, .34) * (.82 + .18 * step(.5, fract(vUv.x * 14.)));
        vec3 p = vW + n * .05;
        vec3 e = mix(llega(tDia, p, n), llega(tNoche, p, n) * (1. - .45 * tapada), noche);
        e *= mix(.62, 1., libre(vW + n * .012, .0025));
        e = mix(e, max(e, vec3(.95, .82, .62) * (.55 + .45 * max(n.z, 0.))), cerca);
        gl_FragColor = vec4(c * e * (1. + brillo * .55), 1.);
      }`,
  });
  const trazos = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...u, cerca: propios.cerca, id: { value: new THREE.Vector2(((id * 97) % 255 + 1) / 255, ((id * 31) % 199 + 1) / 255) } },
    vertexShader: VERT,
    fragmentShader: `${COMUN} uniform vec2 id; uniform float cerca; varying vec3 vW, vN; varying vec2 vUv; varying float vZ, vT;
      void main(){ if (cerca < .5 && vZ > profundidad(lugar()) + .008) discard; vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.); gl_FragColor = vec4(id, n.x * .5 + .5, n.y * .5 + .5); }`,
    blending: THREE.NoBlending,
  });
  return { solido, trazos, propios };
}

/** Junta todo: pinta los objetos, les pone la tinta y oscurece el fondo donde cae su sombra. Sale transparente donde no hay nada. */
export function crearComposicion(u: Uniformes, tColor: THREE.Texture, tTrazos: THREE.Texture, cam: THREE.PerspectiveCamera) {
  const th = Math.tan((CAM.fov * Math.PI) / 360);
  return new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.NoBlending,
    uniforms: { ...u, tColor: { value: tColor }, tTrazos: { value: tTrazos }, ojo: { value: cam.position }, giro: { value: new THREE.Matrix3().setFromMatrix4(cam.matrixWorld) }, esc: { value: 1 } },
    vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: `${COMUN} ${REVELADO}
      uniform sampler2D tColor, tTrazos; uniform vec3 ojo; uniform mat3 giro; uniform float esc;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec2 s = gl_FragCoord.xy / res, q = lugar(), g = vec2(q.x, 1. - q.y), px = 1. / res;
        vec4 c = texture2D(tColor, s);
        vec3 pintura = c.a > .001 ? revelado(c.rgb / c.a, g) : vec3(0.);
        vec2 w = s + (vec2(ns(g * 230.), ns(g * 230. + 40.)) - .5) * px * 1.7 * esc, o = px * esc * (1.1 + .5 * ns(g * 60.));
        vec4 a = texture2D(tTrazos, w); float li = 0., ln = 0.;
        for (int k = 0; k < 4; k++) {
          vec2 d = k == 0 ? vec2(o.x,0) : k == 1 ? vec2(-o.x,0) : k == 2 ? vec2(0,o.y) : vec2(0,-o.y); vec4 b = texture2D(tTrazos, w + d);
          li = max(li, step(.003, distance(a.rg, b.rg))); ln = max(ln, distance(a.ba, b.ba) * step(.001, a.r) * step(.001, b.r));
        }
        float tinta = clamp(max(li * .62, smoothstep(.3, .8, ln) * .45) * (.65 + .5 * ns(g * 90.)), 0., 1.);
        float sombra = 0.;
        if (c.a < .999) {
          vec3 dir = giro * vec3((q.x * 2. - 1.) * ${f((th * 16) / 9)}, (1. - q.y * 2.) * ${f(th)}, -1.);
          sombra = (1. - libre(ojo + dir * profundidad(q), .0045)) * mix(.5, .3, noche);
        }
        pintura = mix(pintura, pintura * vec3(.3, .2, .14), tinta) + (h(g * vec2(1920., 1080.)) - .5) * .022;
        float oscuro = 1. - (1. - sombra) * (1. - tinta * .75);
        float alfa = c.a + (1. - c.a) * oscuro;
        gl_FragColor = vec4(pintura * c.a + vec3(.07, .035, .015) * (1. - c.a) * oscuro, alfa);
      }`,
  });
}

import * as THREE from "three";
import { COMUN, type Uniformes } from "./sombreado";

export type Clase = "humo" | "llama" | "chispa" | "vapor" | "gota";
const CLASE: Record<Clase, number> = { humo: 0, llama: 1, chispa: 2, vapor: 3, gota: 4 };
interface P { p: THREE.Vector3; v: THREE.Vector3; tam: number; crece: number; edad: number; dura: number; clase: number; semilla: number }

/** Humo, llamas y chispas: dibujitos planos que miran a la cámara, tapados por lo que tengan adelante. */
export function crearParticulas(u: Uniformes, cam: THREE.PerspectiveCamera) {
  const TOPE = 900, vivas: P[] = [], escena = new THREE.Scene();
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const lugar = new THREE.InstancedBufferAttribute(new Float32Array(TOPE * 4), 4), dato = new THREE.InstancedBufferAttribute(new Float32Array(TOPE * 3), 3);
  g.setAttribute("sitio", lugar); g.setAttribute("dato", dato);
  g.instanceCount = 0;
  const m = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...u },
    vertexShader: `attribute vec4 sitio; attribute vec3 dato; varying vec2 vP; varying vec3 vD; varying float vZ;
      void main(){ vP = position.xy; vD = dato; vec4 c = viewMatrix * vec4(sitio.xyz, 1.); float f = dato.y > .5 && dato.y < 1.5 ? 1. : 0.;
        c.xy += vec2(position.x * mix(1., .62, f), position.y + f * .75) * sitio.w; vZ = -c.z; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `${COMUN} varying vec2 vP; varying vec3 vD; varying float vZ; uniform float hora;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        float tapa = smoothstep(-.02, .05, profundidad(lugar()) + .06 - vZ); if (tapa <= 0.) discard;
        float a = vD.x, r = length(vP);
        if (vD.y > .5 && vD.y < 1.5) {
          float t = vP.y * .5 + .5, n = ns(vec2(vP.x * 1.6 + vD.z * 40., t * 2.6 - hora * 3.2 + vD.z * 9.));
          float x = vP.x + (n - .5) * 1.1 * t, w = .78 * pow(max(0., 1. - t), .62) * (.45 + .55 * smoothstep(0., .22, t)) * sqrt(smoothstep(0., .1, t)) + .001;
          float d = abs(x) / w + t * .18, vida = smoothstep(0., .18, a) * (1. - smoothstep(.55, 1., a));
          float f = (1. - smoothstep(.82, 1., d)) * vida;
          vec3 c = mix(vec3(1., .93, .62), vec3(1., .68, .2), smoothstep(.18, .42, d + a * .3)); c = mix(c, vec3(.9, .3, .07), smoothstep(.55, .85, d + a * .35));
          f *= tapa * .92; gl_FragColor = vec4(c * f, f * .78);
        } else if (vD.y > 1.5 && vD.y < 2.5) {
          float f = (1. - smoothstep(.2, 1., r)) * (1. - a) * tapa; gl_FragColor = vec4(vec3(1., .62, .2) * f, f * .3);
        } else if (vD.y > 3.5) {
          float f = (1. - smoothstep(.3, 1., length(vP * vec2(2.6, 1.)))) * (1. - smoothstep(.8, 1., a)) * tapa * .6; gl_FragColor = vec4(vec3(.8, .88, .9) * f * mix(1., .6, penumbra), f);
        } else {
          float n = ns(vP * 1.7 + vD.z * 30. + vec2(0., -hora * .25)) * .65 + ns(vP * 4. + vD.z * 60.) * .35;
          float f = smoothstep(1., .15, r + (n - .5) * .75) * smoothstep(0., .15, a) * pow(1. - a, 1.3) * tapa;
          vec3 c = vD.y > 2.5 ? vec3(.93, .89, .8) : mix(vec3(.17, .125, .095), vec3(.36, .29, .22), n);
          f *= vD.y > 2.5 ? .2 : .5; c *= mix(1., .55, penumbra); gl_FragColor = vec4(c * f, f);
        }
      }`,
  });
  const malla = new THREE.Mesh(g, m); malla.frustumCulled = false; escena.add(malla);
  return {
    escena,
    emitir(clase: Clase, p: THREE.Vector3, tam: number, dura: number, v = new THREE.Vector3(0, 0.5, 0), crece = 0) {
      if (vivas.length >= TOPE) return;
      vivas.push({ p: p.clone(), v: v.clone(), tam, crece, edad: 0, dura, clase: CLASE[clase], semilla: Math.random() });
    },
    paso(dt: number) {
      for (let i = vivas.length - 1; i >= 0; i--) {
        const q = vivas[i];
        if ((q.edad += dt) >= q.dura) { vivas[i] = vivas[vivas.length - 1]; vivas.pop(); continue; }
        if (q.clase === 0 || q.clase === 3) { q.v.x += Math.sin(q.edad * 2 + q.semilla * 9) * dt * 0.12; if (q.p.y > 2.7) q.v.y *= 1 - dt * 3; q.v.y *= 1 - dt * 0.25; }
        if (q.clase === 2) q.v.x += (Math.random() - 0.5) * dt * 6;
        if (q.clase === 4) q.v.y -= 7 * dt;
        q.p.addScaledVector(q.v, dt);
        q.tam += q.crece * dt;
      }
      // Primero el humo, después el fuego; y de atrás para adelante.
      vivas.sort((a, b) => Number(a.clase === 1 || a.clase === 2) - Number(b.clase === 1 || b.clase === 2) || a.p.z - b.p.z);
      vivas.forEach((q, i) => { lugar.setXYZW(i, q.p.x, q.p.y, q.p.z, q.tam); dato.setXYZ(i, q.edad / q.dura, q.clase, q.semilla); });
      lugar.needsUpdate = dato.needsUpdate = true;
      g.instanceCount = vivas.length;
      return vivas.length > 0;
    },
    dibujar(r: THREE.WebGLRenderer) { if (g.instanceCount) r.render(escena, cam); },
    borrar() { vivas.length = 0; g.instanceCount = 0; },
  };
}
export type Particulas = ReturnType<typeof crearParticulas>;

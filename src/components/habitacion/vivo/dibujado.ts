import * as THREE from "three";
import type { Fondo } from "./fondo";
import type { Uniformes } from "./sombreado";
import { DURA_VIAJE, GLSL_CUARTO, copiaDelCuarto, type Viaje } from "./viaje";

/** Cuándo pasa cada cosa, en segundos: se dibuja, se queda, y vuelve el color. */
const TRAZA = [0.5, 4.3], PINTA = [DURA_VIAJE - 3, DURA_VIAJE];
/** Cuántas veces por segundo tiembla el trazo. */
const TEMBLOR = 6;

/**
 * El cuarto en líneas negras, como recién dibujado en un papel. Aparece trazo por trazo y al final el color vuelve por manchas.
 * Con la vista quieta, el cuarto se dibuja una sola vez y las líneas se buscan una sola vez: después solo cambia por dónde se las lee, unas pocas veces por segundo.
 * Si se desliza la vista, se rehacen. Los trazos y las manchas van pegados al cuarto y no a la pantalla, para que se corran con él.
 */
export function crearDibujado(u: Uniformes, marco: HTMLElement, fondo: Pick<Fondo, "lienzo" | "parte" | "pinturas">, calmo: boolean): Viaje {
  const copia = copiaDelCuarto(u, marco, fondo), lineas = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const buscar = copia.material(`${GLSL_CUARTO}
      const vec2 HOJA = vec2(1600., 900.);
      float tono(vec2 s){ return sqrt(max(dot(sinTiza(s), vec3(.3, .59, .11)), 0.)); }
      void main(){
        vec2 s = gl_FragCoord.xy / res, px = 1. / res; float esc = max(res.y / 900., .8), l = 0., m = 0.;
        // Es línea lo que es más oscuro que lo que tiene alrededor...
        for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566; l += tono(s + vec2(cos(a), sin(a)) * px * .8 * esc); }
        for (int i = 0; i < 12; i++) { float a = float(i) * .5236; m += tono(s + vec2(cos(a), sin(a)) * px * (i % 2 == 0 ? 3.2 : 5.5) * esc); }
        l /= 5.; m /= 12.; float li = smoothstep(.045, .15, (m - l) / (m + .06));
        // ...y donde una cosa termina y atrás empieza otra.
        vec2 q = vista.xy + vec2(s.x, 1. - s.y) * vista.zw, d = px * vista.zw * 1.1 * esc; float z = profundidad(q);
        float salto = max(abs(profundidad(q + vec2(d.x, 0.)) + profundidad(q - vec2(d.x, 0.)) - 2. * z), abs(profundidad(q + vec2(0., d.y)) + profundidad(q - vec2(0., d.y)) - 2. * z));
        li = max(max(li, smoothstep(.05, .14, salto) * .9), tiza(s).a * .9 * (1. - capa(s).a));
        // Primero lo de atrás y después lo de adelante, a tramos.
        float cerca = clamp(1. - (z - 2.5) / 6., 0., 1.), orden = .42 * cerca + .38 * ns(q * vec2(9., 5.) + 7.) + .2 * ns(vec2(dot(q * HOJA, vec2(.7)) * .03, dot(q * HOJA, vec2(.7, -.7)) * .006));
        gl_FragColor = vec4(li, clamp((orden - .24) / .5, 0., 1.), 0., 1.);
      }`, copia.uniforms);
  const uniforms = { ...copia.uniforms, lineas: { value: lineas.texture }, traza: { value: 0 }, pinta: { value: 0 }, tiembla: { value: 0 } };
  const papel = copia.material(`${GLSL_CUARTO}
      const vec2 HOJA = vec2(1600., 900.);
      uniform sampler2D lineas; uniform float traza, pinta, tiembla;
      void main(){
        float esc = max(res.y / 900., .8); vec2 s = gl_FragCoord.xy / res, g = (vista.xy + vec2(s.x, 1. - s.y) * vista.zw) * HOJA;
        vec2 mano = (vec2(ns(g * .09), ns(g * .09 + 50.)) - .5) * 2.4 + (vec2(ns(g * .035 + tiembla * 17.3), ns(g * .035 + 90. + tiembla * 11.7)) - .5) * 2.2;
        vec2 l = texture2D(lineas, s + mano * esc / res).rg;
        float li = l.r * (.72 + .4 * ns(g * .05 + 9. + tiembla * 3.)) * smoothstep(l.g - .02, l.g + .07, traza * 1.1);
        vec3 c = vec3(.965, .925, .83) - .035 * ns(g * .7) - .02 * h(gl_FragCoord.xy);
        if (pinta > 0.) {
          // La acuarela: manchas que crecen hasta juntarse, con el borde más cargado. Termina siendo el cuarto, igual que siempre.
          float n = .62 * ns(g * .011 + 3.) + .28 * ns(g * .035) + .1 * ns(g * .12), k = .12 + pinta * 1.12, moja = smoothstep(n - .05, n + .05, k), borde = moja * (1. - smoothstep(n, n + .16, k));
          vec3 v = cuarto(s); c = mix(c, mix(c * mix(vec3(1.), pow(v, vec3(.6)), .75), v, smoothstep(n + .02, n + .3, k)) * (1. - .16 * borde * (1. - pinta)), moja);
          li *= 1. - smoothstep(.6, 1., pinta);
        }
        gl_FragColor = vec4(mix(c, vec3(.07, .06, .06), clamp(li, 0., 1.)), 1.);
      }`, uniforms);
  let t = 0, tomado = false;
  /** Lo que se veía al buscar las líneas. */
  const visto = new THREE.Vector4();
  const tramo = ([a, b]: number[]) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  return {
    vivo: copia.vivo,
    paso(dt) {
      if (tomado) t += dt;
      uniforms.traza.value = Math.min(1, Math.max(0, (t - TRAZA[0]) / (TRAZA[1] - TRAZA[0]))); uniforms.pinta.value = tramo(PINTA);
      uniforms.tiembla.value = calmo ? 0 : Math.floor(t * TEMBLOR) % 50;
      return t < DURA_VIAJE;
    },
    medir() { if (copia.medir(lineas)) tomado = false; },
    congela: () => tomado && lineas.width === u.res.value.x && lineas.height === u.res.value.y,
    ritmo: () => (t > TRAZA[1] && t < PINTA[0] - 1 / TEMBLOR ? 1000 / TEMBLOR : 33),
    dibujar(r) {
      if (!tomado || !visto.equals(u.vista.value)) { copia.alDia(); copia.pasada(r, buscar, lineas); visto.copy(u.vista.value); tomado = true; }
      copia.pasada(r, papel, null);
    },
    destruir() { copia.destruir(); for (const x of [lineas, buscar, papel]) x.dispose(); },
  };
}

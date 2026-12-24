import * as THREE from "three";
import { COMUN, type Uniformes } from "./sombreado";
import { apagarSitar } from "./sitar";
import { viaje as sonar } from "./sonidos";

export const DURA_VIAJE = 10;

/**
 * La habitación derretida: vuelve a dibujar todo (fondo, lo que se mueve y lo que va encima) deformado y con otros colores.
 * Usa la profundidad del cuarto para que las olas de color corran por las cosas y no por la pantalla.
 */
export function crearViaje(u: Uniformes, marco: HTMLElement, calmo: boolean) {
  const foto = (sel: string) => { const t = new THREE.Texture(marco.querySelector<HTMLImageElement>(sel)!); Object.assign(t, { generateMipmaps: false, minFilter: THREE.LinearFilter, needsUpdate: true }); return t; };
  const dia = foto('img[src$="/dia.webp"]'), noche = foto('img[src$="/noche.webp"]'), claro = foto('img[src$="/claro.webp"]');
  // Lo que en la página va por encima: el estante y lo escrito con tiza.
  const c = document.createElement("canvas"), g = c.getContext("2d")!, m = marco.querySelector(".cuarto__camara")!.getBoundingClientRect(), k = 2560 / m.width;
  c.width = 2560; c.height = 1440;
  const encimaDe = (e: Element) => { const q = e.getBoundingClientRect(); return [(q.left - m.left) * k, (q.top - m.top) * k, q.width * k, q.height * k] as const; };
  for (const i of marco.querySelectorAll<HTMLImageElement>(".repisa img")) if (i.checkVisibility({ opacityProperty: true })) g.drawImage(i, ...encimaDe(i));
  g.textBaseline = "middle";
  for (const e of marco.querySelectorAll<HTMLElement>(".tiza__texto, .tiza__detalle")) {
    const s = getComputedStyle(e), [x, y, , h] = encimaDe(e);
    g.font = `${s.fontWeight} ${parseFloat(s.fontSize) * k}px ${s.fontFamily}`;
    g.fillStyle = s.color;
    g.fillText(e.textContent ?? "", x, y + h / 2);
  }
  g.lineWidth = 2.4 * k; g.lineCap = "round"; g.strokeStyle = "#f3ead2";
  for (const e of marco.querySelectorAll(".tiza__tachado")) { const [x, y, w, h] = encimaDe(e); g.beginPath(); for (const [a, b] of [[0.38, 0.24], [0.8, 0.76]]) { g.moveTo(x, y + h * a); g.quadraticCurveTo(x + w * 0.5, y + h * (a + b) * 0.55, x + w, y + h * b); } g.stroke(); }
  const encima = new THREE.CanvasTexture(c);
  Object.assign(encima, { generateMipmaps: false, minFilter: THREE.LinearFilter });

  const nuevo = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const vivo = nuevo(), estela = [nuevo(), nuevo()], un = { value: 0 };
  const uniforms = { ...u, dia: { value: dia }, fondoNoche: { value: noche }, fondoClaro: { value: claro }, encima: { value: encima }, vivo: { value: vivo.texture }, previo: { value: null as THREE.Texture | null }, t: un, fuerza: { value: 0 }, mueve: { value: calmo ? 0 : 1 } };
  const material = (fragmentShader: string, unif: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: unif, vertexShader: "void main(){ gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader });
  const mezcla = material(`${COMUN}
      uniform sampler2D dia, fondoNoche, fondoClaro, encima, vivo, previo; uniform float t, fuerza, mueve;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      vec3 arco(float x){ return .5 + .5 * cos(6.2832 * (x + vec3(0., .33, .67))); }
      vec3 cuarto(vec2 s){ // s: lugar en la pantalla, con y hacia arriba
        s = 1. - abs(1. - abs(s)); // en los bordes se espeja
         vec2 q = vista.xy + vec2(s.x, 1. - s.y) * vista.zw, i = vec2(q.x, 1. - q.y);
        vec3 c = mix(texture2D(dia, i).rgb, texture2D(fondoNoche, i).rgb * (1. - .32 * tapada), noche); c = mix(c, texture2D(fondoClaro, i).rgb * brillo * (1. - .4 * tapada), noche * claro);
        vec4 v = texture2D(vivo, s), e = texture2D(encima, i); e.a *= mix(1., .55, penumbra);
        c = mix(c, e.rgb * mix(1., .6, penumbra), e.a); return v.rgb + c * (1. - v.a);
      }
      vec3 girar(vec3 c, float a){ const vec3 k = vec3(.57735); return c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1. - cos(a)); }
      void main(){
        vec2 s = gl_FragCoord.xy / res, a = vec2(res.x / res.y, 1.), p = s; float F = fuerza * mueve;
        // Respira y ondula.
        vec2 d = (s - .5) * a; float rr = length(d);
        p += d / a * F * (.05 * sin(t * 1.5 - rr * 7.) - .03);
        p += F * vec2(.017 * sin(s.y * 11. + t * 1.7) + .009 * sin(s.y * 23. - t * 2.3), .013 * sin(s.x * 13. - t * 1.4));
        p += F * .035 * (vec2(ns(s * a * 3.2 + t * .28), ns(s * a * 3.2 + 40. - t * .24)) - .5);
        // Se derrite: columnas que chorrean cada vez más, y vuelven a subir al final.
        float col = ns(vec2(s.x * a.x * 9. + ns(s * 5.) * .7, 3.)), fino = ns(vec2(s.x * a.x * 30., 8.));
        float chorro = F * (.02 + .24 * pow(col, 2.2) + .035 * fino * col) * smoothstep(0., 5.5, t);
        p.y += chorro * (.35 + .65 * smoothstep(0., .9, 1. - s.y + .25 * col)) * (1. + .12 * sin(t * 1.3 + col * 9.));
        // Los tres colores se despegan.
        float ab = fuerza * (.0035 + .006 * rr) * (mueve > .5 ? 1. + .6 * sin(t * 1.9) : .6);
        vec3 c = vec3(cuarto(p + vec2(ab, ab * .4)).r, cuarto(p).g, cuarto(p - vec2(ab, ab * .4)).b);
        vec2 px = 1.6 / res; float l0 = dot(c, vec3(.3, .59, .11)), gx = dot(cuarto(p + vec2(px.x, 0.)) - cuarto(p - vec2(px.x, 0.)), vec3(.333)), gy = dot(cuarto(p + vec2(0., px.y)) - cuarto(p - vec2(0., px.y)), vec3(.333));
        vec2 q = vista.xy + vec2(p.x, 1. - p.y) * vista.zw; float z = profundidad(clamp(q, 0., 1.)), w = mueve > .5 ? t : t * .3;
        // Colores: giran despacio con la distancia; olas de arcoíris que corren por el cuarto.
        vec3 o = girar(c, fuerza * (1.1 * sin(w * .55) + 1.7 * sin(z * 2.1 - w * .9 + ns(q * 7.) * 3.)));
        float l = dot(o, vec3(.3, .59, .11)); o = max(mix(vec3(l), o, 1. + .75 * fuerza), 0.); o = mix(o, pow(o, vec3(.8)) * 1.08, fuerza);
        float ola = z * 1.35 - w * .32 + .5 * ns(q * vec2(7., 5.) + w * .15) + l0 * .7;
        vec3 ar = arco(ola); o = mix(o, 1. - (1. - o) * (1. - ar * (.18 + .62 * l0)), .5 * fuerza); o = mix(o, o * (.55 + .9 * ar), .35 * fuerza);
        // Dibujos que laten sobre las paredes y el piso.
        vec2 e = q * vec2(16., 9.); float ang = atan(e.y - 4.5, e.x - 8.), rad = length(e - vec2(8., 4.5));
        float dib = sin(rad * 5. - w * 2. + 3. * sin(ang * 6. + rad * .8 + w * .4)) * sin(ang * 12. - w * .5 + rad); o += (arco(ola * 1.6 + .4) - .45) * smoothstep(.25, .9, dib) * .2 * fuerza * smoothstep(.06, .5, l0);
        // Contornos de neón.
        o += arco(ola * 2. + .5 + w * .1) * smoothstep(.05, .28, length(vec2(gx, gy))) * .75 * fuerza;
        // La estela de lo que recién estaba.
        vec2 b = (s - .5) * (1. - .012 * F) + .5 + vec2(.0015 * sin(t), .003) * F; vec3 prev = texture2D(previo, b).rgb;
        o = mix(o, max(o, girar(prev, .06) * .965), .42 * F);
        gl_FragColor = vec4(clamp(o, 0., 1.), 1.);
      }`, uniforms);
  const copiar = material("uniform sampler2D t; uniform vec2 res; void main(){ gl_FragColor = texture2D(t, gl_FragCoord.xy / res); }", { t: { value: null }, res: u.res });
  const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mezcla as THREE.Material), escena = new THREE.Scene().add(cuadro), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  cuadro.frustumCulled = false;
  const callar = sonar(DURA_VIAJE);
  const pasada = (r: THREE.WebGLRenderer, x: THREE.Material, destino: THREE.WebGLRenderTarget | null) => { cuadro.material = x; r.setRenderTarget(destino); r.render(escena, cam); };
  let primero = true;
  return {
    vivo,
    /** Avanza. Devuelve falso cuando ya pasó. */
    paso(dt: number) {
      un.value += dt;
      const s = (a: number, b: number) => { const x = Math.min(1, Math.max(0, (un.value - a) / (b - a))); return x * x * (3 - 2 * x); };
      uniforms.fuerza.value = s(0, 1.6) * (1 - s(DURA_VIAJE - 1.9, DURA_VIAJE));
      return un.value < DURA_VIAJE;
    },
    medir() { for (const t of [vivo, ...estela]) if (t.width !== u.res.value.x || t.height !== u.res.value.y) t.setSize(u.res.value.x, u.res.value.y); },
    dibujar(r: THREE.WebGLRenderer) {
      if (primero) { primero = false; const f = uniforms.fuerza.value; uniforms.fuerza.value = 0; uniforms.previo.value = estela[1].texture; pasada(r, mezcla, estela[0]); uniforms.fuerza.value = f; }
      uniforms.previo.value = estela[0].texture;
      pasada(r, mezcla, estela[1]);
      copiar.uniforms.t.value = estela[1].texture;
      pasada(r, copiar, null);
      estela.reverse();
    },
    destruir() { callar(); apagarSitar(2); for (const x of [dia, noche, claro, encima, vivo, ...estela, mezcla, copiar]) x.dispose(); },
  };
}
export type Viaje = ReturnType<typeof crearViaje>;

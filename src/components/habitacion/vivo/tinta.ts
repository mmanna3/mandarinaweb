import * as THREE from "three";
import { REVELADO } from "./color.js";
import { muestras } from "./nitidez";

/** Dibuja una escena suelta (el frasco, los gajos) con el mismo revelado y la misma línea de tinta que el cuarto. Hay que crearlo con todo ya puesto en la escena. */
export function crearTinta(r: THREE.WebGLRenderer, escena: THREE.Scene) {
  const tColor = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: muestras() }), tTrazos = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), res = new THREE.Vector2(1, 1);
  const cambios: { o: THREE.Mesh; m: THREE.Material | THREE.Material[]; t: THREE.Material | null }[] = [];
  let id = 0;
  escena.traverse((o) => {
    const x = o as THREE.Mesh;
    if (!x.isMesh) return;
    const n = ++id, vidrio = x.userData.contorno;
    cambios.push({ o: x, m: x.material, t: x.userData.sinTinta || (x as unknown as THREE.InstancedMesh).isInstancedMesh ? null : new THREE.ShaderMaterial({ side: vidrio ? THREE.BackSide : THREE.DoubleSide, blending: THREE.NoBlending, uniforms: { id: { value: new THREE.Vector2(((n * 97) % 255 + 1) / 255, ((n * 31) % 199 + 1) / 255) } },
      vertexShader: "varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `uniform vec2 id; varying vec3 n; void main(){ vec3 m = normalize(n) * (gl_FrontFacing ? 1. : -1.); gl_FragColor = ${x.userData.siluetaSola ? "vec4(id, .5, .5)" : "vec4(id, m.x * .5 + .5, m.y * .5 + .5)"}; }` }) });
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
  return {
    dibujar(cam: THREE.Camera) {
      r.setRenderTarget(tColor); r.render(escena, cam);
      for (const x of cambios) if (x.t) x.o.material = x.t; else x.o.layers.set(3);
      r.shadowMap.autoUpdate = false; r.setRenderTarget(tTrazos); r.render(escena, cam); r.shadowMap.autoUpdate = true;
      for (const x of cambios) { x.o.material = x.m; x.o.layers.set(0); }
      r.setRenderTarget(null); r.render(escCuadro, camCuadro);
    },
    medir() { r.getDrawingBufferSize(res); tColor.setSize(res.x, res.y); tTrazos.setSize(res.x, res.y); (cuadro.material as THREE.ShaderMaterial).uniforms.esc.value = res.y / 1000; },
    destruir() { tColor.dispose(); tTrazos.dispose(); },
  };
}

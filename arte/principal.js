import * as THREE from 'three';
import { crearEscena, iluminar } from './escena.js';
import { ALTERNATIVAS, BASE_PIXEL, cabecera, pixelar } from './alternativas.js';

const q = new URLSearchParams(location.search);
const W = +q.get('w') || 1600, H = Math.round((W * 9) / 16);
const cargar = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
const textura = async (src) => { const t = new THREE.Texture(await cargar(src)); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };

const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
document.body.append(r.domElement);

const cam = new THREE.PerspectiveCamera(33, 16 / 9, 0.1, 30);
cam.position.set(0, 2.2, 6.05); cam.lookAt(0, 1.02, 0); cam.updateMatrixWorld();

const rt = (tipo) => new THREE.WebGLRenderTarget(W, H, { type: tipo, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); cuadro.frustumCulled = false;
const escCuadro = new THREE.Scene(); escCuadro.add(cuadro);
const camCuadro = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const vs = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pasada = (material, destino, limpiar = true) => { cuadro.material = material; const a = r.autoClear; r.autoClear = limpiar; r.setRenderTarget(destino); r.render(escCuadro, camCuadro); r.autoClear = a; };

const sumar = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 v; void main(){ gl_FragColor = vec4(min(texture2D(t, v).rgb, 12.) * k, 1.); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });

/** Revelado: curva de película, tono ocre/oliva de la sesión. */
const revelar = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, exp: { value: +q.get('exp') || 1 } }, vertexShader: vs, depthTest: false, fragmentShader: `
  uniform sampler2D t; uniform float exp; varying vec2 v;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  void main(){
    vec3 c = pow(aces(texture2D(t, v).rgb * exp), vec3(1./2.2));
    float l = dot(c, vec3(.3,.59,.11));
    c = mix(vec3(l), c, .84);
    c = mix(c, c * vec3(1.04, .985, .84), .75);
    c.g += (c.r - c.g) * .07;                       // rojos hacia el óxido
    c = c * .955 + vec3(.05, .034, .016);           // negros marrones, nunca puros
    c *= 1. - .3 * smoothstep(.42, .95, length((v - vec2(.52,.5)) * vec2(1.05, 1.)));
    gl_FragColor = vec4(c, 1.);
  }` });

/** Acabado de ilustración: pincel (Kuwahara) + línea de tinta irregular. */
const ilustrar = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, n: { value: null }, id: { value: null }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, esc: { value: W / 2560 }, seco: { value: +(q.get('seco') || 0) } }, vertexShader: vs, depthTest: false, fragmentShader: `
  uniform sampler2D t, n, id; uniform vec2 px; uniform float esc, seco; varying vec2 v;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){
    vec3 mejor = vec3(0.); float minimo = 1e9; float paso = esc;
    for (int s = 0; s < 4; s++) {
      vec2 d = vec2(s < 2 ? -1. : 1., (s == 0 || s == 2) ? -1. : 1.);
      vec3 m = vec3(0.), m2 = vec3(0.);
      for (int i = 0; i <= 3; i++) for (int j = 0; j <= 3; j++) { vec3 c = texture2D(t, v + d * vec2(i, j) * px * paso).rgb; m += c; m2 += c * c; }
      m /= 16.; m2 = abs(m2 / 16. - m * m); float va = m2.r + m2.g + m2.b;
      if (va < minimo) { minimo = va; mejor = m; }
    }
    vec3 c = mix(texture2D(t, v).rgb, mejor, .72);
    vec2 w = v + (vec2(ns(v * 230.), ns(v * 230. + 40.)) - .5) * px * 1.7 * esc;
    vec2 o = px * esc * (1.1 + .5 * ns(v * 60.));
    vec3 na = texture2D(n, w).rgb, ia = texture2D(id, w).rgb; float ln = 0., li = 0.;
    for (int k = 0; k < 4; k++) { vec2 d = k == 0 ? vec2(o.x,0) : k == 1 ? vec2(-o.x,0) : k == 2 ? vec2(0,o.y) : vec2(0,-o.y);
      ln = max(ln, distance(na, texture2D(n, w + d).rgb)); li = max(li, step(.004, distance(ia, texture2D(id, w + d).rgb))); }
    float tinta = max(li * .62, smoothstep(.35, .9, ln) * .5) * (.65 + .5 * ns(v * 90.));
    c = mix(c, c * vec3(.3, .2, .14), clamp(tinta, 0., 1.) * (1. - seco));
    c += (h(v * vec2(1920., 1080.)) - .5) * .022;
    gl_FragColor = vec4(c, 1.);
  }` });

window.listo = (async () => {
  const alternativas = q.has('alternativas');
  if (alternativas) document.fonts.add(await new FontFace('Tiza', 'url(/tiza.ttf)').load());
  const renglones = alternativas ? [['Mr Jones 20/11', '(Ramos Mejía)', true], ['Sesión en vivo', 'ver en YouTube'], ['26/12 Show', 'en Salas Abraxas']] : [];
  const { e, globo, etiqueta, pizarra } = crearEscena({ renglones, logo: await cargar('/public/mandarina.png'), tapas: { departamento: await textura('/public/tapas/65Oy2PHwUzD1SxcI7D9ode.jpg') } });
  const mover = iluminar(e); mover(); e.updateMatrixWorld(true);
  const crudo = rt(THREE.HalfFloatType); crudo.samples = 4;
  const suma = rt(THREE.FloatType), revelado = rt(THREE.UnsignedByteType), tn = rt(THREE.UnsignedByteType), tid = rt(THREE.UnsignedByteType);
  tid.texture.minFilter = tid.texture.magFilter = THREE.NearestFilter;
  r.getContext().getExtension('EXT_float_blend');

  const plano = (cual, destino) => {
    const antes = new Map(), normal = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
    const blanco = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }), negro = new THREE.MeshBasicMaterial({ color: '#000', side: THREE.DoubleSide });
    const de = (o) => { for (let p = o; p; p = p.parent) if (p.name === cual) return true; return false; };
    const profundidad = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float d; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); d = -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float d; void main(){ gl_FragColor = vec4(d, d, d, 1.); }' });
    const liso = (m) => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, ...(m.emissiveMap ? { map: m.emissiveMap } : m.emissiveIntensity > 1 ? { color: m.emissive } : { color: m.color, map: m.map }) });
    const invisible = new THREE.MeshBasicMaterial({ visible: false }); let n = 1;
    e.traverse((o) => { if (!o.isMesh) return; antes.set(o, o.material); if (o.userData.sinTinta && (cual === 'id' || cual === 'normal')) { o.material = invisible; return; }
      if (cual === 'normal') o.material = normal;
      else if (cual === 'z') o.material = profundidad;
      else if (cual === 'color') o.material = Array.isArray(o.material) ? o.material.map(liso) : liso(o.material);
      else if (cual === 'id') o.material = new THREE.MeshBasicMaterial({ color: ((n++ * 2654435761) >>> 0) & 0xffffff, side: THREE.DoubleSide });
      else o.material = de(o) ? blanco : negro; });
    r.setRenderTarget(destino); r.render(e, cam); antes.forEach((m, o) => (o.material = m));
  };
  window.mascara = (cual) => { plano(cual, null); return r.domElement.toDataURL('image/png'); };

  window.revelar = async (ms, total) => {
    const t0 = performance.now(), gl = r.getContext(), px = new Uint8Array(4); let i = 0;
    r.setRenderTarget(suma); r.setClearColor(0, 1); r.clear();
    for (; i < total && performance.now() - t0 < ms; i++) {
      mover(); cam.setViewOffset(W, H, Math.random() - 0.5, Math.random() - 0.5, W, H);
      r.setRenderTarget(crudo); r.render(e, cam);
      sumar.uniforms.t.value = crudo.texture; pasada(sumar, suma, false);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); // espera a la GPU
      if (i % 8 === 0) await new Promise((ok) => setTimeout(ok));
    }
    cam.clearViewOffset();
    revelar.uniforms.t.value = suma.texture; revelar.uniforms.exp.value /= i; pasada(revelar, revelado); revelar.uniforms.exp.value *= i;
    plano('normal', tn); plano('id', tid);
    Object.assign(ilustrar.uniforms.t, { value: revelado.texture }); ilustrar.uniforms.n.value = tn.texture; ilustrar.uniforms.id.value = tid.texture;
    pasada(ilustrar, null);
    hechas = i;
    return { pasadas: i, url: r.domElement.toDataURL('image/png') };
  };

  let hechas = 0, capas;
  window.alternativas = [...Object.keys(ALTERNATIVAS), '4-pixel-art'].sort();
  window.alternativa = (nombre) => {
    if (!capas) {
      capas = { alb: rt(THREE.HalfFloatType), z: rt(THREE.FloatType) }; capas.alb.samples = 4; capas.z.texture.minFilter = capas.z.texture.magFilter = THREE.NearestFilter;
      plano('color', capas.alb); plano('z', capas.z);
    }
    const pixel = nombre.endsWith('pixel-art'), [w, h, esc] = [480, 270, 4];
    const m = new THREE.ShaderMaterial({ vertexShader: vs, depthTest: false, fragmentShader: cabecera + (pixel ? BASE_PIXEL : ALTERNATIVAS[nombre]),
      uniforms: { lit: { value: suma.texture }, alb: { value: capas.alb.texture }, n: { value: tn.texture }, id: { value: tid.texture }, z: { value: capas.z.texture }, k: { value: 1 / hechas }, res: { value: pixel ? new THREE.Vector2(w, h) : new THREE.Vector2(1920, 1080) } } });
    if (!pixel) { pasada(m, null); return r.domElement.toDataURL('image/png'); }
    const chico = new THREE.WebGLRenderTarget(w, h), datos = new Uint8Array(w * h * 4);
    m.blending = THREE.NoBlending; pasada(m, chico); r.readRenderTargetPixels(chico, 0, 0, w, h, datos);
    return pixelar(datos, w, h, esc);
  };

  const proyectar = (o, x = 0, y = 0) => { const p = new THREE.Vector3(x, y, 0).applyMatrix4(o.matrixWorld).project(cam); return [((p.x + 1) / 2) * 100, ((1 - p.y) / 2) * 100]; };
  return { etiqueta: { centro: proyectar(etiqueta), u: proyectar(etiqueta, 0.052, 0), v: proyectar(etiqueta, 0, 0.052) }, globo: proyectar(globo), pizarra: [proyectar(pizarra, -0.49, 0.41), proyectar(pizarra, 0.49, 0.41), proyectar(pizarra, 0.49, -0.41), proyectar(pizarra, -0.49, -0.41)] };
})();

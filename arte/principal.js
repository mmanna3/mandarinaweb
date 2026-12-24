import * as THREE from 'three';
import { crearEscena, iluminar } from './escena.js';
import { ciudad } from './texturas.js';
import { REVELADO } from '../src/components/habitacion/vivo/color.js';
import { CAM, DETALLE, FOTOS, FRASCOS, LUZ, PROF, TOCADISCOS } from '../src/components/habitacion/vivo/medidas.js';
import { ALTERNATIVAS, BASE_PIXEL, cabecera, pixelar } from './alternativas.js';

const q = new URLSearchParams(location.search);
// La vista puede ser toda la habitación o una parte (`detalle`) al doble de resolución.
const fras = FRASCOS.find((f) => f.cepa === q.get('frasco')), toca = q.has('tocadiscos') && TOCADISCOS;
const FW = (+q.get('w') || 1600) * (fras ? 8 : toca ? toca.aumento : q.has('detalle') ? 2 : 1), FH = Math.round((FW * 9) / 16);
const REG = fras ? fras.vista : toca ? toca.vista : q.has('detalle') ? DETALLE : [0, 0, 1, 1], W = Math.round(FW * REG[2]), H = Math.round(FH * REG[3]);
const REGION = new THREE.Vector4(REG[0], 1 - REG[1] - REG[3], REG[2], REG[3]);
const cargar = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
const textura = async (src) => { const t = new THREE.Texture(await cargar(src)); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };

const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
document.body.append(r.domElement);

const cam = new THREE.PerspectiveCamera(CAM.fov, 16 / 9, CAM.cerca, CAM.lejos);
cam.position.set(...CAM.pos); cam.lookAt(...CAM.mira); cam.updateMatrixWorld();
const encuadrar = (dx = 0, dy = 0) => cam.setViewOffset(FW, FH, REG[0] * FW + dx, REG[1] * FH + dy, W, H);
encuadrar();

const rt = (tipo) => new THREE.WebGLRenderTarget(W, H, { type: tipo, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); cuadro.frustumCulled = false;
const escCuadro = new THREE.Scene(); escCuadro.add(cuadro);
const camCuadro = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const vs = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const pasada = (material, destino, limpiar = true) => { cuadro.material = material; const a = r.autoClear; r.autoClear = limpiar; r.setRenderTarget(destino); r.render(escCuadro, camCuadro); r.autoClear = a; };

const sumar = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, k: { value: 1 } }, vertexShader: vs, fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 v; void main(){ gl_FragColor = vec4(min(texture2D(t, v).rgb, 12.) * k, 1.); }', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false });

/** Revelado: curva de película, tono ocre/oliva de la sesión. */
const revelar = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, reg: { value: REGION }, exp: { value: +q.get('exp') || 1 } }, vertexShader: vs, depthTest: false, fragmentShader: `
  uniform sampler2D t; uniform float exp; uniform vec4 reg; varying vec2 v; ${REVELADO}
  void main(){ gl_FragColor = vec4(revelado(texture2D(t, v).rgb * exp, reg.xy + v * reg.zw), 1.); }` });

/** Acabado de ilustración: pincel (Kuwahara) + línea de tinta irregular. */
const ilustrar = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, n: { value: null }, id: { value: null }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, esc: { value: fras ? 2.6 : toca ? 2.2 : FW / 2560 }, reg: { value: REGION }, seco: { value: +(q.get('seco') || 0) } }, vertexShader: vs, depthTest: false, fragmentShader: `
  uniform sampler2D t, n, id; uniform vec2 px; uniform float esc, seco; uniform vec4 reg; varying vec2 v;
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
    vec2 G = reg.xy + v * reg.zw;
    vec2 w = v + (vec2(ns(G * 230.), ns(G * 230. + 40.)) - .5) * px * 1.7 * esc;
    vec2 o = px * esc * (1.1 + .5 * ns(G * 60.));
    vec3 na = texture2D(n, w).rgb, ia = texture2D(id, w).rgb; float ln = 0., li = 0.;
    for (int k = 0; k < 4; k++) { vec2 d = k == 0 ? vec2(o.x,0) : k == 1 ? vec2(-o.x,0) : k == 2 ? vec2(0,o.y) : vec2(0,-o.y);
      ln = max(ln, distance(na, texture2D(n, w + d).rgb)); li = max(li, step(.004, distance(ia, texture2D(id, w + d).rgb))); }
    float tinta = max(li * .62, smoothstep(.35, .9, ln) * .5) * (.65 + .5 * ns(G * 90.));
    c = mix(c, c * vec3(.3, .2, .14), clamp(tinta, 0., 1.) * (1. - seco));
    c += (h(G * vec2(1920., 1080.)) - .5) * .022;
    gl_FragColor = vec4(c, 1.);
  }` });

window.listo = (async () => {
  const alternativas = q.has('alternativas');
  if (alternativas) document.fonts.add(await new FontFace('Tiza', 'url(/tiza.ttf)').load());
  const renglones = alternativas ? [['Mr Jones 20/11', '(Ramos Mejía)', true], ['Sesión en vivo', 'ver en YouTube'], ['26/12 Show', 'en Salas Abraxas']] : [];
  const noche = q.has('noche');
  const todo = crearEscena({ renglones, noche, moviles: !q.has('fijo'), logo: await cargar('/public/habitacion/mandarina.webp'), fotitos: Object.fromEntries(await Promise.all(FOTOS.map(async ({ id }) => [id, await cargar(`/public/fotos/${id}.webp`)]))), tapas: { departamento: await textura('/public/tapas/65Oy2PHwUzD1SxcI7D9ode.jpg') } });
  const { e, globo, etiqueta, pizarra, pantalla, gui } = todo;
  const mover = iluminar(e, noche, todo, q.has('claro')); mover(); e.updateMatrixWorld(true);
  const crudo = rt(THREE.HalfFloatType); crudo.samples = 4;
  const suma = rt(THREE.FloatType), revelado = rt(THREE.UnsignedByteType), tn = rt(THREE.UnsignedByteType), tid = rt(THREE.UnsignedByteType);
  tid.texture.minFilter = tid.texture.magFilter = THREE.NearestFilter;
  r.getContext().getExtension('EXT_float_blend');

  const plano = (cual, destino) => {
    const antes = new Map(); r.shadowMap.autoUpdate = false; const normal = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
    const parejo = new THREE.MeshBasicMaterial({ color: '#8080ff', side: THREE.DoubleSide });
    const normalAtras = new THREE.MeshNormalMaterial({ side: THREE.BackSide });
    const blanco = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide }), negro = new THREE.MeshBasicMaterial({ color: '#000', side: THREE.DoubleSide });
    const de = (o) => { for (let p = o; p; p = p.parent) if (p.name === cual) return true; return false; };
    const profundidad = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float d; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); d = -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying float d; void main(){ gl_FragColor = vec4(d, d, d, 1.); }' });
    const liso = (m) => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, ...(m.emissiveMap ? { map: m.emissiveMap } : m.emissiveIntensity > 1 ? { color: m.emissive } : { color: m.color, map: m.map }) });
    const invisible = new THREE.MeshBasicMaterial({ visible: false }); let n = 1;
    e.traverse((o) => { if (!o.isMesh) return; antes.set(o, o.material); if (o.userData.sinTinta && (cual === 'id' || cual === 'normal')) { o.material = invisible; return; }
      // El vidrio marca su silueta sin tapar lo que tiene adentro.
      if (o.userData.contorno && (cual === 'id' || cual === 'normal')) { o.material = cual === 'normal' ? normalAtras : new THREE.MeshBasicMaterial({ color: ((n++ * 2654435761) >>> 0) & 0xffffff, side: THREE.BackSide }); return; }
      if (cual === 'normal' && o.userData.siluetaSola && !fras) { o.material = parejo; return; }
      if (cual === 'normal') o.material = normal;
      else if (cual === 'z') o.material = profundidad;
      else if (cual === 'color') o.material = Array.isArray(o.material) ? o.material.map(liso) : liso(o.material);
      else if (cual === 'id') o.material = new THREE.MeshBasicMaterial({ color: ((n++ * 2654435761) >>> 0) & 0xffffff, side: THREE.DoubleSide });
      else o.material = de(o) ? blanco : negro; });
    r.setRenderTarget(destino); r.render(e, cam); antes.forEach((m, o) => (o.material = m));
  };
  window.ciudad = () => ciudad.toDataURL('image/png');
  window.mascara = (cual) => { plano(cual, null); return r.domElement.toDataURL('image/png'); };

  window.revelar = async (ms, total) => {
    const t0 = performance.now(), gl = r.getContext(), px = new Uint8Array(4); let i = 0;
    r.setRenderTarget(suma); r.setClearColor(0, 1); r.clear();
    for (; i < total && performance.now() - t0 < ms; i++) {
      mover(); encuadrar(Math.random() - 0.5, Math.random() - 0.5); r.shadowMap.autoUpdate = true;
      r.setRenderTarget(crudo); r.render(e, cam);
      sumar.uniforms.t.value = crudo.texture; pasada(sumar, suma, false);
      volumen && volumen.sumar();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); // espera a la GPU
      if (i % 8 === 0) await new Promise((ok) => setTimeout(ok));
    }
    encuadrar();
    revelar.uniforms.t.value = suma.texture; revelar.uniforms.exp.value /= i; pasada(revelar, revelado); revelar.uniforms.exp.value *= i;
    plano('normal', tn); plano('id', tid);
    Object.assign(ilustrar.uniforms.t, { value: revelado.texture }); ilustrar.uniforms.n.value = tn.texture; ilustrar.uniforms.id.value = tid.texture;
    pasada(ilustrar, null);
    hechas = i;
    return { pasadas: i, url: r.domElement.toDataURL('image/png') };
  };

  /** Mide la luz (con sus sombras) en una grilla de puntos: cada píxel del atlas es un papelito blanco puesto en ese lugar del cuarto. */
  const volumen = q.has('volumen') && (() => {
    const [nx, ny, nz] = LUZ.n, aw = nx * nz, ah = ny * 6, pos = [], nor = [], clip = [], idx = [];
    const medio = (i, k) => (LUZ.max[k] - LUZ.min[k]) / (LUZ.n[k] - 1) / 2 * i;
    for (let f = 0; f < 6; f++) for (let k = 0; k < nz; k++) {
      const n = [0, 0, 0]; n[f >> 1] = f % 2 ? -1 : 1; const b = pos.length / 3, z = LUZ.min[2] + ((LUZ.max[2] - LUZ.min[2]) * k) / (nz - 1);
      for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        pos.push(i ? LUZ.max[0] + medio(1, 0) : LUZ.min[0] - medio(1, 0), j ? LUZ.max[1] + medio(1, 1) : LUZ.min[1] - medio(1, 1), z); nor.push(...n);
        clip.push(((k + i) * nx / aw) * 2 - 1, ((f + j) * ny / ah) * 2 - 1);
      }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('clip', new THREE.Float32BufferAttribute(clip, 2)); g.setIndex(idx);
    const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 1, side: THREE.FrontSide });
    m.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec2 clip;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position = vec4(clip, 0., 1.);'); };
    const malla = new THREE.Mesh(g, m); malla.frustumCulled = false; malla.receiveShadow = true; malla.layers.set(5); malla.name = 'volumen'; e.add(malla); malla.updateMatrixWorld();
    e.traverse((o) => { if (o.isLight) o.layers.enable(5); });
    const ojo = cam.clone(); ojo.layers.set(5);
    const chico = (tipo) => new THREE.WebGLRenderTarget(aw, ah, { type: tipo, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    const una = chico(THREE.HalfFloatType), total = chico(THREE.FloatType); r.setRenderTarget(total); r.setClearColor(0, 1); r.clear();
    return {
      sumar() { r.shadowMap.autoUpdate = false; r.setRenderTarget(una); r.render(e, ojo); sumarLuz.uniforms.t.value = una.texture; pasada(sumarLuz, total, false); },
      leer(n) {
        const f = new Float32Array(aw * ah * 4), b = new Uint8ClampedArray(aw * ah * 4).fill(255); r.readRenderTargetPixels(total, 0, 0, aw, ah, f);
        for (let i = 0; i < aw * ah; i++) for (let c = 0; c < 3; c++) b[i * 4 + c] = 255 * Math.min(1, f[i * 4 + c] / n / LUZ.tope) ** (1 / 2.2);
        return aPng(b, aw, ah);
      },
    };
  })();
  const sumarLuz = sumar.clone();
  const aPng = (datos, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(datos, w, h), 0, 0); return c.toDataURL('image/png'); };
  window.luz = () => volumen.leer(hechas);
  window.profundidad = (w, h) => {
    const d = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), f = new Float32Array(w * h * 4), b = new Uint8ClampedArray(w * h * 4).fill(255);
    plano('z', d); r.readRenderTargetPixels(d, 0, 0, w, h, f);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = f[((h - 1 - y) * w + x) * 4] || 30, n = Math.round(8191 * Math.min(1, Math.max(0, (1 / v - PROF.min) / (PROF.max - PROF.min)))), i = (y * w + x) * 4;
      b[i] = n >> 5; b[i + 1] = (n & 31) * 8; b[i + 2] = 0;
    }
    return aPng(b, w, h);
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

  const proyectar = (o, x = 0, y = 0, z = 0) => { cam.clearViewOffset(); const p = new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld).project(cam); encuadrar(); return [((p.x + 1) / 2) * 100, ((1 - p.y) / 2) * 100].map((n) => +n.toFixed(3)); };
  const esquinas = (o, x, y) => [[-x, y], [x, y], [x, -y], [-x, -y]].map((p) => proyectar(o, ...p));
  return {
    etiqueta: { centro: proyectar(etiqueta), u: proyectar(etiqueta, 0.052, 0), v: proyectar(etiqueta, 0, 0.052) }, globo: proyectar(globo), globoBorde: proyectar(globo, 0.135),
    pizarra: esquinas(pizarra, 0.49, 0.41), pantalla: esquinas(pantalla, 0.15, 0.118), cuerdas: [0, 1, 2, 3, 4, 5].map((i) => [proyectar(gui, (i - 2.5) * 0.0082, 0.49, 0.1115), proyectar(gui, (i - 2.5) * 0.0082, -0.2, 0.1115)]),
  };
})();

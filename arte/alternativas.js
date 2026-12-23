/**
 * Otras estéticas para la misma habitación. Cada una redibuja la escena a partir de sus capas:
 * color plano (alb), luz recibida (luz), normales (n), objetos (id) y profundidad (z).
 */
const COMUN = `
  uniform sampler2D lit, alb, n, id, z; uniform vec2 res; uniform float k; varying vec2 v;
  float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ return ns(p)*.55 + ns(p*2.1+7.)*.3 + ns(p*4.3+13.)*.15; }
  float lum(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
  vec3 sat(vec3 c, float s){ return mix(vec3(lum(c)), c, s); }
  vec3 color(vec2 p){ return pow(clamp(texture2D(alb, p).rgb, 0., 1.), vec3(1./2.2)); }
  float luzEn(vec2 p){ return lum(texture2D(lit, p).rgb * k) / max(lum(texture2D(alb, p).rgb), .012); }
  float luz(vec2 p, float r){ float a = 0., b = 0.; for (int i=0;i<13;i++){ float t = float(i)*2.4, q = sqrt(float(i)/13.)*r; vec2 w = p + vec2(cos(t),sin(t))*q/res; a += lum(texture2D(lit, w).rgb*k); b += lum(texture2D(alb, w).rgb); } return min(a/max(b,.15), 3.); }
  float enPizarra(vec2 p){ return step(.528,p.x)*step(p.x,.685)*step(.61,p.y)*step(p.y,.843); }
  vec3 suave(vec2 p, float r){ vec3 s = vec3(0.); for (int i=0;i<13;i++){ float a = float(i)*2.4, q = sqrt(float(i)/13.)*r; s += color(p + vec2(cos(a),sin(a))*q/res); } return s/13.; }
  // x: cambio de objeto, y: salto de profundidad, z: pliegue
  vec3 borde(vec2 p, float r){
    vec3 i0 = texture2D(id,p).rgb, n0 = texture2D(n,p).rgb; float z0 = texture2D(z,p).r; vec3 o = vec3(0.);
    for (int j=0;j<8;j++){ float a = float(j)*.7854; vec2 q = p + vec2(cos(a),sin(a))*r/res;
      o.x = max(o.x, step(.004, distance(i0, texture2D(id,q).rgb)));
      o.y = max(o.y, smoothstep(.03, .09, abs(z0 - texture2D(z,q).r)));
      o.z = max(o.z, smoothstep(.45, .9, distance(n0, texture2D(n,q).rgb))); }
    return o; }
  float lampara(vec2 p){ return length((p - vec2(.698,.514)) * vec2(1.778,1.)); }
`;

export const ALTERNATIVAS = {
  // Celuloide: dos tonos netos, sombra violácea, línea fina y limpia.
  '1-anime-lofi-90s': `
    void main(){
      vec3 c = sat(suave(v, 1.5), 1.12);
      float l = luz(v, 9.);
      float claro = max(smoothstep(.50, .56, l), enPizarra(v)), brillo = smoothstep(1.25, 1.4, l);
      vec3 s = c * vec3(.60,.43,.54) + vec3(.04,.02,.06);
      vec3 m = c * vec3(1.02,.90,.78) + vec3(.03,.012,.03);
      vec3 o = mix(s, m, claro); o = mix(o, min(c * vec3(1.22,1.06,.82) + .05, 1.), brillo);
      vec3 b = borde(v, 1.25);
      o = mix(o, vec3(.15,.065,.12), max(b.x*.55, max(b.y*.92, b.z*.4)));
      float d = lampara(v);
      o += vec3(1.,.62,.3) * (.42*exp(-d*7.) + .14*exp(-d*2.2));
      o = mix(o, o*vec3(.72,.66,.95), smoothstep(.55,1.25,d)*.55);
      o += (h(v*res) - .5)*.02;
      gl_FragColor = vec4(o, 1.);
    }`,

  // Hoja de cuaderno pintada con lápices: el blanco del papel se ve entre los trazos.
  '2-lapiz-y-crayon': `
    float trazo(vec2 p, float a, float w, float semilla){ vec2 q = mat2(cos(a),-sin(a),sin(a),cos(a))*p; q.y += (ns(q*vec2(.008,.03)+semilla)-.5)*22.; float f = ns(vec2(q.x*.012, q.y/w)+semilla); return f*.62 + ns(p*.55)*.38; }
    float contorno(vec2 p, float s){ vec2 w = p + (vec2(ns(p*70.+s), ns(p*70.+s+31.))-.5)*9./res; vec3 b = borde(w, 1.7); return max(b.x*.62, max(b.y, b.z*.5)); }
    void main(){
      vec2 p = v*res;
      vec3 papel = vec3(.955,.915,.82) - (fb(p*.35)-.5)*.05;
      float r = fract((1.-v.y)*27.); papel = mix(papel, vec3(.58,.68,.72), smoothstep(.955,.985,r)*.45);
      vec2 w = v + (vec2(ns(v*38.), ns(v*38.+9.))-.5)*7./res;
      vec3 i = texture2D(id, w).rgb; float a = .5 + (h(i.rg*7.+.13)-.5)*1.1;
      vec3 c = sat(suave(w, 2.), 1.5); c = pow(c, vec3(.82)); float l = luz(w, 8.);
      vec3 cera = clamp(c*mix(.78, 1.12, smoothstep(.2,1.1,l)), 0., 1.);
      float osc = 1. - lum(cera);
      float t = trazo(p, a, 5.2, i.r*40.), t2 = trazo(p, a+1.15, 6.5, i.g*40.+5.);
      float carga = max(mix(.62, .97, osc), enPizarra(v)*1.12);
      vec3 o = mix(papel, papel*mix(cera, vec3(1.), .04), smoothstep(1.-carga-.16, 1.-carga+.2, t));
      float sombra = 1.-smoothstep(.25,.85,l);
      o = mix(o, o*(cera*.55+vec3(.08,.05,.12)), smoothstep(.44,.66,t2)*sombra*.7*(1.-enPizarra(v)));
      float g = .55 + .6*ns(p*.42);
      float tinta = max(contorno(v, 0.), contorno(v + vec2(2.6,-1.8)/res, 60.)*.7)*clamp(g,0.,1.);
      o = mix(o, vec3(.11,.065,.05), clamp(tinta,0.,1.)*.93);
      float d = lampara(v); vec2 q = (v-vec2(.698,.514))*vec2(1.778,1.); float an = atan(q.y,q.x);
      o = mix(o, o*vec3(1.,.86,.36), smoothstep(.55,.62,ns(vec2(an*17., d*7.)))*smoothstep(.36,.09,d)*step(.062,d)*.75);
      float m = min(min(v.x,1.-v.x)*res.x, min(v.y,1.-v.y)*res.y); 
      o = mix(papel, o, smoothstep(14., 24., m + (ns(p*.045)-.5)*22. + (ns(p*.3)-.5)*12.));
      gl_FragColor = vec4(o, 1.);
    }`,

  // Aguadas con pigmento que se junta en los bordes y se escapa de la línea.
  '3-acuarela-y-tinta': `
    void main(){
      vec2 p = v*res;
      float grano = fb(p*.28);
      vec3 papel = vec3(.985,.965,.915) - (grano-.5)*.045;
      vec2 corre = (vec2(fb(v*13.), fb(v*13.+50.))-.5)*26./res + (vec2(ns(v*90.), ns(v*90.+8.))-.5)*5./res; corre *= 1. - .85*enPizarra(v);
      vec2 w = v + corre;
      vec3 c = pow(sat(suave(w, mix(4., 1.2, enPizarra(v))), 1.35), vec3(.8)); float l = luz(w, 16.);
      vec3 luzC = mix(vec3(.66,.58,.70), vec3(1.08,1.02,.92), smoothstep(.12,.85,l));
      vec3 pig = clamp(c*luzC, .02, 1.);
      float agua = fb(v*vec2(16.,9.)*1.3 + 3.);
      float dens = mix(.42, 1.0, agua) * mix(.9, 1.12, grano);
      vec3 b1 = borde(w, 4.5), b2 = borde(w, 9.);
      dens += max(b1.y, b1.x*.55)*.28 + b2.y*.1;
      vec3 o = papel * pow(pig, vec3(dens*.86));
      float flor = smoothstep(.60,.66,fb(v*vec2(9.,5.)+21.)) - smoothstep(.67,.78,fb(v*vec2(9.,5.)+21.));
      o *= 1. - flor*.07;
      vec2 t = v + (vec2(ns(v*120.), ns(v*120.+40.))-.5)*4./res;
      vec3 b = borde(t, 1.15); float pluma = .35 + .85*ns(v*vec2(70.,55.));
      o = mix(o, vec3(.17,.11,.10), clamp(max(b.y, max(b.x*.5, b.z*.35))*pluma, 0., .9));
      o = mix(o, papel, .62*exp(-pow(lampara(v)*7.5, 2.)));
      vec2 e = min(v, 1.-v)*res; float m = min(e.x, e.y) + (fb(v*vec2(22.,13.))-.5)*52. + (ns(v*150.)-.5)*10.;
      float dentro = smoothstep(26., 31., m); 
      o = mix(papel, o*(1. - (smoothstep(26.,31.,m)-smoothstep(31.,46.,m))*.2), dentro);
      gl_FragColor = vec4(o, 1.);
    }`,

  // Serigrafía: seis tintas planas, trama de puntos y registro corrido.
  '5-afiche-serigrafiado-70s': `
    vec3 tinta(int i){ return i==0?vec3(.945,.87,.70): i==1?vec3(.905,.66,.20): i==2?vec3(.86,.38,.12): i==3?vec3(.44,.44,.19): i==4?vec3(.60,.17,.10): vec3(.17,.085,.06); }
    int cual(vec2 p){
      vec3 c = sat(suave(p, mix(3.2, 1., enPizarra(p))), 1.3); float l = luz(p, 14.);
      c = pow(c, vec3(.78)) * mix(.82, 1.12, smoothstep(.2,.8,l)); c = clamp(c*vec3(1.12,1.,.72), 0., 1.);
      int m = 0; float d = 9.;
      for (int i=0;i<6;i++){ vec3 q = (c - tinta(i))*vec3(1.,1.15,.8); float e = dot(q,q); if (e<d){ d=e; m=i; } }
      return m; }
    float punto(vec2 p, float a, float t){ vec2 q = mat2(cos(a),-sin(a),sin(a),cos(a))*p/7.5; return length(fract(q)-.5) < t ? 1. : 0.; }
    void main(){
      vec2 p = v*res; vec2 w = v + (vec2(ns(v*160.), ns(v*160.+5.))-.5)*2./res;
      vec3 papel = tinta(0) - (fb(p*.3)-.5)*.035; vec3 o = papel;
      vec2 off[6]; off[0]=vec2(0); off[1]=vec2(3.5,-2.); off[2]=vec2(-3.,2.5); off[3]=vec2(2.5,3.); off[4]=vec2(-2.5,-3.); off[5]=vec2(0);
      for (int i=1;i<6;i++){
        if (cual(w + off[i]*(1.-enPizarra(w))/res) != i) continue;
        float gasto = smoothstep(.16,.24, ns(p*.33+float(i)*30.)*.55 + ns(p*.045+float(i)*9.)*.45);
        o = mix(o, i==5 ? tinta(5) : tinta(i)*mix(vec3(1.), o/papel, .35), gasto*.97); }
      float l = luz(w, 12.); o = mix(o, tinta(5), punto(p, .55, .46*(1.-smoothstep(.16,.62,l)))*.9);
      vec3 b = borde(w, 1.6); o = mix(o, tinta(5), b.y*.9);
      vec2 e = min(v,1.-v)*res; o = min(e.x,e.y) < 42. + (ns(v*90.)-.5)*3. ? papel : o;
      gl_FragColor = vec4(o, 1.);
    }`,
};
export const cabecera = COMUN;

/** Capa previa del pixel art: color iluminado y contorno, ya en baja resolución. */
export const BASE_PIXEL = `
  void main(){
    vec3 c = vec3(0.); for (int i=0;i<3;i++) for (int j=0;j<3;j++) c += color(v + (vec2(i,j)-1.)*.3/res); c = sat(c/9., 1.25);
    float l = 0.; for (int i=0;i<3;i++) for (int j=0;j<3;j++) l += min(luzEn(v + (vec2(i,j)-1.)*1.2/res), 2.); l /= 9.;
    vec3 o = c * mix(vec3(.42,.34,.46), vec3(1.12,1.,.84), smoothstep(.1,1.05,l));
    o += vec3(.5,.28,.08)*exp(-lampara(v)*6.5);
    // El cielo es oscuro y poco saturado: sin este empujón la paleta lo lleva al verde.
    vec2 c0 = step(vec2(.148,.53), v)*step(v, vec2(.335,.86)); o = mix(o, o*vec3(.7,.8,1.5)+vec3(0.,.01,.06), c0.x*c0.y*step(c.r, c.b*1.25));
    vec3 b = borde(v, .8);
    gl_FragColor = vec4(o, 1. - max(b.y, 0.)*.5);
  }`;

const PALETA = ['#140c10','#26141a','#3b1f1c','#552b1f','#753a22','#96502a','#b86c33','#d38f45','#e6b362','#f5d68c','#fff2c4','#7a1f1c','#a8321f','#d3541f','#ee8030','#2a2e1c','#434a24','#66702f','#8f9a48','#141b2c','#1f2c42','#30435a','#4a5a62','#8a7450','#b89c68']
  .map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Letras de 3×5: cada número es una fila de 3 bits.
const LETRAS = { M: [5,7,7,5,5], R: [6,5,6,5,5], J: [1,1,1,5,2], O: [2,5,5,5,2], N: [6,5,5,5,5], E: [7,4,6,4,7], S: [3,4,2,1,6], I: [7,2,2,2,7], V: [5,5,5,5,2], H: [5,5,7,5,5], W: [5,5,7,7,5], A: [2,5,7,5,5], B: [6,5,6,5,6], X: [5,5,2,5,5], L: [4,4,4,4,7], 0: [7,5,5,5,7], 1: [2,6,2,2,7], 2: [6,1,2,4,7], 6: [3,4,7,5,7], '/': [1,1,2,4,4], ' ': [0,0,0,0,0] };

/** Paleta fija con tramado, contornos de un píxel y texto del pizarrón punto por punto. */
export function pixelar(datos, w, h, escala) {
  const chico = document.createElement('canvas'); chico.width = w; chico.height = h;
  const g = chico.getContext('2d'), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((h - 1 - y) * w + x) * 4, t = (y * w + x) * 4;
    const d = (BAYER[(y % 4) * 4 + (x % 4)] / 16 - 0.5) * 20, k = datos[s + 3] / 255;
    let mejor = PALETA[0], min = 1e9;
    for (const c of PALETA) {
      const e = 0.9 * (datos[s] * k + d - c[0]) ** 2 + 1.3 * (datos[s + 1] * k + d - c[1]) ** 2 + 0.7 * (datos[s + 2] * k + d - c[2]) ** 2;
      if (e < min) { min = e; mejor = c; }
    }
    img.data.set([...mejor, 255], t);
  }
  g.putImageData(img, 0, 0);
  const escribir = (txt, x, y, c) => { g.fillStyle = c; for (const l of txt) { LETRAS[l].forEach((f, j) => { for (let i = 0; i < 3; i++) if (f & (4 >> i)) g.fillRect(x + i, y + j, 1, 1); }); x += 4; } };
  g.fillStyle = '#2a2e1c'; g.fillRect(254, 43, 75, 62);
  escribir('20/11 MR JONES', 263, 51, '#8a7450'); g.fillStyle = '#b89c68'; g.fillRect(261, 53, 59, 1);
  escribir('SESION EN VIVO', 263, 68, '#fff2c4'); escribir('26/12 SHOW', 263, 85, '#fff2c4'); escribir('ABRAXAS', 291, 93, '#ee8030');
  const grande = document.createElement('canvas'); grande.width = w * escala; grande.height = h * escala;
  const G = grande.getContext('2d'); G.imageSmoothingEnabled = false; G.drawImage(chico, 0, 0, grande.width, grande.height);
  return grande.toDataURL('image/png');
}

import * as THREE from 'three';
import { azar, elegir, fbm, lienzo, ruido } from './util.js';

export const P = {
  crema: '#d8bd86', ocre: '#c08a3a', oxido: '#a8491f', terracota: '#8a3d20', bordo: '#5e1f1a',
  oliva: '#5c5a28', salvia: '#8d9a63', marron: '#4a2a17', oscuro: '#24140b', mandarina: '#e07a1a',
};

function manchar(g, w, h, a, escala = 0.01) {
  const d = g.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = 1 + (fbm(x * escala, y * escala, 3) + (Math.random() - 0.5) * 0.25) * a;
    const i = (y * w + x) * 4;
    d.data[i] *= n; d.data[i + 1] *= n; d.data[i + 2] *= n;
  }
  g.putImageData(d, 0, 0);
}

export const madera = (claro, oscuro, { tablas = 0, seed = 1 } = {}) => lienzo(1024, 1024, (g, w, h) => {
  const a = new THREE.Color(claro), b = new THREE.Color(oscuro), c = new THREE.Color();
  const d = g.createImageData(w, h);
  a.convertLinearToSRGB(); b.convertLinearToSRGB();
  for (let y = 0; y < h; y++) {
    const t = tablas ? Math.floor((y / h) * tablas) : 0;
    const tono = tablas ? ruido(t * 7.3, seed) * 0.22 : 0;
    const borde = tablas ? Math.min((y / h * tablas) % 1, 1 - (y / h * tablas) % 1) : 1;
    for (let x = 0; x < w; x++) {
      const veta = fbm(x * 0.004 + t * 13, y * 0.07 + fbm(x * 0.006, y * 0.01, seed) * 2.5, seed);
      let k = 0.45 + veta * 0.55 + tono;
      if (borde < 0.025) k = 1.6;
      const corte = tablas && Math.abs(((x / w + ruido(t * 3.1, 9) * 0.5 + 1) % 0.5) - 0.25) < 0.0015;
      if (corte) k = 1.5;
      c.copy(a).lerp(b, Math.min(1.5, Math.max(0, k)));
      const i = (y * w + x) * 4;
      d.data[i] = c.r * 255; d.data[i + 1] = c.g * 255; d.data[i + 2] = c.b * 255; d.data[i + 3] = 255;
    }
  }
  g.putImageData(d, 0, 0);
});

export const pared = () => lienzo(1024, 1024, (g, w, h) => {
  g.fillStyle = '#cdae74'; g.fillRect(0, 0, w, h); manchar(g, w, h, 0.16, 0.006);
});

/** Cuadraditos de crochet, como la camisa de la sesión. */
export const crochet = () => lienzo(2048, 1536, (g, w, h) => {
  const n = 10, t = w / n;
  g.fillStyle = '#d9c193'; g.fillRect(0, 0, w, h);
  const paletas = [['#a8431f', '#e2c890', '#5a5a2c', '#7a2219'], ['#5f6231', '#e2c890', '#b5541f', '#c98a2e'], ['#7a2219', '#dcb86d', '#a8431f', '#4e5a34'], ['#c98a2e', '#e8d3a0', '#7a2219', '#a8431f']];
  for (let y = 0; y < h / t; y++) for (let x = 0; x < n; x++) {
    const p = paletas[(x * 3 + y * 5 + (x * y) % 2) % 4];
    [0.86, 0.66, 0.46, 0.25].forEach((k, i) => {
      g.fillStyle = p[i];
      g.beginPath(); g.roundRect((x + 0.5 - k / 2) * t, (y + 0.5 - k / 2) * t, k * t, k * t, t * 0.07); g.fill();
      g.strokeStyle = 'rgba(40,18,8,.28)'; g.lineWidth = 4; g.setLineDash([8, 9]); g.stroke(); g.setLineDash([]);
    });
  }
  manchar(g, w, h, 0.25, 0.03);
});

export const alfombra = () => lienzo(2048, 1344, (g, w, h) => {
  const marco = (m, c) => { g.fillStyle = c; g.fillRect(m, m, w - 2 * m, h - 2 * m); };
  marco(0, '#c39a5c'); marco(26, '#5b1d18'); marco(64, '#b98948'); marco(80, '#7c2c1c'); marco(196, '#c39a5c'); marco(210, '#3f2114'); marco(236, '#6d231b');
  const flor = (x, y, r, a, b) => {
    for (let k = 0; k < 8; k++) {
      g.save(); g.translate(x, y); g.rotate((k * Math.PI) / 4);
      g.fillStyle = k % 2 ? a : b; g.beginPath(); g.ellipse(0, -r * 0.6, r * 0.2, r * 0.42, 0, 0, 7); g.fill(); g.restore();
    }
    g.fillStyle = a; g.beginPath(); g.arc(x, y, r * 0.2, 0, 7); g.fill();
  };
  for (let i = 0; i <= 17; i++) for (const y of [138, h - 138]) flor(138 + (i * (w - 276)) / 17, y, 46, '#d3ab66', '#b5562a');
  for (let i = 1; i < 10; i++) for (const x of [138, w - 138]) flor(x, 138 + (i * (h - 276)) / 10, 46, '#d3ab66', '#b5562a');
  for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) flor(330 + i * 139 + (j % 2) * 40, 320 + j * 141, 34, '#a87a3c', '#8f3d22');
  g.save(); g.translate(w / 2, h / 2);
  [[560, 330, '#c39a5c'], [540, 312, '#43301a'], [470, 262, '#9c4522'], [380, 200, '#c39a5c'], [362, 186, '#5b1d18']].forEach(([a, b, c]) => {
    g.fillStyle = c; g.beginPath();
    for (let t = 0; t <= 200; t++) { const q = (t / 200) * 2 * Math.PI, k = 1 + 0.07 * Math.cos(q * 12); g.lineTo(a * k * Math.cos(q), b * k * Math.sin(q)); }
    g.fill();
  });
  g.restore();
  flor(w / 2, h / 2, 170, '#d3ab66', '#b5562a');
  manchar(g, w, h, 0.42, 0.012);
});

/** Homenaje dibujado de cero: cuatro siluetas cruzando una senda peatonal. */
export const beatles = () => lienzo(1024, 1024, (g, w, h) => {
  const c = g.createLinearGradient(0, 0, 0, 560); c.addColorStop(0, '#e0a53e'); c.addColorStop(1, '#efd08b');
  g.fillStyle = c; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c8571f'; g.beginPath(); g.arc(512, 440, 190, 0, 7); g.fill();
  g.fillStyle = '#6b6a30'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(i < 8 ? i * 38 : 740 + (i - 8) * 42, 520 - Math.abs(ruido(i, 4)) * 170 - (i < 8 ? (8 - i) * 14 : (i - 8) * 14), 92, 0, 7); g.fill(); }
  g.fillStyle = '#4b3420'; g.fillRect(0, 590, w, 434);
  g.fillStyle = '#ecd7a4';
  for (let i = -1; i < 8; i++) { g.beginPath(); g.moveTo(i * 150 + 40, 690); g.lineTo(i * 150 + 118, 690); g.lineTo(i * 170 + 70, 850); g.lineTo(i * 170 - 34, 850); g.fill(); }
  const traje = ['#f0e2bd', '#2b1a12', '#7a2219', '#4e5a34'];
  const pelo = ['#5a3218', '#1f120b', '#2b170d', '#3b2111'];
  traje.forEach((t, i) => {
    const x = 190 + i * 215, y = 330;
    g.strokeStyle = t; g.lineCap = 'round'; g.lineJoin = 'round';
    g.lineWidth = 34; g.beginPath(); g.moveTo(x, y + 230); g.lineTo(x - 52, y + 330); g.lineTo(x - 82, y + 424); g.moveTo(x, y + 230); g.lineTo(x + 38, y + 330); g.lineTo(x + 62, y + 424); g.stroke();
    g.lineWidth = 24; g.beginPath(); g.moveTo(x - 20, y + 110); g.lineTo(x + 46, y + 176); g.lineTo(x + 62, y + 238); g.moveTo(x + 14, y + 110); g.lineTo(x - 50, y + 176); g.lineTo(x - 70, y + 230); g.stroke();
    g.fillStyle = t; g.beginPath(); g.roundRect(x - 42, y + 82, 84, 172, 26); g.fill();
    g.fillStyle = '#d9a066'; g.beginPath(); g.ellipse(x + 4, y + 42, 30, 37, 0, 0, 7); g.fill();
    g.fillStyle = pelo[i]; g.beginPath(); g.ellipse(x - 4, y + 26, 41, 36, 0, 0, 7); g.fill(); g.fillRect(x - 44, y + 24, 34, 44);
  });
  g.fillStyle = '#efd9a5'; g.textAlign = 'center'; g.font = '700 108px "Bodoni 72 Smallcaps","Didot",Georgia,serif'; g.fillText('THE BEATLES', 512, 960);
  manchar(g, w, h, 0.14, 0.02);
});

/** La ciudad como datos, para pintarla en vivo a cualquier hora: r cuál de las tres filas de edificios es, g el tono de la ventana, b su número al azar. */
export const ciudad = typeof document === 'undefined' ? null : document.createElement('canvas');

export const ventana = () => lienzo(1536, 1715, (g, w, h) => {
  const c = g.createLinearGradient(0, 0, 0, h);
  c.addColorStop(0, '#1b2a33'); c.addColorStop(0.45, '#54483f'); c.addColorStop(0.72, '#b5642c'); c.addColorStop(1, '#e09a45');
  g.fillStyle = c; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f3dca4'; for (let i = 0; i < 90; i++) { g.globalAlpha = azar(0.3, 0.9); g.fillRect(azar(w), azar(760), 4, 4); } g.globalAlpha = 1;
  // La luna, arriba a la izquierda, con su resplandor: de ahí viene el rayo que entra al cuarto.
  const [lx, ly] = [262, 188], halo = g.createRadialGradient(lx + 40, ly + 15, 0, lx + 40, ly + 15, 330);
  halo.addColorStop(0, 'rgba(190,212,245,.3)'); halo.addColorStop(0.35, 'rgba(175,200,238,.15)'); halo.addColorStop(0.7, 'rgba(165,192,232,.04)'); halo.addColorStop(1, 'rgba(160,190,230,0)');
  g.fillStyle = halo; g.fillRect(0, 0, 620, 540);
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(lx + 14, ly + 6, 88, -1.613, 2.54); g.arc(lx - 24, ly - 13, 77, 2.035, -1.109, true); g.fill();
  ciudad.width = w; ciudad.height = h; const d = ciudad.getContext('2d'); d.fillStyle = '#000'; d.fillRect(0, 0, w, h); let fila = 0;
  for (const [base, col, luz] of [[960, '#6b4632', 0.14], [1090, '#4a2e22', 0.24], [1240, '#2a1a16', 0.34]]) {
    const tono = ++fila * 85;
    for (let x = -20; x < w;) {
      const bw = azar(80, 170), by = base - azar(20, 260);
      d.fillStyle = `rgb(${tono},0,0)`; d.fillRect(x, by, bw, h);
      g.fillStyle = col; g.fillRect(x, by, bw, h);
      if (azar() < 0.4) { g.fillRect(x + bw * 0.3, by - 40, 44, 40); g.fillRect(x + bw * 0.3 + 6, by - 52, 32, 12); d.fillRect(x + bw * 0.3, by - 40, 44, 40); d.fillRect(x + bw * 0.3 + 6, by - 52, 32, 12); }
      for (let wy = by + 24; wy < h; wy += 42) for (let wx = x + 16; wx < x + bw - 22; wx += 34) if (azar() < luz) { const c = elegir(['#ffc35c', '#ffdf96', '#e98c33']); g.fillStyle = c; g.fillRect(wx, wy, 15, 21); d.fillStyle = `rgb(${tono},${{ '#e98c33': 95, '#ffc35c': 175, '#ffdf96': 255 }[c]},${Math.floor(((Math.sin(wx * 12.9898 + wy * 78.233) * 43758.5453) % 1 + 1) % 1 * 255)})`; d.fillRect(Math.round(wx), Math.round(wy), 15, 21); }
      x += bw + azar(0, 14);
    }
  }
});

/** Pantalla de la tele: el logo en transmisión, con líneas de barrido. */
export const tele = (img) => lienzo(640, 512, (g, w, h) => {
  const c = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 400); c.addColorStop(0, '#f0d9a0'); c.addColorStop(0.6, '#c9a566'); c.addColorStop(1, '#5b4a30');
  g.fillStyle = c; g.fillRect(0, 0, w, h);
  ['#a8431f', '#d07a26', '#dfb04a', '#6f7a34', '#3f5a50'].forEach((k, i) => { g.fillStyle = k; g.fillRect(0, h * 0.7 + i * 17, w, 17); });
  g.drawImage(img, 130, 60, 380, 246);
  g.fillStyle = 'rgba(30,14,6,.16)'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2.5);
});
/** Una hoja escrita a mano. Con `desde` queda lugar arriba para un título que se escribe en la web (TituloCuaderno.tsx). */
export const papel = (seed, titulo = '', desde = 142) => lienzo(512, 724, (g, w, h) => {
  g.fillStyle = seed % 3 ? '#ecdcb4' : '#e6cf9c'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(96,110,100,.4)'; g.lineWidth = 2;
  for (let y = 110; y < h; y += 38) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = 'rgba(178,60,30,.5)'; g.beginPath(); g.moveTo(74, 0); g.lineTo(74, h); g.stroke();
  g.fillStyle = '#33190d'; g.font = '700 50px "Bradley Hand",cursive'; g.fillText(titulo, 92, 88);
  g.strokeStyle = '#3d2415'; g.lineWidth = 3.4; g.lineCap = 'round';
  let k = seed * 31;
  for (let y = desde, fila = 0; y < h - 40; y += 38, fila++) {
    if (fila % 5 === 4) continue;
    const fin = 250 + (ruido(fila * 3.7, seed) + 1) * 105;
    for (let x = 92; x < fin;) {
      const largo = 26 + (ruido(k++, 5) + 1) * 28;
      g.beginPath();
      for (let q = 0; q <= largo; q += 3) g.lineTo(x + q, y - 7 + Math.sin(q * 0.75 + k) * 5.5 * (0.5 + Math.abs(ruido(q * 0.2, k))));
      g.stroke(); x += largo + 15;
    }
    if ((fila * 7 + seed) % 11 === 3) { g.beginPath(); g.moveTo(88, y - 8); g.lineTo(fin, y - 4); g.stroke(); }
  }
});

export const logo = (img) => lienzo(700, 520, (g, w, h) => {
  g.fillStyle = '#e9d7ab'; g.fillRect(0, 0, w, h); g.drawImage(img, 70, 78, 560, 362); manchar(g, w, h, 0.08, 0.02);
});

/** Un cuadrado de una foto. */
export const recorte = (img, x, y, l) => lienzo(300, 300, (g, w, h) => g.drawImage(img, x, y, l, l, 0, 0, w, h));

/** Pizarra con restos de tiza borrada. Lo escrito va en HTML, encima (src/data/pizarron.ts). */
export const pizarra = (renglones = []) => lienzo(1024, 860, (g, w, h) => {
  g.fillStyle = '#2b3126'; g.fillRect(0, 0, w, h);
  g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = azar(w), y = azar(h), l = azar(120, 380);
    g.strokeStyle = `rgba(226,214,180,${azar(0.008, 0.03)})`; g.lineWidth = azar(30, 80);
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - azar(60), x + l, y + azar(-30, 30)); g.stroke();
  }
  manchar(g, w, h, 0.22, 0.012);
  // Solo para las imágenes estáticas: en la web el texto es HTML.
  renglones.forEach(([texto, detalle, tachado], i) => {
    const y = 185 + i * 265;
    g.font = '150px Tiza'; g.fillStyle = tachado ? '#a9a48e' : '#f3ead2'; g.fillText(texto, 70, y);
    g.font = '104px Tiza'; g.fillStyle = tachado ? '#ab8450' : '#f0b469'; g.fillText(detalle, 74, y + 105);
    if (tachado) { g.strokeStyle = '#d8cfb4'; g.lineWidth = 11; for (const [dy, l] of [[-45, 780], [72, 560]]) { g.beginPath(); g.moveTo(50, y + dy + 8); g.quadraticCurveTo(l / 2, y + dy - 12, l, y + dy - 6); g.stroke(); } }
  });
});

export const tela = (color, a = 0.3) => lienzo(512, 512, (g, w, h) => {
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 4) { g.fillStyle = `rgba(20,8,0,${0.05 + 0.08 * Math.random()})`; g.fillRect(i, 0, 2, h); g.fillRect(0, i, w, 2); }
  manchar(g, w, h, a, 0.02);
});

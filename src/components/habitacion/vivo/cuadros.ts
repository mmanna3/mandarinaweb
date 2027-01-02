import * as THREE from "three";
import { BEATLES } from "./medidas.js";
import { pintar } from "./piezas";
import { crearMaterial, type Uniformes } from "./sombreado";

type G = CanvasRenderingContext2D;
/** Lo que dura, en segundos, y cuántas veces por segundo cambia el dibujo. */
export const DURA_CUADROS = 13;
const RITMO = 12, LADO = 512;
const limitar = (x: number) => Math.min(1, Math.max(0, x)), tramo = (t: number, a: number, b: number) => { const k = limitar((t - a) / (b - a)); return k * k * (3 - 2 * k); };

/** El cuadro de Los Beatles que pinta `arte/texturas.js`, a la mitad, con cada uno donde anda. Se van por la derecha, cruza una gata y vuelven por la izquierda a su lugar. */
function beatles(g: G, t: number) {
  g.setTransform(LADO / 1024, 0, 0, LADO / 1024, 0, 0);
  const c = g.createLinearGradient(0, 0, 0, 560); c.addColorStop(0, "#e0a53e"); c.addColorStop(1, "#efd08b");
  g.fillStyle = c; g.fillRect(0, 0, 1024, 1024);
  const redondo = (x: number, y: number, a: number, b = a) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  g.fillStyle = "#c8571f"; redondo(512, 440, 190);
  g.fillStyle = "#6b6a30"; for (let i = 0; i < 16; i++) redondo(i < 8 ? i * 38 : 740 + (i - 8) * 42, 520 - (i < 8 ? (8 - i) * 14 : (i - 8) * 14) - 20 - 62 * Math.abs(Math.sin(i * 2.3 + 0.6)), 92);
  g.fillStyle = "#4b3420"; g.fillRect(0, 590, 1024, 434);
  g.fillStyle = "#ecd7a4";
  for (let i = -1; i < 8; i++) { g.beginPath(); for (const [x, y] of [[i * 150 + 40, 690], [i * 150 + 118, 690], [i * 170 + 70, 850], [i * 170 - 34, 850]]) g.lineTo(x, y); g.fill(); }
  g.lineCap = g.lineJoin = "round";
  const linea = (ancho: number, ps: number[][]) => { g.lineWidth = ancho; g.beginPath(); for (const [x, y] of ps) g.lineTo(x, y); g.stroke(); };
  { // La gata, blanca y negra, sin apuro.
    const k = (t - 4.3) / 3.6, x = -140 + k * 1300, p = Math.sin(t * 9) * 16;
    if (k > 0 && k < 1) {
      g.strokeStyle = g.fillStyle = "#1f120b"; redondo(x, 742, 74, 34);
      linea(15, [[x - 66, 735], [x - 112, 700], [x - 118, 640 + p * 0.4]]);
      for (const [a, s] of [[-50, 1], [-34, -1], [40, -1], [54, 1]]) linea(17, [[x + a, 752], [x + a + p * s, 812]]);
      redondo(x + 82, 706, 33, 29); for (const s of [0, 30]) { g.beginPath(); for (const [a, b] of [[58 + s, 690], [64 + s, 656], [82 + s, 684]]) g.lineTo(x + a, b); g.fill(); }
      g.fillStyle = "#f0e2bd"; redondo(x + 96, 718, 15, 12); redondo(x + 44, 758, 26, 15);
    }
  }
  ["#f0e2bd", "#2b1a12", "#7a2219", "#4e5a34"].forEach((traje, i) => {
    // Se van los cuatro a la vez, y vuelven en el mismo orden. Quietos, están como en el cuadro: a mitad de un paso.
    const sale = t < 6.4, k = sale ? limitar((t - 0.5) / 4.6) : limitar((t - 7) / 4.9), casa = 190 + i * 215, x = sale ? casa + k * k * (3 - 2 * k) * 1000 + k * 60 : casa - (1 - k) ** 1.6 * 1130, anda = sale ? tramo(t, 0.5, 0.9) : 1 - tramo(t, 11.3, 11.9);
    if (x < -120 || x > 1144) return;
    const a = anda * (t * 7.5 + i * 0.5), s = Math.cos(a), y = 330 - Math.abs(Math.sin(a)) * 9;
    const pierna = (r: number, atras: number) => [[x, y + 230], [x + (r < 0 ? 52 : 38) * r - 6 * atras, y + 330 - 8 * atras], [x + (r < 0 ? 82 : 62) * r - 26 * atras, y + 424 - 20 * atras]], levanta = Math.max(0, Math.sin(a));
    g.strokeStyle = traje; linea(34, pierna(-s, levanta)); linea(34, pierna(s, Math.max(0, -Math.sin(a))));
    linea(24, [[x - 20, y + 110], [x + 46 * s, y + 176], [x + 62 * s, y + 238]]); linea(24, [[x + 14, y + 110], [x - 50 * s, y + 176], [x - 70 * s, y + 230]]);
    g.fillStyle = traje; g.beginPath(); g.roundRect(x - 42, y + 82, 84, 172, 26); g.fill();
    g.fillStyle = "#d9a066"; redondo(x + 4, y + 42, 30, 37);
    g.fillStyle = ["#5a3218", "#1f120b", "#2b170d", "#3b2111"][i]; redondo(x - 4, y + 26, 41, 36); g.fillRect(x - 44, y + 24, 34, 44);
  });
  g.fillStyle = "#efd9a5"; g.textAlign = "center"; g.font = '700 108px "Bodoni 72 Smallcaps","Didot",Georgia,serif'; g.fillText("THE BEATLES", 512, 960);
  g.fillStyle = "rgba(128, 92, 52, .14)"; g.fillRect(0, 0, 1024, 1024); // el papel viejo
}

/** La lengua de la mandarina del portarretrato, arriba de su dibujo. La saca, la mueve y la guarda, dos veces. */
function lengua(g: G, t: number) {
  const l = Math.max(tramo(t, 1.2, 1.7) * (1 - tramo(t, 5.2, 5.6)), tramo(t, 7.6, 7.9) * (1 - tramo(t, 11.4, 11.9)));
  if (l < 0.02) return;
  const x = 382, y = 308, L = 128 * l, m = Math.sin(t * 7) * 13 * l;
  g.beginPath(); g.moveTo(x - 31, y); g.bezierCurveTo(x - 36 + m * 0.3, y + L * 0.7, x - 34 + m, y + L, x + m, y + L); g.bezierCurveTo(x + 36 + m, y + L, x + 37 + m * 0.3, y + L * 0.7, x + 32, y); g.closePath();
  g.fillStyle = "#e0584a"; g.fill(); g.strokeStyle = "#2a130d"; g.lineWidth = 7; g.lineJoin = "round"; g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(x, y + 6); g.quadraticCurveTo(x + m * 0.3, y + L * 0.4, x + m * 0.7, y + L * 0.66); g.stroke();
}

/** Después de fumar, los cuadros se mueven un rato. Mientras no pasa nada, no ocupa memoria. */
export function crearCuadros(u: Uniformes, id: number, retrato: { value: THREE.Texture | null }, calmo: boolean) {
  const mat = crearMaterial(u, id, {}), malla = new THREE.Mesh(pintar(new THREE.PlaneGeometry(BEATLES.lado, BEATLES.lado), "#fff", 0), mat.solido), siempre = retrato.value;
  malla.position.set(BEATLES.x, BEATLES.y, BEATLES.z); malla.rotation.z = BEATLES.giro; malla.visible = false;
  let t = -1, turno = -1, dibujo: HTMLImageElement | null = null, telas: { g: G; tex: THREE.CanvasTexture }[] = [];
  const tela = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; return { g: c.getContext("2d")!, tex }; };
  const pintarlos = () => {
    beatles(telas[0].g, t);
    const g = telas[1].g; g.fillStyle = "#e9d7ab"; g.fillRect(0, 0, 700, 520); g.drawImage(dibujo!, 70, 78, 560, 362); lengua(g, t);
    for (const x of telas) x.tex.needsUpdate = true;
  };
  const dejar = () => { t = turno = -1; malla.visible = false; retrato.value = siempre; mat.propios.mapa.value = null; mat.propios.conMapa.value = 0; for (const x of telas) { x.tex.dispose(); x.g.canvas.width = 0; } telas = []; dibujo = null; };
  return {
    malla, mat, dejar,
    andan: () => t >= 0,
    async empezar() {
      if (calmo || t >= 0 || dibujo) return;
      const i = (dibujo = new Image()); i.src = "/habitacion/mandarina.webp";
      try { await i.decode(); } catch { dibujo = null; return; }
      if (dibujo !== i) return;
      t = 0; telas = [tela(LADO, LADO), tela(700, 520)];
      pintarlos();
      mat.propios.mapa.value = telas[0].tex; mat.propios.conMapa.value = 1; retrato.value = telas[1].tex; malla.visible = true;
    },
    paso(dt: number) {
      if (t < 0) return;
      t += dt;
      if (t >= DURA_CUADROS) return dejar();
      if (Math.floor(t * RITMO) !== turno) { turno = Math.floor(t * RITMO); pintarlos(); }
    },
  };
}

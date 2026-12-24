// Los pliegues de un papel que fue bollo (public/habitacion/arrugas.webp): se va doblando por líneas al azar y cada
// cara queda con su inclinación. En blanco no cambia nada; en gris, sombra (va encima de la hoja, multiplicando).
import { join } from 'node:path';
import sharp from 'sharp';
const W = 1200, H = 900; let semilla = 23;
const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
// Celdas de Voronoi en tres tamaños: las grandes son los dobleces, las chicas el arrugado.
const capas = [[26, 1], [110, 0.55], [420, 0.24]].map(([n, peso]) => ({ peso, p: Array.from({ length: n }, () => { const a = azar() * 6.283, i = 0.35 + azar() * 0.65; return [azar() * W, azar() * H, Math.cos(a) * i, Math.sin(a) * i]; }) }));
const o = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  let luz = 0, linea = 0;
  for (const { peso, p } of capas) {
    let a = 1e9, b = 1e9, c = p[0];
    for (const q of p) { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < a) { b = a; a = d; c = q; } else if (d < b) b = d; }
    const borde = Math.sqrt(b) - Math.sqrt(a), dx = (x - c[0]) / 130, dy = (y - c[1]) / 130;
    luz += peso * (c[2] * -0.6 + c[3] * -0.8 + (dx * c[3] - dy * c[2]) * 0.3); // cada cara, apenas curva
    linea += peso * Math.exp(-borde / 2.2) * (0.35 + 0.65 * Math.abs(c[2]));
  }
  // Las sombras tiran a marrón.
  const s = 1 - Math.max(0, Math.min(1, (214 + luz * 62 - linea * 74) / 255)), i = (y * W + x) * 3;
  o[i] = 255 * (1 - s * 0.8); o[i + 1] = 255 * (1 - s * 1.02); o[i + 2] = 255 * Math.max(0, 1 - s * 1.35);
}
await sharp(o, { raw: { width: W, height: H, channels: 3 } }).blur(0.8).webp({ quality: 72 }).toFile(join(import.meta.dirname, '../public/habitacion/arrugas.webp'));

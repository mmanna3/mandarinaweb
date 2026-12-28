// Recorta la frutilla de la tapa de "Temporada de frutillas" para la lluvia de la ventana. Uso: node arte/frutilla.mjs
import sharp from 'sharp';

const TAPA = new URL('../public/tapas/5zxkJoPKTywGGFTNOFM5Ej.jpg', import.meta.url).pathname, SALE = new URL('../public/habitacion/frutilla.webp', import.meta.url).pathname;
const [x, y, L] = [196, 243, 240]; // el cuadrado donde está
const { data } = await sharp(TAPA).extract({ left: x, top: y, width: L, height: L }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const sale = Buffer.alloc(L * L * 4), borde = (v) => { const k = Math.min(1, Math.max(0, (125 - v) / 75)); return k * k * (3 - 2 * k); };
// La frutilla es roja y bordó, sin nada de verde ni azul; el cielo y la hamaca son rosados.
for (let i = 0; i < L * L; i++) {
  const [r, g, b] = data.subarray(i * 3, i * 3 + 3), a = borde((g + b) / 2);
  sale.set([Math.min(255, r), Math.round(g * a * 0.3), Math.round(b * a * 0.3), Math.round(a * 255)], i * 4);
}
await sharp(sale, { raw: { width: L, height: L, channels: 4 } }).resize(192, 192).webp({ quality: 86, alphaQuality: 90 }).toFile(SALE);

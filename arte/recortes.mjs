// Lo que se ilumina al señalarlo, recortado de la imagen de día con su silueta. Correrlo si se rehace el fondo. Uso: node arte/recortes.mjs
import sharp from 'sharp';

const DE = (n) => new URL(`../public/habitacion/${n}.webp`, import.meta.url).pathname, SILUETA = (n) => new URL(`./siluetas/${n}.webp`, import.meta.url).pathname, [W, H] = [2560, 1440];
/** Izquierda, arriba, ancho y alto, en % del cuarto: los mismos que en habitacion.css. */
const PARTES = { discoteca: [47.5, 46, 12, 9.5], letras: [33, 85, 38.5, 13.5], tele: [8.2, 60, 14, 37], cenicero: [66.33, 79.76, 2.92, 2.76] };
for (const [n, [x, y, w, h]] of Object.entries(PARTES)) {
  const c = { left: Math.round(x * W / 100), top: Math.round(y * H / 100), width: Math.round(w * W / 100), height: Math.round(h * H / 100) };
  const color = await sharp(DE('dia')).extract(c).removeAlpha().raw().toBuffer(), sale = Buffer.alloc(c.width * c.height * 4, 255);
  const alfa = n === 'cenicero' ? null : await sharp(await sharp(SILUETA(n)).resize(W, H, { fit: 'fill' }).ensureAlpha().extractChannel(3).png().toBuffer()).extract(c).extractChannel(0).raw().toBuffer();
  for (let i = 0; i < c.width * c.height; i++) { color.copy(sale, i * 4, i * 3, i * 3 + 3); if (alfa) sale[i * 4 + 3] = alfa[i]; }
  await sharp(sale, { raw: { width: c.width, height: c.height, channels: 4 } }).webp({ quality: 84, alphaQuality: 90 }).toFile(DE(`recorte-${n}`));
}

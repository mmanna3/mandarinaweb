// Dibuja la tapa del libro de escritos (public/libros/escritos.webp): la tela verde del lomo con la mandarina.
import { join } from 'node:path';
import sharp from 'sharp';
const W = 440, H = 678, raiz = join(import.meta.dirname, '../public');
const fondo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<filter id="t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .5" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .05  0 0 0 0 .1  0 0 0 0 .06  0 .9 0 0 -.28"/></filter>
<linearGradient id="g"><stop offset="0" stop-color="#0c1c15" stop-opacity=".75"/><stop offset=".07" stop-color="#0c1c15" stop-opacity=".1"/><stop offset=".1" stop-color="#0c1c15" stop-opacity=".45"/><stop offset=".14" stop-opacity="0"/></linearGradient>
<rect width="100%" height="100%" fill="#23483a"/><rect width="100%" height="100%" filter="url(#t)"/><rect width="100%" height="100%" fill="url(#g)"/>
<rect x="66" y="30" width="${W - 96}" height="${H - 60}" fill="none" stroke="#dba94e" stroke-width="3"/><rect x="74" y="38" width="${W - 112}" height="${H - 76}" fill="none" stroke="#dba94e" stroke-width="1"/></svg>`);
const cara = await sharp(join(raiz, 'habitacion/mandarina.webp')).resize({ width: 250 }).toBuffer({ resolveWithObject: true });
await sharp(fondo).composite([{ input: cara.data, left: Math.round(66 + (W - 96 - 250) / 2), top: Math.round((H - cara.info.height) / 2) }]).webp({ quality: 86 }).toFile(join(raiz, 'libros/escritos.webp'));

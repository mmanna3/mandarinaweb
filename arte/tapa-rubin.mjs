// Dibuja la tapa de "The Creative Act" (public/libros/rubin.webp): tela gris, el círculo con el punto y el título arriba a la derecha.
import { join } from 'node:path';
import sharp from 'sharp';
const W = 440, H = 666, titulo = ['The', 'Creative', 'Act:', 'A', 'Way', 'of', 'Being'];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<filter id="t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".55 .9" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .21  0 0 0 0 .24  0 1 0 0 -.36"/></filter>
<rect width="100%" height="100%" fill="#b1b5b9"/><rect width="100%" height="100%" filter="url(#t)"/>
<circle cx="221" cy="333" r="169" fill="none" stroke="#1f1e1c" stroke-width="16"/><circle cx="221" cy="333" r="24" fill="#1f1e1c"/>
<g fill="#1f1e1c" font-family="Georgia, serif" font-weight="700" font-size="17.5">${titulo.map((x, i) => `<text x="403" y="${48 + i * 16.6}" text-anchor="end">${x}</text>`).join('')}<text transform="translate(391 535) rotate(90)">Rick Rubin</text></g></svg>`;
await sharp(Buffer.from(svg)).webp({ quality: 88 }).toFile(join(import.meta.dirname, '../public/libros/rubin.webp'));

// La hoja de los escritos (public/habitacion/papel.webp): papel viejo, con fibras, manchas y bordes tostados.
import { join } from 'node:path';
import sharp from 'sharp';
const W = 900, H = 1100;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035 .6" numOctaves="3" seed="8"/><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .27  0 0 0 0 .1  0 0 1.1 0 -.46"/></filter>
<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006" numOctaves="4" seed="21"/><feColorMatrix values="0 0 0 0 .62  0 0 0 0 .4  0 0 0 0 .14  1.5 0 0 0 -.62"/></filter>
<filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="3" seed="3"/><feDisplacementMap in="SourceGraphic" scale="70"/><feGaussianBlur stdDeviation="26"/></filter>
<rect width="100%" height="100%" fill="#eedfb8"/><rect width="100%" height="100%" filter="url(#n)" opacity=".5"/><rect width="100%" height="100%" filter="url(#f)" opacity=".34"/>
<rect x="-20" y="-20" width="${W + 40}" height="${H + 40}" fill="none" stroke="#a8742f" stroke-width="70" opacity=".5" filter="url(#b)"/></svg>`;
await sharp(Buffer.from(svg)).webp({ quality: 74 }).toFile(join(import.meta.dirname, '../public/habitacion/papel.webp'));

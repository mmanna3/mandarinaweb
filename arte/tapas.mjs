// Las tapas en chico, para verlas todas juntas en el celular: abiertas a su tamaño, las catorce son 23 MB. Correrlo al sumar un disco. Uso: node arte/tapas.mjs
import { mkdirSync, readdirSync } from 'node:fs';
import sharp from 'sharp';

const DE = new URL('../public/tapas/', import.meta.url).pathname;
mkdirSync(`${DE}chicas`, { recursive: true });
for (const f of readdirSync(DE).filter((f) => f.endsWith('.jpg'))) await sharp(DE + f).resize(360, 360).webp({ quality: 82 }).toFile(`${DE}chicas/${f.replace('.jpg', '.webp')}`);

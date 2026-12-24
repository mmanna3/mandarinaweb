// Saca la foto que se ve mientras carga lo interactivo (public/habitacion/habitacion.webp). Necesita `npm run dev` corriendo en la carpeta de arriba.
import { join } from 'node:path';
import sharp from 'sharp';
import { abrir } from './probar.mjs';

const { nav, pag, esperar } = await abrir({ ancho: 1280, alto: 720, dpr: 2 });
await pag.addStyleTag({ content: '.redes,.pizarron,.etiqueta,.brillo-lampara,.vapor,.repisa,.teclas,.humo,.brasa,.motas,.tele__brillo,.cuerdas,.objeto,.resalte,.papelito,astro-dev-toolbar{display:none!important}' });
await esperar(300);
await sharp(await pag.screenshot()).webp({ quality: 84 }).toFile(join(import.meta.dirname, '../public/habitacion/habitacion.webp'));
await nav.close();

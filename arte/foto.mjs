// Saca la foto que se ve mientras carga lo interactivo (public/habitacion/habitacion.webp) y la que aparece
// al compartir el link (public/compartir.jpg). Necesita `npm run dev` corriendo en la carpeta de arriba.
import { join } from 'node:path';
import sharp from 'sharp';
import { abrir } from './probar.mjs';

const { nav, pag, esperar } = await abrir({ ancho: 1280, alto: 720, dpr: 2 });
await pag.addStyleTag({ content: '.redes,.pizarron,.brillo-lampara,.vapor,.teclas,.humo,.brasa,.motas,.tele__brillo,.cuerdas,.objeto,.resalte,.papelito,.gajos,.silencio,astro-dev-toolbar{display:none!important}' });
const sinTitulo = await pag.addStyleTag({ content: '.titulo-cuaderno{display:none!important}' }); // ese se escribe en la web, según lo que suene
await esperar(300);
await sharp(await pag.screenshot()).webp({ quality: 84 }).toFile(join(import.meta.dirname, '../public/habitacion/habitacion.webp'));
await sinTitulo.evaluate((e) => e.remove());
// La de compartir no lleva fechas, que quedan viejas: en el pizarrón va el nombre.
await pag.evaluate(() => {
  const p = document.querySelector('.pizarron'); p.style.cssText = 'display:flex!important;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:0';
  p.innerHTML = ['Mandarina', 'Extrema'].map((x) => `<li><span class="tiza"><span class="tiza__texto" style="font-size:1.5em">${x}</span></span></li>`).join('');
  p.style.setProperty('display', 'flex', 'important');
});
await esperar(200);
await sharp(await pag.screenshot({ clip: { x: 0, y: 48, width: 1280, height: 672 } })).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(join(import.meta.dirname, '../public/compartir.jpg'));
await nav.close();

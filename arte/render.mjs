// Uso: node render.mjs [--capa dia|noche|claro|detalle-dia|detalle-noche|detalle-claro|frascos|tocadiscos|cielo] [--boceto [--noche|--claro]] [--alternativas] [--ancho 2560] [--muestras 400] [--salida carpeta]
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, normalize } from 'node:path';
import { build } from 'esbuild';
import puppeteer from 'puppeteer-core';
import { FRASCOS } from '../src/components/habitacion/vivo/medidas.js';
import sharp from 'sharp'; // viene con Astro, en la carpeta de arriba

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
// --alternativas genera las otras estéticas en arte/alternativas, sin tocar la imagen de la web.
const alternativas = process.argv.includes('--alternativas');
const boceto = process.argv.includes('--boceto');
const raiz = normalize(join(import.meta.dirname, '..'));
const salida = arg('salida', join(import.meta.dirname, 'salida'));
const ancho = +arg('ancho', boceto ? 1600 : alternativas ? 1920 : 2560), muestras = +arg('muestras', boceto ? 48 : 400), segundos = +arg('segundos', 55);
await mkdir(salida, { recursive: true });

const { outputFiles } = await build({ entryPoints: [join(import.meta.dirname, 'principal.js')], bundle: true, alias: { three: join(import.meta.dirname, 'node_modules/three') }, format: 'esm', write: false, logLevel: 'error' });
let tiza;
if (alternativas) {
  const css = await (await fetch('https://fonts.googleapis.com/css2?family=Covered+By+Your+Grace')).text();
  tiza = Buffer.from(await (await fetch(css.match(/url\((.+?)\)/)[1])).arrayBuffer());
}
const srv = createServer(async (q, s) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p === '/') return s.setHeader('content-type', 'text/html').end('<!doctype html><body style="margin:0"><script type="module" src="/app.js"></script>');
  if (p === '/app.js') return s.setHeader('content-type', 'text/javascript').end(outputFiles[0].contents);
  if (p === '/tiza.ttf') return s.end(tiza);
  if (!normalize(p).startsWith('/public/')) return s.writeHead(404).end();
  try { s.end(await readFile(join(raiz, normalize(p)))); } catch { s.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => srv.once('listening', ok));

const nav = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'], protocolTimeout: 600000 });
const url = (extra = '') => `http://127.0.0.1:${srv.address().port}/?w=${ancho}&exp=${arg('exp', '1')}${extra}`;
const abrir = async (extra) => {
  const pag = await nav.newPage();
  pag.on('console', (m) => ['error', 'warn'].includes(m.type()) && !/404/.test(m.text()) && console.log('[pág]', m.text().slice(0, 400)));
  pag.on('pageerror', (x) => console.log('[error]', x.stack ?? x.message));
  await pag.goto(url(extra));
  return { pag, puntos: await pag.evaluate(() => window.listo) };
};
const aBuffer = (u) => Buffer.from(u.split(',')[1], 'base64');
const revelar = async (pag) => { const x = await pag.evaluate((ms, m) => window.revelar(ms, m), segundos * 1000, muestras); console.log(`${x.pasadas} pasadas`); return aBuffer(x.url); };
/** Con --capa se rehace una sola, para probar rápido. */
const toca = ([, n], detalle) => [n, undefined].includes(arg('capa')?.replace('detalle-', '')) && (!arg('capa') || arg('capa').startsWith('detalle-') === detalle);
/** Con la lámpara prendida, apagada de noche y apagada de día. */
const CAPAS = [['', 'dia'], ['&noche', 'noche'], ['&noche&claro', 'claro']];
const web = join(raiz, 'public/habitacion');
try {
  if (boceto || alternativas) {
    const { pag, puntos } = await abrir(`${alternativas ? '&alternativas' : ''}${process.argv.includes('--noche') ? '&noche' : ''}${process.argv.includes('--claro') ? '&noche&claro' : ''}`);
    await writeFile(join(salida, 'puntos.json'), JSON.stringify(puntos));
    await writeFile(join(salida, 'habitacion.png'), await revelar(pag));
    if (alternativas) {
      const dir = join(import.meta.dirname, 'alternativas'); await mkdir(dir, { recursive: true });
      for (const n of await pag.evaluate(() => window.alternativas)) await sharp(aBuffer(await pag.evaluate((x) => window.alternativa(x), n))).webp(n.includes('pixel') ? { lossless: true } : { quality: 88 }).toFile(join(dir, `${n}.webp`));
    }
  } else {
    // Las capas de la web, sin lo que se mueve: con luz y de noche, enteras y con el detalle de la biblioteca.
    await mkdir(web, { recursive: true });
    const exacto = (u, n) => sharp(aBuffer(u)).removeAlpha().webp({ lossless: true, effort: 5 }).toFile(join(web, `${n}.webp`));
    await Promise.all(CAPAS.filter((c) => toca(c, false)).map(async ([k, n]) => {
      const { pag, puntos } = await abrir(`&fijo&volumen${k}`);
      await sharp(await revelar(pag)).webp({ quality: 84 }).toFile(join(web, `${n}.webp`));
      await exacto(await pag.evaluate(() => window.luz()), `luz-${n}`);
      if (k) return pag.close();
      await writeFile(join(salida, 'puntos.json'), JSON.stringify(puntos));
      await exacto(await pag.evaluate(() => window.profundidad(1920, 1080)), 'prof');
      for (const m of [['discoteca', 'discoteca'], ['hojas', 'letras'], ['tele', 'tele']]) {
        // Blanco → opaco: la silueta con la que arte/recortes.mjs recorta ese objeto, para iluminarlo.
        const { data, info } = await sharp(aBuffer(await pag.evaluate((x) => window.mascara(x), m[0]))).resize(1280).blur(0.6).greyscale().raw().toBuffer({ resolveWithObject: true });
        const canales = data.length / (info.width * info.height), rgba = Buffer.alloc(info.width * info.height * 4, 255);
        for (let i = 0; i < info.width * info.height; i++) rgba[i * 4 + 3] = data[i * canales];
        await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 70 }).toFile(new URL(`./siluetas/${m[1]}.webp`, import.meta.url).pathname);
      }
      await pag.close();
    }));
    await Promise.all(CAPAS.filter((c) => toca(c, true)).map(async ([k, n]) => {
      const { pag } = await abrir(`&fijo&detalle${k}`);
      await sharp(await revelar(pag)).webp({ quality: 80 }).toFile(join(web, `detalle-${n}.webp`));
      if (!k) await exacto(await pag.evaluate(() => { const c = document.querySelector('canvas'); return window.profundidad(c.width, c.height); }), 'detalle-prof');
      await pag.close();
    }));
    // El cielo se pinta en vivo: por dónde se ve, y la ciudad que tiene abajo.
    if (['cielo', undefined].includes(arg('capa'))) {
      const { pag } = await abrir('&fijo');
      await sharp(aBuffer(await pag.evaluate(() => window.mascara('cielo')))).greyscale().webp({ lossless: true, effort: 5 }).toFile(join(web, 'mascara-cielo.webp'));
      await exacto(await pag.evaluate(() => window.ciudad()), 'ciudad');
      await pag.close();
    }
    if (['tocadiscos', undefined].includes(arg('capa'))) await Promise.all(CAPAS.map(async ([k, n]) => {
      const { pag } = await abrir(`&fijo&tocadiscos${k}`);
      await sharp(await revelar(pag)).webp({ quality: 78 }).toFile(join(web, `tocadiscos-${n}.webp`));
      await pag.close();
    }));
    if (['frascos', 'claro', undefined].includes(arg('capa'))) await Promise.all(FRASCOS.flatMap(({ cepa }) => CAPAS.filter(([, n]) => arg('capa') !== 'claro' || n === 'claro').map(async ([k, n]) => {
      const { pag } = await abrir(`&fijo&frasco=${cepa}${k}`);
      await sharp(await revelar(pag)).webp({ quality: 82 }).toFile(join(web, `frasco-${cepa}-${n}.webp`));
      await pag.close();
    })));
  }
} finally { await nav.close(); srv.close(); }

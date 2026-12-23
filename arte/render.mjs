// Uso: node render.mjs [--boceto] [--alternativas] [--ancho 2560] [--muestras 400] [--salida carpeta]
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, normalize } from 'node:path';
import { build } from 'esbuild';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp'; // viene con Astro, en la carpeta de arriba

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
// --alternativas genera las otras estéticas en arte/alternativas, sin tocar la imagen de la web.
const alternativas = process.argv.includes('--alternativas');
const boceto = process.argv.includes('--boceto');
const raiz = normalize(join(import.meta.dirname, '..'));
const salida = arg('salida', join(import.meta.dirname, 'salida'));
const ancho = +arg('ancho', boceto ? 1600 : alternativas ? 1920 : 2560), muestras = +arg('muestras', boceto ? 48 : 400), segundos = +arg('segundos', 55);
await mkdir(salida, { recursive: true });

const { outputFiles } = await build({ entryPoints: [join(import.meta.dirname, 'principal.js')], bundle: true, format: 'esm', write: false, logLevel: 'error' });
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
try {
  const pag = await nav.newPage();
  pag.on('console', (m) => ['error', 'warn'].includes(m.type()) && console.log('[pág]', m.text().slice(0, 400)));
  pag.on('pageerror', (x) => console.log('[error]', x.stack ?? x.message));
  await pag.goto(`http://127.0.0.1:${srv.address().port}/?w=${ancho}&exp=${arg('exp', '1')}${alternativas ? '&alternativas' : ''}`);
  const guardar = async (n, url) => writeFile(join(salida, `${n}.png`), Buffer.from(url.split(',')[1], 'base64'));
  const puntos = await pag.evaluate(() => window.listo);
  await writeFile(join(salida, 'puntos.json'), JSON.stringify(puntos, null, 2));
  for (const n of ['discoteca', 'hojas']) await guardar(n, await pag.evaluate((x) => window.mascara(x), n));
  const t = Date.now();
  const { pasadas, url } = await pag.evaluate((ms, m) => window.revelar(ms, m), segundos * 1000, muestras);
  await guardar('habitacion', url);
  console.log(`${pasadas} pasadas en ${((Date.now() - t) / 1000).toFixed(0)} s`);
  if (alternativas) {
    const dir = join(import.meta.dirname, 'alternativas'); await mkdir(dir, { recursive: true });
    for (const n of await pag.evaluate(() => window.alternativas)) {
      const png = Buffer.from((await pag.evaluate((x) => window.alternativa(x), n)).split(',')[1], 'base64');
      await sharp(png).webp(n.includes('pixel') ? { lossless: true } : { quality: 88 }).toFile(join(dir, `${n}.webp`));
      console.log(n);
    }
  }
} finally { await nav.close(); srv.close(); }

if (!boceto && !alternativas) {
  const web = join(raiz, 'public/habitacion'), png = (n) => join(salida, `${n}.png`);
  await mkdir(web, { recursive: true });
  await sharp(png('habitacion')).webp({ quality: 84 }).toFile(join(web, 'habitacion.webp'));
  for (const n of ['discoteca', 'hojas']) {
    // Blanco → opaco: queda como máscara CSS para iluminar solo ese objeto.
    const { data, info } = await sharp(png(n)).resize(1280).blur(0.6).greyscale().raw().toBuffer({ resolveWithObject: true });
    const canales = data.length / (info.width * info.height), rgba = Buffer.alloc(info.width * info.height * 4, 255);
    for (let i = 0; i < info.width * info.height; i++) rgba[i * 4 + 3] = data[i * canales];
    await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 70 }).toFile(join(web, `mascara-${n}.webp`));
  }
}

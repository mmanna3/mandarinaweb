// Banco de pruebas: abre la web en Chrome, deja jugar con el mouse y saca capturas.
import puppeteer from 'puppeteer-core';
export async function abrir({ ancho = 1440, alto = 810, dpr = 1, url = 'http://localhost:4321/' } = {}) {
  const nav = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const pag = await nav.newPage(); await pag.setViewport({ width: ancho, height: alto, deviceScaleFactor: dpr });
  pag.on('pageerror', (e) => console.log('[error]', e.message)); pag.on('console', (m) => ['error', 'warn'].includes(m.type()) && console.log('[consola]', m.text().slice(0, 600)));
  // A veces Chrome tarda en irse: no se lo espera más de un segundo.
  const cerrar = nav.close.bind(nav); nav.close = () => Promise.race([cerrar(), new Promise((r) => setTimeout(r, 1000))]).then(() => { nav.process()?.kill('SIGKILL'); process.exit(0); });
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  await pag.goto(url, { waitUntil: 'load' }); await pag.waitForSelector('.esta-vivo', { timeout: 20000 }); await esperar(1900);
  const mirar = () => pag.evaluate(() => window.cuarto.mirar());
  const arrastrar = async (a, b, { pasos = 14, pausa = 16, soltar = true, quieto = 350 } = {}) => { await pag.mouse.move(...a); await pag.mouse.down(); for (let i = 1; i <= pasos; i++) { await pag.mouse.move(a[0] + ((b[0] - a[0]) * i) / pasos, a[1] + ((b[1] - a[1]) * i) / pasos); await esperar(pausa); } await esperar(quieto); if (soltar) await pag.mouse.up(); };
  return { nav, pag, esperar, mirar, arrastrar };
}

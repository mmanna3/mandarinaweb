/**
 * Mide cuánto trabajan la placa de video y el procesador con la página abierta: es lo que gasta batería.
 *
 *   npm run consumo                 la copia de npm run preview -- --port 4322
 *   npm run consumo -- URL          otra dirección, por ejemplo la publicada
 *   npm run consumo -- URL compu    como en una computadora, en lugar de un celular
 *
 * Solo en una Mac: lee de macOS el tiempo de placa de cada programa. Los números sirven para comparar versiones entre sí en la misma máquina,
 * no para saber cuánto dura la batería de un teléfono.
 */
import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";

const [url = "http://localhost:4322", donde = "celu"] = process.argv.slice(2), celu = donde !== "compu", SEGUNDOS = 6;
const servidor = await chromium.launchServer({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"] });
const navegador = await chromium.connect(servidor.wsEndpoint());
const pagina = await navegador.newPage(celu ? { viewport: { width: 390, height: 760 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 810 }, deviceScaleFactor: 2 });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms)), raiz = servidor.process().pid;

/** Los procesos de este Chrome, con su tiempo de procesador en segundos. */
const procesos = () => {
  const filas = execFileSync("ps", ["-axo", "pid=,ppid=,time="], { encoding: "utf8" }).trim().split("\n").map((l) => l.trim().split(/\s+/));
  const mios = new Set([raiz]);
  for (let antes = 0; antes !== mios.size;) { antes = mios.size; for (const [p, pp] of filas) if (mios.has(+pp)) mios.add(+p); }
  return { mios, cpu: filas.filter(([p]) => mios.has(+p)).reduce((s, [, , t]) => s + t.split(":").reduce((n, x) => n * 60 + +x, 0), 0) };
};
/** Segundos de placa que usaron esos procesos. */
const placa = (mios) => {
  let suma = 0, es = false;
  for (const l of execFileSync("ioreg", ["-r", "-c", "AGXDeviceUserClient", "-l"], { encoding: "utf8", maxBuffer: 1 << 28 }).split("\n")) {
    const usos = l.includes('"AppUsage"') ? [...l.matchAll(/"accumulatedGPUTime"=(\d+)/g)].reduce((s, m) => s + +m[1], 0) : 0, quien = l.match(/"IOUserClientCreator" = "pid (\d+)/);
    if (l.includes("+-o ")) { if (es) suma += pend; es = false; pend = 0; }
    if (usos) pend += usos;
    if (quien) es = mios.has(+quien[1]);
  }
  return (suma + (es ? pend : 0)) / 1e9;
};
let pend = 0;

await pagina.addInitScript(() => {
  window.__cuadros = 0;
  let ultimo = -1;
  const P = WebGL2RenderingContext.prototype;
  for (const n of ["drawElements", "drawArrays"]) { const o = P[n]; P[n] = function (...a) { const t = document.timeline.currentTime; if (t !== ultimo) { ultimo = t; window.__cuadros++; } return o.apply(this, a); }; }
});
const medir = async (nombre) => {
  const foto = async () => { const { mios, cpu } = procesos(); return [await pagina.evaluate(() => window.__cuadros), cpu, placa(mios), performance.now()]; };
  const a = await foto();
  await dormir(SEGUNDOS * 1000);
  const b = await foto(), s = (b[3] - a[3]) / 1000;
  console.log(`${nombre.padEnd(24)} placa ${(((b[2] - a[2]) / s) * 100).toFixed(1).padStart(5)} %   procesador ${(((b[1] - a[1]) / s) * 100).toFixed(1).padStart(5)} %   dibujos/s ${((b[0] - a[0]) / s).toFixed(1).padStart(5)}`);
};
const boton = (n) => pagina.evaluate((n) => [...document.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent).trim().startsWith(n))?.click(), n);
const deslizar = async (de, a) => {
  const c = await pagina.context().newCDPSession(pagina), T = (type, x) => c.send("Input.dispatchTouchEvent", { type, touchPoints: x == null ? [] : [{ x, y: 250 }] });
  await T("touchStart", de);
  for (let i = 1; i <= 10; i++) { await T("touchMove", de + ((a - de) * i) / 10); await dormir(16); }
  await T("touchEnd");
  await dormir(2500);
};

await pagina.goto(url, { waitUntil: "load" });
await dormir(5000);
await medir("landing");
await pagina.locator(".puertita")[celu ? "tap" : "click"]();
await dormir(14000);
await medir("música, sin tocar nada");
if (process.env.PARTES) { // qué parte gasta: se la va sacando
  const css = async (t) => { const h = await pagina.addStyleTag({ content: t }); await dormir(700); return () => h.evaluate((e) => e.remove()); };
  for (const [n, t] of [["  sin animaciones CSS", "*{animation:none!important}"], ["  sin humo", ".humo{display:none!important}"], ["  sin mezclas ni filtros", "*{mix-blend-mode:normal!important;filter:none!important}"], ["  sin el lienzo", ".cuarto__vivo{display:none!important}"], ["  sin lienzo ni animaciones", ".cuarto__vivo,.humo{display:none!important}*{animation:none!important}"]]) { const sacar = await css(t); await medir(n); await sacar(); }
}
if (celu) { await deslizar(330, 60); await medir("biblioteca"); await deslizar(60, 330); await deslizar(60, 330); await medir("ventana con Pochi"); await deslizar(330, 60); }
await pagina.locator(".objeto--letras")[celu ? "tap" : "click"]({ force: true });
await dormir(2500);
await medir("letras");
await boton("Volver a la habitación");
await dormir(1800);
await pagina.locator(".objeto--discoteca")[celu ? "tap" : "click"]({ force: true });
await dormir(3000);
await medir("reproductor");
await boton("Volver a la habitación");
await dormir(1800);
await boton("Ver el frasco de Purple Kush");
await dormir(3000);
await medir("frasco");
await boton("Fumar");
await dormir(6500);
await medir("porro, esperando la mano");
{ // girando la tapa de a poco, sin llegar a terminar
  const c = await pagina.context().newCDPSession(pagina); let i = 0;
  const mano = setInterval(() => { const x = 195 + 9 * Math.sin(i++ / 6); void c.send("Input.dispatchMouseEvent", { type: i === 1 ? "mousePressed" : "mouseMoved", x, y: 410, button: "left", buttons: 1, clickCount: 1 }); }, 33);
  await medir("porro, picando");
  clearInterval(mano);
}
await boton("Dejar el porro");
await dormir(1800);
if (await pagina.evaluate(() => !!window.cuarto)) for (const [n, dibujado] of [["después de la sativa", false], ["después de la índica", true]]) {
  await pagina.evaluate((d) => window.cuarto.viajar(d), dibujado);
  await dormir(2000);
  await medir(n);
  await dormir(12000);
}
await servidor.close();
process.exit(0);

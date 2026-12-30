/**
 * Mide cuánta memoria usa Safari de verdad en un iPhone simulado, paso a paso. Corre de noche en GitHub (nocturna.yml) si ese día hubo cambios.
 *
 *   npm run memoria:iphone                      compila, crea un simulador, mide y lo borra (unos dos minutos)
 *   npm run memoria:iphone -- --capas           además, qué capas pesan más en cada momento (capas.py)
 *   node pruebas/memoria-iphone.mjs CARPETA     mide otra versión ya compilada con PRUEBAS=1
 *
 * Solo en una Mac con Xcode. Suma lo que usan la página, la placa de video y las capas: lo que lleva a un iPhone a cerrar la página.
 * Qué es cada cosa, y cuánto dio cada vez: docs/memoria.md.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";

/** Lo más que puede llegar a usar en cualquier momento, en MB. El 30 de diciembre de 2026 dio 378, con un gajo; baila unos 40. */
const TOPE = +(process.env.TOPE ?? 450);
const RAIZ = path.resolve(import.meta.dirname, "..", process.argv.slice(2).find((a) => !a.startsWith("--")) ?? ".pruebas"), VENCE = 30_000;
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const correr = (que, args, resto = {}) => execFileSync(que, args, { encoding: "utf8", maxBuffer: 1 << 28, ...resto });
const simctl = (...args) => correr("xcrun", ["simctl", ...args]).trim();

// ───── La página, con un hilo para pedirle cosas: Safari en el simulador no se puede manejar desde afuera ─────
const TIPOS = { html: "text/html", js: "text/javascript", css: "text/css", webp: "image/webp", wasm: "application/wasm", woff2: "font/woff2", m4a: "audio/mp4", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg" };
const HILO = `<script>(async()=>{const F=(async()=>{}).constructor;fetch("/__carga",{method:"POST"});addEventListener("error",e=>fetch("/__error",{method:"POST",body:e.message||"recurso"}));for(;;){try{const p=await(await fetch("/__pide")).json();if(!p){continue}let x;try{x=await new F(p.js)()}catch(e){x="Error: "+e}await fetch("/__hecho?"+p.id,{method:"POST",body:JSON.stringify(x??null)})}catch{await new Promise(r=>setTimeout(r,500))}}})()</script>`;
let cargas = 0, ultimo = 0, cola = [], pide = null;
const errores = [], esperan = new Map();
const dar = () => { if (pide && cola.length) { pide.end(JSON.stringify(cola.shift())); pide = null; } };
const cuerpo = async (q) => { let b = ""; for await (const d of q) b += d; return b; };
const servidor = http.createServer(async (q, a) => {
  const u = new URL(q.url, "http://x");
  if (u.pathname === "/__carga") { cargas++; return a.end(); }
  if (u.pathname === "/__error") { errores.push(await cuerpo(q)); return a.end(); }
  if (u.pathname === "/__hecho") { esperan.get(u.search.slice(1))?.(JSON.parse(await cuerpo(q))); return a.end(); }
  if (u.pathname === "/__pide") { pide?.end("null"); pide = a; a.on("close", () => { if (pide === a) pide = null; }); return dar(); }
  const f = path.join(RAIZ, decodeURIComponent(u.pathname.endsWith("/") ? `${u.pathname}index.html` : u.pathname));
  if (!f.startsWith(RAIZ) || !existsSync(f)) { a.writeHead(404); return a.end(); }
  const ext = path.extname(f).slice(1), b = ext === "html" ? Buffer.from(readFileSync(f, "utf8").replace("<head>", `<head>${HILO}`)) : readFileSync(f);
  a.writeHead(200, { "content-type": TIPOS[ext] ?? "application/octet-stream", "content-length": b.length, "cache-control": "no-store" });
  a.end(b);
});
/** Corre algo adentro de la página y espera lo que devuelve. */
const pagina = (js, vence = VENCE) => new Promise((si, no) => {
  const id = String(++ultimo), t = setTimeout(() => { esperan.delete(id); cola = cola.filter((c) => c.id !== id); no(new Error(`La página no contestó (${cargas} cargas): ${js.slice(0, 80)}`)); }, vence);
  esperan.set(id, (x) => { clearTimeout(t); esperan.delete(id); if (typeof x === "string" && x.startsWith("Error: ")) no(new Error(x)); else si(x); });
  cola.push({ id, js });
  dar();
});
const hasta = async (js) => {
  const fin = Date.now() + 90_000;
  // Si no contesta una vez (la página se estaba cargando), se le vuelve a preguntar.
  while (!(await pagina(`return !!(${js})`, 8000).catch(() => false))) { if (Date.now() > fin) throw new Error(`No llegó a pasar: ${js}`); await dormir(500); }
};

// ───── Cuánto usa ─────
const MB = { B: 1e-6, KB: 1e-3, MB: 1, GB: 1e3 };
/**
 * Lo de este simulador, en MB: la página, la placa y las capas (cada pedazo de pantalla que Safari guarda ya dibujado). Las capas salen de `vmmap`,
 * que dice cuáles están en uso (PURGE=N): `footprint` muestra las otras, las que el sistema ya puede tirar. Puede haber una página de repuesto,
 * vacía: de cada cosa cuenta la más grande.
 */
const memoria = (udid) => {
  const m = { pagina: 0, placa: 0, capas: 0 };
  for (const l of correr("ps", ["-axo", "pid=,comm="]).split("\n")) {
    const [, pid, cual] = l.trim().match(/^(\d+) .*WebKit\.(WebContent|GPU)$/) ?? [];
    if (!pid || !correr("ps", ["eww", "-p", pid]).includes(udid)) continue;
    const [, n, u] = correr("footprint", ["-p", pid]).match(/Footprint: ([\d.]+) (\w+)/) ?? [0, 0, "B"], que = cual === "GPU" ? "placa" : "pagina";
    m[que] = Math.max(m[que], n * MB[u]);
    if (cual === "GPU") m.capas = Math.max(m.capas, [...correr("vmmap", [pid], { stdio: ["ignore", "pipe", "ignore"] }).matchAll(/^IOSurface.*?\[ *([\d.]+)([KMG]).*PURGE=N/gm)].reduce((s, [, n, u]) => s + n * MB[`${u}B`], 0));
  }
  return { ...m, total: m.pagina + m.placa + m.capas };
};

const modelos = JSON.parse(simctl("list", "-j", "devicetypes")).devicetypes, sistemas = JSON.parse(simctl("list", "-j", "runtimes")).runtimes.filter((r) => r.isAvailable && r.platform === "iOS");
const sistema = sistemas.at(-1), sirven = new Set(sistema?.supportedDeviceTypes.map((d) => d.identifier));
// Siempre el mismo, para poder comparar: un teléfono con algunos años, donde ya falló.
const modelo = modelos.find((m) => sirven.has(m.identifier) && m.name === "iPhone 13");
if (!modelo) throw new Error("Este Xcode ya no simula el iPhone 13: elegir otro acá y revisar el tope");
const pasos = [];
let udid;
try {
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  udid = simctl("create", "mandarina-memoria", modelo.identifier, sistema.identifier);
  console.log(`${modelo.name}, iOS ${sistema.version}`);
  simctl("bootstatus", udid, "-b");
  const anotar = async (paso) => {
    // El más alto de tres: mientras algo aparece, la memoria sube y baja.
    let m = { total: 0 };
    for (let i = 0; i < 3; i++) { const x = memoria(udid); if (x.total > m.total) m = x; await dormir(700); }
    if (!m.pagina || !m.placa || !m.capas) throw new Error("No se encontró a Safari, o cambió lo que informan footprint y vmmap");
    pasos.push({ paso, ...m });
    console.log(`${paso.padEnd(26)}${Math.round(m.total).toString().padStart(5)} MB   (página ${Math.round(m.pagina)}, placa ${Math.round(m.placa)}, capas ${Math.round(m.capas)})`);
    // Recién arrancado, el inspector a veces no atiende a la primera.
    for (let i = 0; i < 3 && process.argv.includes("--capas"); i++) {
      try { console.log(correr("python3", [path.join(import.meta.dirname, "capas.py"), udid], { stdio: ["ignore", "pipe", "ignore"] })); break; } catch { if (i === 2) console.log("  (el inspector no contestó)"); }
    }
  };
  // Recién creado, el teléfono tarda en acomodarse: a veces dice que no pudo abrir la página y la abre igual, más tarde.
  for (let i = 0; i < 4 && !cargas; i++) {
    try { simctl("openurl", udid, `http://localhost:${servidor.address().port}/`); } catch { /* se ve si cargó */ }
    for (let k = 0; k < 20 && !cargas; k++) await dormir(1000);
  }
  if (!cargas) throw new Error("Safari no abrió la página");
  await hasta('document.querySelector(".cuarto.esta-vivo")');
  await dormir(3000);
  await anotar("landing");
  const cargo = cargas;
  await pagina('const b=document.querySelector(".puertita");b.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true}));b.click()');
  await hasta('!document.querySelector(".puertita") && cuarto.mirar().entrando === null');
  await dormir(4000);
  await anotar("el cuarto");
  await pagina("cuarto.ir(-1)");
  await dormir(3000);
  await anotar("la ventana, con Pochi");
  await pagina('document.querySelector(".objeto--letras").click()');
  await dormir(3000);
  await anotar("las letras");
  await pagina('document.querySelector(".hoja").click()');
  await dormir(2500);
  await anotar("una letra");
  const cerrar = 'dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))';
  await pagina(cerrar);
  await dormir(1000);
  await pagina(cerrar);
  await dormir(1500);
  await pagina('document.querySelector(".objeto--discoteca").click()');
  await dormir(3000);
  await anotar("el tocadiscos, de cerca");
  await pagina('[...document.querySelectorAll(".reproductor button")].find((b) => b.textContent === "Escuchar otra").click()');
  await dormir(2500);
  await anotar("todas las tapas");
  await pagina('document.querySelector(".suelta").click()');
  await dormir(2500);
  await anotar("un disco");
  await pagina(cerrar);
  await dormir(1000);
  await pagina(cerrar);
  await dormir(2000);
  await pagina('gajos.ganar("mate")');
  await hasta('document.querySelector(".gajo canvas")');
  await dormir(2000);
  await anotar("un gajo");
  await hasta('document.querySelector(".gajo__seguir")');
  await pagina('document.querySelector(".gajo").click()');
  await dormir(3500);
  await anotar("después del gajo");
  if (cargas !== cargo) throw new Error("Safari cerró la página y la volvió a cargar en medio del paseo");
  if (errores.length) throw new Error(`Errores en la página: ${errores.join(" | ")}`);
  const pico = Math.max(...pasos.map((p) => p.total));
  console.log(`\nLo más: ${Math.round(pico)} MB, de un tope de ${TOPE}.`);
  if (pico > TOPE) throw new Error("Se pasó del tope de memoria");
} finally {
  if (process.env.GITHUB_STEP_SUMMARY && pasos.length) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Memoria en Safari (${modelo.name}, iOS ${sistema.version})\n\n| Momento | Total | Página | Placa | Capas |\n|---|---|---|---|---|\n${pasos.map((p) => `| ${p.paso} | ${[p.total, p.pagina, p.placa, p.capas].map((x) => `${Math.round(x)} MB`).join(" | ")} |`).join("\n")}\n`);
  if (udid) for (const que of ["shutdown", "delete"]) try { simctl(que, udid); } catch { /* ya no está */ }
  servidor.closeAllConnections();
  servidor.close();
}

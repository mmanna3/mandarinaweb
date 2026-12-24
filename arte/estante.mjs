// Uso: node estante.mjs → public/habitacion/munecos/ y src/components/habitacion/munecos.json
// Toma el dibujo original (estante/original.png), le saca el fondo y le cambia los dos rosas por los colores de la habitación.
// Las líneas y las luces son las del dibujo: acá solo se dice de qué color va cada zona.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const K = 3, aca = import.meta.dirname;
/** Cada color: [sombra, luz]. */
const C = {
  tabla: ['#9a5a2c', '#c98446'], canto: ['#7a421d', '#a8652f'], fierro: ['#6b5638', '#b09262'],
  madera: ['#8a4a20', '#d29a58'], acero: ['#8f866c', '#dcd3b4'], crema: ['#c9a66b', '#f5e7c4'], bronce: ['#a8752c', '#ecc873'], cinto: ['#6b3a1e', '#b5743a'],
  pato: ['#4f7468', '#a3c4a4'], pico: ['#b5521f', '#eb9a48'], trajePato: ['#7d2b1d', '#bf6040'],
  gato: ['#c26a22', '#f0ae5e'], oreja: ['#a8502a', '#f3cfa0'], hocico: ['#d29a5a', '#f8e4ba'], trajeGato: ['#44586a', '#9fb0ae'], yema: ['#c9785a', '#f3bd98'],
  leon: ['#c08a30', '#f2d184'], melena: ['#93411a', '#dc8d46'], trajeLeon: ['#56602c', '#abac64'],
  bolsa: ['#a8854a', '#ead59c'], plata: ['#5d6b34', '#bcc486'], ojo: ['#6d5a22', '#fff6dc'], bomba: ['#5a4c3a', '#d9c9a0'],
};
const elipse = (x, y, a, b = a) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>`, zona = (s) => `<polygon points="${s}"/>`;
/** Zonas, de atrás para adelante. `nada` es la pared. */
const ZONAS = [
  ['tabla', zona('78,405 300,370 640,320 775,311 820,323 213,447 80,407')], ['canto', zona('160,433 213,447 820,323 820,346 213,470 178,464')],
  ['fierro', zona('57,230 78,228 80,262 180,464 57,428') + zona('658,122 677,122 777,312 750,305 696,194 658,190')], ['nada', zona('80,311 81,403 119,396')], ['tabla', zona('82,405 131,420 121,398')],
  ['madera', zona('451,100 500,92 580,80 603,87 601,103 470,120 454,118') + zona('461,118 490,118 490,250 461,240') + zona('566,108 592,103 592,212 566,205')], ['acero', zona('490,124 571,114 572,159 490,149')],
  ['trajeLeon', zona('418,262 455,270 458,305 440,314 420,322 395,302 400,290 415,280')], ['crema', zona('445,200 456,201 468,216 476,232 468,250 456,270 431,240 453,222')], ['trajeLeon', zona('420,318 462,312 470,325 425,335')],
  ['leon', zona('425,337 440,326 470,322 480,335 477,356 462,369 450,367 440,350') + zona('400,306 414,302 421,318 412,336 403,340')], ['yema', elipse(459, 354, 12, 10) + elipse(443.5, 340, 5, 7) + elipse(457, 337, 5, 6) + elipse(471, 337, 5, 6)],
  ['bolsa', zona('627,220 632,210 645,195 665,193 690,215 705,235 711,265 705,285 690,305 670,316 642,320 645,300 640,262 634,250 628,235') + zona('598,180 600,165 619,160 640,167 665,160 675,180 660,193 632,195')],
  ['plata', zona('597,152 628,136 641,139 641,152 636,167 620,161 605,160') + zona('685,310 710,280 735,277 743,292 740,302 712,321 700,324')],
  ['trajePato', zona('138,330 160,298 245,287 264,320 230,372 200,390 160,385') + zona('268,363 279,380 268,398') + zona('200,365 220,372 212,390 203,388')],
  ['crema', zona('187,301 243,290 253,318 216,328 192,311') + zona('154,380 184,360 187,365 157,384') + zona('180,325 198,322 199,327 182,330') + zona('186,354 199,353 199,362 188,362')],
  ['pico', zona('214,372 243,370 245,405 241,418 222,400') + zona('243,365 269,361 267,400 258,409 250,402')], ['pato', zona('163,386 165,374 185,363 195,378 190,395 176,399')],
  ['acero', zona('184,408 196,398 202,385 243,418 233,439 222,433 200,420')], ['madera', zona('176,403 186,410 201,396 197,376 191,392')],
  ['pato', zona('143,292 140,270 143,225 158,212 175,204 195,199 215,199 235,209 250,230 258,262 256,284 245,290 232,298 200,301 165,297')], ['pico', zona('189,282 192,268 200,258 215,255 228,260 236,268 246,277 238,284 230,294 215,298 205,295 195,289')], ['ojo', elipse(175, 269, 15, 11) + elipse(234, 249, 9.5, 10)],
  ['trajeGato', zona('260,320 262,285 275,258 298,245 325,265 345,284 370,293 395,293 398,303 372,317 300,320 295,327 270,335')], ['bomba', elipse(232, 345, 29, 28) + zona('243,318 258,312 264,322 256,342 244,335')],
  ['cinto', zona('318,318 372,310 374,332 330,345 300,366 295,356')], ['bronce', zona('292,322 318,317 328,345 304,355')], ['gato', zona('272,339 294,331 299,350 290,362 280,358')], ['crema', zona('268,333 293,325 295,331 272,339') + zona('290,232 300,232 313,256 302,254 290,246')],
  ['gato', zona('315,375 315,352 330,341 345,337 356,350 357,365 347,385 332,392 322,386') + zona('363,350 367,335 380,325 400,324 407,345 402,369 388,379 372,377') + zona('380,311 396,305 402,318 399,327 382,329')],
  ['yema', elipse(340, 373, 14, 12) + elipse(329, 356, 6.5) + elipse(341, 352, 5, 6) + elipse(352, 352, 4, 6) + elipse(389, 362, 13, 11.5) + elipse(379, 342, 6.5) + elipse(391, 339, 5, 6) + elipse(401, 340, 4, 6)],
  ['crema', zona('372,315 398,300 430,297 431,305 398,308 374,318')], ['acero', zona('405,352 423,327 458,369 442,387 432,381 424,370 410,360')], ['madera', zona('403,346 412,336 415,318 425,321 424,333 408,350')],
  ['gato', zona('325,186 335,165 363,140 373,148 385,181 350,183') + zona('418,199 450,198 456,207 452,222 432,238 426,215')], ['oreja', zona('335,182 349,160 362,146 368,155 370,182') + zona('428,208 448,204 449,215 431,237')],
  ['gato', zona('300,215 312,195 335,183 380,178 400,185 418,200 430,215 433,235 425,262 415,280 395,292 370,292 345,282 320,262 303,240 298,225')], ['hocico', zona('338,250 345,240 358,237 372,246 394,262 397,272 388,282 376,281 370,271 355,271 343,262')], ['ojo', elipse(362, 223, 11) + elipse(401, 250, 10.5)],
  ['melena', zona('478,300 482,285 480,272 494,262 490,250 500,240 495,225 512,215 520,205 540,200 560,207 582,203 600,211 610,220 618,240 629,241 632,256 640,265 645,285 640,302 635,310 636,325 628,342 612,354 595,361 580,367 550,368 530,362 520,355 500,335 485,315')],
  ['crema', zona('498,337 519,334 522,346 508,351 500,347')], ['leon', zona('502,290 506,275 520,262 543,250 541,235 550,226 562,224 574,238 577,258 592,267 605,282 612,280 630,283 635,298 628,312 612,317 602,314 597,330 580,347 560,352 540,345 525,330 510,310')],
  ['oreja', zona('546,250 550,234 560,231 569,240 571,256 556,254') + elipse(615, 298, 11, 13)], ['hocico', zona('524,312 535,300 555,298 568,305 580,330 572,346 555,349 540,345 528,335')], ['ojo', elipse(551, 284, 10.5) + elipse(586, 314, 9.5)],
];
const nombres = ['nada', ...Object.keys(C)], hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), color = nombres.map((n) => (C[n] ? C[n].map(hex) : null));
const { data: d, info } = await sharp(join(aca, 'estante/original.png')).removeAlpha().resize({ width: 940 * K, kernel: 'lanczos3' }).raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, T = W * H;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 940 ${H / K}" shape-rendering="crispEdges"><rect width="940" height="940" fill="#000"/>${ZONAS.map(([n, s]) => `<g fill="rgb(${nombres.indexOf(n) * 8},0,0)">${s}</g>`).join('')}</svg>`;
const z = await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer(), rotulo = new Uint8Array(T);
for (let i = 0; i < T; i++) rotulo[i] = Math.round(z[i * 3] / 8);

// Cuánta tinta hay y si es zona de luz o de sombra. La proporción verde/rojo no cambia aunque el borde se mezcle con negro.
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tinta = new Float32Array(T), claro = new Float32Array(T);
for (let i = 0; i < T; i++) { const [r, g] = [d[i * 3], d[i * 3 + 1]], q = r > 24 ? g / r : 0.3; claro[i] = suave(0.45, 0.68, q); tinta[i] = 1 - suave(0.2, 0.9, r / (216 + 20 * claro[i])); }
// Cada pedazo encerrado por líneas toma el color de las zonas que lo cubren de verdad; así las zonas no tienen que ser exactas.
const visto = new Uint8Array(T), cola = new Int32Array(T);
for (let s = 0; s < T; s++) {
  if (visto[s] || tinta[s] > 0.5) continue;
  let n = 0, a = 0; const votos = new Uint32Array(nombres.length); cola[n++] = s; visto[s] = 1;
  while (a < n) { const i = cola[a++], x = i % W; votos[rotulo[i]]++; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < T && !visto[j] && tinta[j] <= 0.5) { visto[j] = 1; cola[n++] = j; } }
  const gana = votos.indexOf(Math.max(...votos));
  for (let k = 0; k < n; k++) if (votos[rotulo[cola[k]]] < 90 * K * K) rotulo[cola[k]] = gana; // lo que apenas asoma se descarta
}
// Los píxeles de tinta heredan el color de al lado, para que el borde suavizado no se ensucie.
for (let v = 0; v < 5; v++) { const antes = rotulo.slice(); for (let i = W; i < T - W; i++) if (tinta[i] > 0.5 && !antes[i]) rotulo[i] = antes[i - 1] || antes[i + 1] || antes[i - W] || antes[i + W]; }
const o = Buffer.alloc(T * 4), NEGRO = hex('#22130b');
for (let i = 0; i < T; i++) {
  const x = (i % W) / K, y = Math.floor(i / W) / K, dentro = x > 50 && x < 826 && y > 76 && y < 474, c = color[rotulo[i]], t = tinta[i], blanco = d[i * 3 + 1] > 236 && d[i * 3 + 2] > 236;
  // Las manchitas sueltas de la pared del dibujo no van.
  const suelta = !c && ((x > 700 && y < 300 && x > 690 + (y - 122) * 0.53) || y > 470 - (x - 213) * 0.2 + 6 && x > 213);
  for (let k = 0; k < 3; k++) { const base = c ? (blanco ? [255, 246, 220][k] : c[0][k] + (c[1][k] - c[0][k]) * claro[i]) : NEGRO[k]; o[i * 4 + k] = base + (NEGRO[k] - base) * t; }
  o[i * 4 + 3] = !dentro || suelta ? 0 : c ? 255 : 255 * t;
}

// ── Partes sueltas, para animarlas ──
// Cada muñeco se recorta con un polígono apenas más grande que su contorno; lo que tapaba se vuelve a dibujar abajo.
const R = { x: 50, y: 74, w: 778, h: 402 }, TINTA = '#22130b';
const poli = (s, a = '') => `<polygon points="${s}" ${a}/>`, trazo = (d, w = 3, a = '') => `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
const dibujar = (x) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 940 ${H / K}">${x}</svg>`)).ensureAlpha().raw().toBuffer();
const PARTES = {
  hoja: poli('490,121 534,112 566,110 572,112 572,160 490,151'),
  leon: `${poli('476,300 480,285 477,272 491,262 487,250 497,240 492,225 510,213 518,203 540,197 560,204 582,200 602,208 613,218 621,239 632,240 635,255 643,264 648,285 643,303 638,311 639,326 631,344 614,357 596,364 580,370 550,371 528,365 517,357 498,337 482,316')}`,
  'pato-cabeza': poli('139,293 137,268 139,224 155,208 174,200 196,196 216,196 239,206 255,230 262,262 260,287 247,293 238,299 214,300 196,303 165,302 150,298'),
  'pato-cuerpo': poli('134,335 139,312 160,297 250,287 257,313 263,318 262,345 264,362 270,362 270,398 262,411 250,408 246,420 234,442 218,438 200,425 184,414 172,400 152,386 140,362'),
};
const alfa = Object.fromEntries(await Promise.all(Object.entries(PARTES).map(async ([n, s]) => [n, await dibujar(`<g fill="#fff">${s}</g>`)])));
// Lo que cae adentro del polígono pero es de otro (la tabla, la camisa) se queda donde está.
const AJENO = { leon: ['tabla', 'canto', 'crema', 'bolsa'], 'pato-cabeza': ['tabla', 'trajePato', 'crema'], 'pato-cuerpo': ['tabla', 'canto', 'pato_'], hoja: [] };
for (const [n, xs] of Object.entries(AJENO)) { const f = new Set(xs.map((x) => nombres.indexOf(x))); for (let i = 0; i < T; i++) if (f.has(rotulo[i]) && tinta[i] < 0.5) alfa[n][i * 4 + 3] = 0; }
// La cabeza va arriba del cuerpo: lo que es de una no es del otro.
for (let i = 3; i < T * 4; i += 4) if (alfa['pato-cabeza'][i] > 127) alfa['pato-cuerpo'][i] = 0;
const abajo = await dibujar(`
  ${poli('478,341 640,318 652,322 640,358 480,384', `fill="${C.tabla[0]}"`)}
  ${poli('461,250 490,250 490,346 461,349', `fill="${C.madera[0]}"`)}${poli('461,250 474,250 474,348 461,349', `fill="${TINTA}"`)}${trazo('M490 250V345')}
  ${poli('566,200 592,200 592,330 566,334', `fill="${TINTA}"`)}
  <path d="M640 210C618 240 616 290 640 322L660 322L660 210Z" fill="${C.bolsa[0]}"/>${trazo('M632 214C614 242 614 292 640 322')}
  <ellipse cx="560" cy="352" rx="76" ry="11" fill="${TINTA}"/>
  ${poli('120,397 262,373 280,372 275,434 213,446 163,433 121,409', `fill="${C.tabla[0]}"`)}${trazo('M119 397L268 373', 3)}`);
// Donde estaba el pato, la sombra también se va; pero la escuadra y el gato quedan.
const limpiar = await dibujar(`<g fill="#fff">${poli('128,190 256,190 256,300 259,302 259,334 262,362 276,362 276,398 272,412 246,440 213,444 172,434 140,412 128,392')}${poli('497,334 523,332 524,352 500,352')}${poli('490,150 566,158 566,200 490,200')}</g><g fill="#000">${poli('57,226 79,226 82,262 122,338 142,390 180,466 57,430')}</g>`);
const base = Buffer.from(o);
for (let i = 0; i < T; i++) {
  const k = i * 4, saca = ['hoja', 'leon', 'pato-cabeza', 'pato-cuerpo'].some((n) => alfa[n][k + 3] > 127) || (limpiar[k + 3] > 127 && limpiar[k] > 127);
  if (saca) abajo.copy(base, k, k, k + 4);
}
// El cuerpo del león, detrás de la guillotina: solo se ve por el hueco.
const cuerpoLeon = await dibujar(`
  <path d="M536 214C520 188 548 178 541 162C537 153 528 158 531 166" fill="none" stroke="${TINTA}" stroke-width="12" stroke-linecap="round"/><path d="M536 214C520 188 548 178 541 162" fill="none" stroke="${C.leon[0]}" stroke-width="6" stroke-linecap="round"/>
  <path d="M520 168C514 156 526 146 536 150C546 152 546 166 536 172Z" fill="${C.melena[1]}" stroke="${TINTA}" stroke-width="3"/>
  <path d="M480 345C470 250 500 192 530 192C566 192 592 250 584 345Z" fill="${C.leon[0]}" stroke="${TINTA}" stroke-width="4"/><path d="M538 197C566 206 584 262 578 340L556 340C566 280 560 230 538 197Z" fill="${C.leon[1]}"/>
  <path d="M500 262C510 244 556 244 566 262C574 292 562 318 532 320C504 318 492 292 500 262Z" fill="#efe6cd" stroke="${TINTA}" stroke-width="3"/>${trazo('M508 268q8 10 16 2q10 12 20 0q8 8 14 0M512 292q10 -8 18 2q10 -10 22 0', 2)}`);
// Al pato le queda el relleno a la vista.
const cuello = await dibujar(`<path d="M172 312C166 296 184 292 190 298C196 286 214 288 216 298C226 290 240 296 234 310Z" fill="#efe6cd" stroke="${TINTA}" stroke-width="3"/>`);
const dirSalida = join(aca, '../public/habitacion/munecos'), cajas = {};
await mkdir(dirSalida, { recursive: true });
const sacar = async (n, datos, [x, y, w, h], ancho) => {
  cajas[n] = [(x - R.x) / R.w, (y - R.y) / R.h, w / R.w, h / R.h].map((v) => +(v * 100).toFixed(3));
  await sharp(datos, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x * K, top: y * K, width: w * K, height: h * K }).resize({ width: Math.round(ancho) }).webp({ quality: 88, alphaQuality: 95 }).toFile(join(dirSalida, `${n}.webp`));
};
const ESC = 1400 / R.w, parte = (n, debajo) => { const b = Buffer.alloc(T * 4); for (let i = 0; i < T * 4; i += 4) { if (alfa[n][i + 3] > 127 && o[i + 3] > 0) { o.copy(b, i, i, i + 4); b[i + 3] = Math.min(o[i + 3], alfa[n][i + 3]); } else if (debajo) debajo.copy(b, i, i, i + 4); } return b; };
await Promise.all([
  sacar('fondo', base, [R.x, R.y, R.w, R.h], 1400),
  sacar('leon-cuerpo', cuerpoLeon, [466, 140, 126, 210], 126 * ESC),
  sacar('hoja', parte('hoja'), [488, 108, 84, 54], 84 * ESC),
  sacar('leon', parte('leon'), [472, 194, 180, 180], 180 * ESC),
  sacar('pato-cuerpo', parte('pato-cuerpo', cuello), [130, 284, 144, 162], 144 * ESC),
  sacar('pato-cabeza', parte('pato-cabeza'), [134, 193, 130, 112], 130 * ESC * 1.6),
]);
await writeFile(join(aca, '../src/components/habitacion/munecos.json'), `${JSON.stringify(cajas, null, 2)}\n`);

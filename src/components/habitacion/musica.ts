import { DISCOS, tapa, type Disco, type Tema } from "./datos";
import { crearEscucha } from "./escucha";
import { alAzar, programa, recordado, recordar } from "./radio";
import { habilitarSonido, salida, silenciar } from "./vivo/guitarra";
import { apoyarPua, surcoVacio } from "./vivo/sonidos";

/** `espera`: hay una canción elegida, pero el navegador no deja sonar hasta que se toque algo. `entra`: se está sacando el primer disco de su estuche. `cambio`: se está cambiando el disco. `pua`: la púa está bajando. */
export type Fase = "nada" | "espera" | "entra" | "cambio" | "pua" | "suena" | "pausa";
export interface Musica { actual: Tema | null; disco: Disco | null; fase: Fase; /** Ya se puso algún disco. Antes, el plato está vacío. */ puesto: boolean; error: boolean; mudo: boolean; volumen: number }

/** Cuánto tarda la púa en apoyarse, y desde ahí la canción en empezar. En milésimas. */
const APOYA = 450, SURCO = 450;
/** Al entrar, cuánto gira el disco sin música: solo se oye el surco. */
const VACIO = 3400;
/** Cuánto lleva cambiar el disco cuando termina uno y sigue otro, y cuánto se espera como mucho al que se eligió. */
const CAMBIO = 2150, PACIENCIA = 7000;
const CLAVE = "mandarina:volumen:v1";

const DE = new Map(DISCOS.flatMap((d) => d.temas.map((t) => [t.id, d] as const)));
export const discoDe = (t: Tema) => DE.get(t.id)!;
export const archivo = (t: Tema) => `/musica/${t.audio}.m4a`;

/** Un instante de silencio, para destrabar el reproductor cuando la canción todavía no bajó. */
const SILENCIO = "data:audio/wav;base64," + btoa("RIFF\x44\x03\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x20\x03\0\0" + "\x80".repeat(800));

/**
 * Baja las canciones enteras y las deja en memoria: la que está puesta y la que sigue.
 * No se le da la dirección directo al reproductor porque Cloudflare no entrega archivos por partes, y sin eso no se puede adelantar y el iPhone no reproduce.
 */
function crearBajadas() {
  const hechas = new Map<string, Promise<string>>();
  const olvidar = (dir: string) => { hechas.get(dir)?.then(URL.revokeObjectURL, () => {}); hechas.delete(dir); };
  return {
    olvidar,
    pedir(t: Tema, puesta?: Tema | null) {
      const dir = archivo(t);
      for (const d of [...hechas.keys()]) if (d !== dir && (!puesta || d !== archivo(puesta))) olvidar(d);
      if (!hechas.has(dir)) hechas.set(dir, fetch(dir).then(async (x) => { if (!x.ok) throw new Error(`${x.status}`); return URL.createObjectURL(await x.blob()); }));
      return hechas.get(dir)!;
    },
  };
}

/** El reproductor de la habitación: qué está puesto, qué sigue y cómo suena. No sabe nada de cómo se ve. */
export function crearMusica() {
  let estado: Musica = { actual: null, disco: null, fase: "nada", puesto: false, error: false, mudo: false, volumen: 1 };
  try { const g = JSON.parse(localStorage.getItem(CLAVE) ?? "{}"); estado = { ...estado, mudo: g.mudo === true, volumen: typeof g.volumen === "number" ? Math.min(1, Math.max(0, g.volumen)) : 1 }; } catch { /* sin memoria */ }
  silenciar(estado.mudo);

  const oyentes = new Set<() => void>(), escucha = crearEscucha(), el = new Audio();
  el.preload = "auto";
  el.preservesPitch = false; // al frenar el disco, la voz se cae con él
  let temas: Tema[] = [], i = 0, volumen: GainNode | null = null, bajito = false, porVideo = false, siguienteLista = false, estreno = false, freno = 0, relojes: ReturnType<typeof setTimeout>[] = [];
  /** Si la canción ya bajó y está puesta en el reproductor; `lista` se cumple en ese momento. `vez` cuenta las puestas, para ignorar lo que llega tarde. */
  let bajada = false, lista: Promise<void> = Promise.resolve(), vez = 0;
  const bajadas = crearBajadas();
  /** La canción que tiene el reproductor: hasta que llega la nueva, es la anterior, y no se la puede olvidar. */
  let enReproductor: Tema | null = null;
  /** Se llama cuando un tema se escuchó de punta a punta, sin adelantarlo. */
  let alTerminar: (t: Tema) => void = () => {};

  const cambiar = (x: Partial<Musica>) => { estado = { ...estado, ...x }; estado.puesto ||= !["nada", "espera", "entra"].includes(estado.fase); for (const f of oyentes) f(); };
  const luego = (ms: number, f: () => void) => relojes.push(setTimeout(f, ms));
  const soltar = () => { relojes.forEach(clearTimeout); relojes = []; clearInterval(freno); freno = 0; el.playbackRate = 1; surcoVacio(0); };
  /** El viaje: la misma canción apagada, flotando y con eco. Se arma al empezar y se desarma al terminar. */
  let viaje: { seco: GainNode; mojado: GainNode; soltar: () => void } | null = null;
  const deformar = (si: boolean) => {
    if (!volumen || si === !!viaje) return;
    const c = volumen.context, ya = c.currentTime;
    if (!si) {
      const { seco, mojado, soltar } = viaje!;
      viaje = null;
      seco.gain.setTargetAtTime(1, ya, 0.6); mojado.gain.setTargetAtTime(0, ya, 0.6);
      setTimeout(soltar, 4500);
      return;
    }
    const seco = c.createGain(), mojado = c.createGain(), flota = c.createDelay(0.2), tapa = c.createBiquadFilter(), eco = c.createDelay(1), vuelve = c.createGain();
    flota.delayTime.value = 0.05; tapa.type = "lowpass"; tapa.frequency.value = 1050; tapa.Q.value = 1.5; eco.delayTime.value = 0.37; vuelve.gain.value = 0.5; mojado.gain.value = 0;
    // Dos vaivenes lentos corren la afinación, y otro abre y cierra el sonido.
    const vaivenes = ([[0.31, 0.016, flota.delayTime], [0.83, 0.0028, flota.delayTime], [0.17, 620, tapa.frequency]] as const).map(([hz, cuanto, a]) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = cuanto; o.connect(g).connect(a); o.start(); return o; });
    volumen.disconnect();
    volumen.connect(seco).connect(salida());
    volumen.connect(flota).connect(tapa).connect(mojado).connect(salida());
    tapa.connect(eco).connect(vuelve).connect(eco); vuelve.connect(mojado);
    seco.gain.setTargetAtTime(0.12, ya, 0.5); mojado.gain.setTargetAtTime(0.8, ya, 0.5);
    const v = volumen;
    viaje = { seco, mojado, soltar: () => { for (const o of vaivenes) o.stop(); for (const n of [seco, mojado, flota, tapa, eco, vuelve]) n.disconnect(); v.disconnect(seco); v.disconnect(flota); if (!viaje) v.connect(salida()); } };
  };
  const regular = (seg = 0.05) => volumen?.gain.setTargetAtTime(estado.fase === "suena" ? estado.volumen ** 1.6 * (bajito ? 0.16 : 1) : 0, volumen.context.currentTime, seg);

  /** Con un clic o una tecla de por medio: desde ahí el navegador deja sonar. */
  let destrabado = false;
  const destrabar = () => {
    const c = habilitarSonido();
    if (!volumen) { volumen = c.createGain(); volumen.gain.value = 0; c.createMediaElementSource(el).connect(volumen).connect(salida()); }
    if (destrabado) return;
    destrabado = true;
    // En el iPhone cada reproductor se destraba sonando una vez durante el toque: suena mudo un instante.
    if (!bajada) el.src = SILENCIO;
    if (el.paused) el.play().then(() => { if (estado.fase !== "suena") { el.pause(); el.currentTime = 0; } }, (e: DOMException) => { if (e.name === "NotAllowedError") destrabado = false; });
  };

  /** Pide la canción y la pone en el reproductor cuando llega. */
  const traer = (t: Tema) => {
    const v = ++vez;
    bajada = false;
    lista = bajadas.pedir(t, enReproductor).then((url) => { if (v === vez) { bajada = true; enReproductor = t; el.src = url; } }, () => { if (v === vez) fallar(); });
  };
  const fallar = () => {
    bajadas.olvidar(archivo(estado.actual!));
    bajada = false;
    soltar();
    cambiar({ fase: estado.fase === "espera" ? "espera" : "pausa", error: true });
  };
  /** Si la canción todavía está bajando, el disco gira hasta que llega. */
  const sonar = async () => {
    const v = vez;
    await lista;
    if (v !== vez || !bajada || (estado.fase !== "pua" && estado.fase !== "suena")) return;
    surcoVacio(0);
    cambiar({ fase: "suena" });
    regular(0.02);
    el.play().catch((e: DOMException) => { if (e.name === "NotAllowedError" && estado.fase === "suena") { destrabado = false; cambiar({ fase: "espera" }); } });
  };
  const bajarPua = () => {
    soltar();
    if (estado.error) traer(estado.actual!); // no había cargado: se pide de nuevo
    cambiar({ fase: "pua", error: false });
    const vacio = estreno ? VACIO : 0;
    estreno = false;
    luego(APOYA, () => { apoyarPua(); if (vacio) surcoVacio(estado.volumen ** 1.6); });
    luego(APOYA + SURCO + vacio, sonar);
  };
  /** El disco frena de a poco y el sonido se cae con él. */
  const frenar = () => {
    soltar();
    const t0 = performance.now();
    volumen?.gain.setTargetAtTime(0, volumen.context.currentTime + 0.25, 0.12);
    freno = window.setInterval(() => {
      const k = (performance.now() - t0) / 600;
      if (k < 1) el.playbackRate = Math.max(0.1, 1 - k * 0.9);
      else { soltar(); el.pause(); }
    }, 30);
  };

  const cargar = (lista: Tema[], n: number, fase: Fase) => {
    soltar();
    [temas, i, siguienteLista, porVideo] = [lista, n, false, false];
    const t = temas[i];
    el.pause();
    traer(t);
    escucha.empezar(performance.now());
    recordar(t);
    cambiar({ actual: t, disco: discoDe(t), fase, error: false });
    regular(0.02);
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: t.titulo, artist: t.artista, album: discoDe(t).titulo, artwork: [{ src: tapa(discoDe(t)) }] });
  };
  /** Pone un tema: si es del disco que ya está, solo se mueve la púa. */
  const poner = (lista: Tema[], n: number) => {
    const mismo = estado.disco === discoDe(lista[n]);
    if (mismo && estado.fase === "entra") { cargar(lista, n, "entra"); return; } // el disco todavía está llegando
    cargar(lista, n, "cambio");
    luego(mismo ? 350 : CAMBIO, bajarPua);
  };
  const seguir = () => {
    if (estado.fase !== "pausa" && estado.fase !== "espera") return;
    porVideo = false;
    destrabar();
    bajarPua();
  };
  const pausar = () => {
    if (estado.fase === "nada" || estado.fase === "pausa") return;
    const sonaba = estado.fase === "suena";
    soltar();
    cambiar({ fase: "pausa" });
    if (sonaba) frenar(); else el.pause();
  };
  const reiniciar = () => { el.currentTime = 0; escucha.empezar(performance.now()); };
  const siguiente = () => {
    if (!estado.actual) return;
    // Se acabó lo elegido: siguen las demás, mezcladas.
    if (i + 1 >= temas.length) temas = [...temas, ...alAzar(temas[i].cancion)];
    poner(temas, i + 1);
  };

  el.addEventListener("timeupdate", () => {
    if (estado.fase !== "suena") return;
    escucha.avanza(el.currentTime * 1000, performance.now());
    // La que sigue se va bajando antes de que haga falta.
    if (!siguienteLista && el.duration - el.currentTime < 25) {
      siguienteLista = true;
      if (i + 1 >= temas.length) temas = [...temas, ...alAzar(temas[i].cancion)];
      bajadas.pedir(temas[i + 1], estado.actual).catch(() => bajadas.olvidar(archivo(temas[i + 1])));
    }
  });
  el.addEventListener("ended", () => {
    if (estado.fase !== "suena") return;
    const t = estado.actual!, entera = escucha.entera(el.duration * 1000);
    if (i + 1 < temas.length && discoDe(temas[i + 1]) === discoDe(t)) { cargar(temas, i + 1, "suena"); void sonar(); } // sigue el mismo disco: la púa ni se levanta
    else siguiente();
    if (entera) alTerminar(t);
  });
  el.addEventListener("error", () => { if (bajada && el.error) fallar(); });

  const vivos = new AbortController(), s = { capture: true, signal: vivos.signal };
  const toque = (e: Event) => {
    const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[target=_blank]");
    if (link) return;
    destrabar();
    // Después del clic, que puede ser para poner otro disco.
    if (estado.fase === "espera") setTimeout(() => { if (estado.fase !== "espera") return; if (estado.puesto) bajarPua(); else cambiar({ fase: "entra" }); }, 60);
  };
  for (const n of ["pointerup", "keydown"]) window.addEventListener(n, toque, s);
  // Si se van a ver un video o a escuchar en otro lado, acá se hace silencio; al volver del video, sigue.
  window.addEventListener("click", (e) => {
    const a = (e.target as Element).closest?.<HTMLAnchorElement>("a[target=_blank]"), donde = a && new URL(a.href).hostname;
    if (!donde || !/youtu|spotify/.test(donde) || !["pua", "suena", "cambio", "espera", "entra"].includes(estado.fase)) return;
    pausar();
    porVideo = !/music|spotify/.test(donde);
  }, s);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && porVideo) seguir(); }, s);
  if ("mediaSession" in navigator) for (const [n, f] of [["play", () => seguir()], ["pause", () => pausar()], ["nexttrack", () => siguiente()], ["previoustrack", () => anterior()]] as const) try { navigator.mediaSession.setActionHandler(n, f); } catch { /* no la conoce */ }

  const anterior = () => { if (i === 0 || (bajada && el.currentTime > 3)) { reiniciar(); if (estado.fase === "pausa") seguir(); } else poner(temas, i - 1); };

  return {
    estado: () => estado,
    oir: (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; },
    alTerminar: (f: (t: Tema) => void) => { alTerminar = f; },
    /** La música con la que se entra: queda lista, y con el primer toque pasa a `entra`: el cuarto trae el disco y avisa con `llego`. */
    ambientar: () => {
      if (estado.fase !== "nada") return;
      cargar(programa(recordado()), 0, "espera");
      if (destrabado) cambiar({ fase: "entra" }); // ya tocaron algo mientras cargaba el cuarto: ese fue el primer toque
    },
    /** Tocaron la puertita antes de que esto cargara: ese fue el primer toque. Si al navegador no le alcanza (el iPhone), arranca con el siguiente. */
    tocaronAntes: destrabar,
    /** Pone un tema, o pausa / sigue si es el que ya está. */
    reproducir: (lista: Tema[], n = 0) => {
      destrabar();
      if (estado.actual?.id !== lista[n].id) poner(lista, n);
      else if (estado.fase === "pausa" || estado.fase === "espera") seguir();
      else pausar();
    },
    /** Deja un disco elegido, en silencio, hasta que llegue al tocadiscos y se llame a `llego`. */
    elegir: (lista: Tema[], n = 0) => { cargar(lista, n, "cambio"); destrabar(); luego(PACIENCIA, bajarPua); },
    /** Si mientras venía se eligió otra cosa, no hace nada. */
    llego: (t: Tema) => { if (estado.actual !== t || (estado.fase !== "cambio" && estado.fase !== "entra")) return; estreno = estado.fase === "entra"; bajarPua(); },
    seguir, pausar, siguiente, anterior,
    ir: (segundos: number) => { if (bajada) el.currentTime = segundos; },
    /** Suena otra cosa en el cuarto: la música queda de fondo. */
    bajar: (si: boolean) => { if (si !== bajito) { bajito = si; regular(0.25); } },
    guardarVolumen: (x: Partial<Pick<Musica, "mudo" | "volumen">>) => {
      cambiar(x);
      silenciar(estado.mudo);
      regular();
      try { localStorage.setItem(CLAVE, JSON.stringify({ mudo: estado.mudo, volumen: estado.volumen })); } catch { /* sin memoria */ }
    },
    /** Durante el viaje, la canción suena deformada. */
    deformar,
    /** En segundos. */
    tiempo: () => ({ va: bajada ? el.currentTime : 0, dura: bajada && Number.isFinite(el.duration) ? el.duration : (estado.actual?.ms ?? 0) / 1000 }),
    /** Por dónde va la púa en el disco entero, de 0 (el borde) a 1 (la etiqueta). */
    surco: () => {
      const { disco, actual } = estado;
      if (!disco || !actual) return 0;
      const antes = disco.temas.slice(0, disco.temas.findIndex((t) => t.id === actual.id)).reduce((n, t) => n + t.ms, 0);
      return Math.min(1, (antes + (bajada ? el.currentTime * 1000 : 0)) / disco.temas.reduce((n, t) => n + t.ms, 0));
    },
    destruir: () => { vivos.abort(); soltar(); vez++; el.pause(); el.removeAttribute("src"); oyentes.clear(); },
  };
}

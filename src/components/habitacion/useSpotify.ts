import { useCallback, useEffect, useRef, useState } from "react";
import type { Tema } from "./datos";
import { crearEscucha, type Avance } from "./escucha";
import { alAzar, programa, recordado, recordar } from "./radio";

// Reproductor embebido oficial: https://developer.spotify.com/documentation/embeds/references/iframe-api
interface Controlador {
  loadUri(uri: string): void;
  play(): void;
  pause(): void;
  resume(): void;
  togglePlay(): void;
  destroy(): void;
  addListener(evento: "ready", f: () => void): void;
  addListener(evento: "playback_update", f: (e: { data: Avance }) => void): void;
}
interface Api {
  createController(
    el: HTMLElement,
    opciones: { uri: string; width: string; height: number },
    listo: (c: Controlador) => void,
  ): void;
}
declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: Api) => void;
  }
}

let promesaApi: Promise<Api> | null = null;

/** Se pide de entrada, así el primer play no espera. */
export function cargarSpotify() {
  promesaApi ??= new Promise<Api>((ok, mal) => {
    window.onSpotifyIframeApiReady = ok;
    const s = document.createElement("script");
    s.src = "https://open.spotify.com/embed/iframe-api/v1";
    s.async = true;
    s.onerror = () => {
      promesaApi = null;
      s.remove();
      mal(new Error("No se pudo cargar Spotify"));
    };
    document.head.append(s);
  });
  return promesaApi;
}

const uri = (t: Tema) => `spotify:track:${t.id}`;

/** `onEntera` avisa cuando un tema se escuchó de punta a punta, sin adelantarlo. */
export function useSpotify(onEntera?: (t: Tema) => void) {
  const avisar = useRef(onEntera), [escucha] = useState(crearEscucha);
  avisar.current = onEntera;
  const contenedor = useRef<HTMLDivElement>(null);
  const control = useRef<Controlador | null>(null);
  const cola = useRef<{ temas: Tema[]; i: number }>({ temas: [], i: 0 });
  /** Cambia con cada pedido: descarta los que quedaron viejos mientras cargaba Spotify. */
  const pedido = useRef(0);
  const [actual, setActual] = useState<Tema | null>(null);
  const [sonando, setSonando] = useState(false);
  /** La música de entrada está puesta, pero todavía no sonó: el navegador espera a que toquen algo. */
  const espera = useRef(false);
  /** Está en pausa porque suena otra cosa del cuarto, no porque la hayan pausado. */
  const callado = useRef(false);
  /** El pedido que ya empezó a sonar. */
  const arranco = useRef(0);
  const [error, setError] = useState(false);

  const poner = useCallback(async (temas: Tema[], i: number, { deFondo = false, mudo = false } = {}) => {
    const mio = ++pedido.current;
    cola.current = { temas, i };
    escucha.empezar(performance.now());
    setActual(temas[i]);
    recordar(temas[i]);
    espera.current = deFondo;
    callado.current = mudo;
    if (mudo) setSonando(false);
    setError(false);
    if (control.current) {
      control.current.loadUri(uri(temas[i]));
      if (!mudo) control.current.play();
      // Si no arrancó, se insiste; y si el celular no la deja, arranca con el próximo toque.
      setTimeout(() => { if (mio === pedido.current && arranco.current !== mio && !callado.current) { control.current?.play(); espera.current = true; } }, 5000);
      return;
    }
    try {
      const api = await cargarSpotify();
      if (mio !== pedido.current || !contenedor.current) return;
      const el = document.createElement("div");
      contenedor.current.replaceChildren(el);
      api.createController(el, { uri: uri(temas[i]), width: "100%", height: 80 }, (c) => {
        if (mio !== pedido.current) return c.destroy();
        control.current = c;
        c.addListener("ready", () => { if (!callado.current) c.play(); });
        c.addListener("playback_update", ({ data }) => {
          const { fin, entera, repetido } = escucha.avanza(data, performance.now());
          if (repetido) return; // ya se avanzó: es un aviso del tema anterior
          if (!fin) {
            if (!data.isPaused && data.position > 0) { espera.current = false; arranco.current = pedido.current; }
            setSonando(!data.isPaused);
            return;
          }
          if (entera) avisar.current?.(cola.current.temas[cola.current.i]);
          const { temas: lista, i: pos } = cola.current;
          if (pos + 1 < lista.length) void poner(lista, pos + 1);
          else void poner(alAzar(lista[pos].cancion), 0); // se acabó lo elegido: siguen las demás
        });
      });
    } catch {
      if (mio !== pedido.current) return;
      if (deFondo) setActual(null); // nadie la pidió: sin aviso
      else setError(true);
    }
  }, []);

  /** La música con la que se entra al cuarto. */
  const ambientar = useCallback(() => { if (!pedido.current) void poner(programa(recordado()), 0, { deFondo: true }); }, [poner]);

  // Los navegadores no dejan sonar a una página hasta que se toca algo: el primer clic o la primera tecla la arranca.
  useEffect(() => {
    let ultimo = -1e9;
    const toque = (e: Event) => {
      if (!espera.current || (e.target as Element).closest?.("a[target]")) return;
      setTimeout(() => { // después del clic, que puede ser para poner otro tema o apagarla
        if (!espera.current || !control.current || performance.now() - ultimo < 3000) return;
        ultimo = performance.now();
        control.current.play();
      }, 60);
    };
    for (const n of ["pointerup", "keydown"]) window.addEventListener(n, toque, true);
    return () => { for (const n of ["pointerup", "keydown"]) window.removeEventListener(n, toque, true); };
  }, []);

  /** Hace lugar para otro sonido del cuarto, y después sigue donde estaba. */
  const callar = useCallback((si: boolean) => {
    if (si === callado.current) return;
    callado.current = si;
    if (si) control.current?.pause(); else if (arranco.current === pedido.current) control.current?.resume(); else control.current?.play();
  }, []);

  /** Deja un tema cargado y en silencio, hasta `callar(false)`: así suena justo cuando baja la púa. */
  const preparar = useCallback((temas: Tema[], i = 0) => void poner(temas, i, { mudo: true }), [poner]);

  /** Pone un tema, o pausa / sigue si es el que ya está puesto. */
  const reproducir = useCallback(
    (temas: Tema[], i = 0) => {
      if (control.current && actual?.id === temas[i].id) control.current.togglePlay();
      else void poner(temas, i);
    },
    [actual, poner],
  );

  const cerrar = useCallback(() => {
    pedido.current++;
    espera.current = callado.current = false;
    control.current?.destroy();
    control.current = null;
    contenedor.current?.replaceChildren();
    setActual(null);
    setSonando(false);
    setError(false);
  }, []);

  return { contenedor, actual, sonando, error, reproducir, preparar, cerrar, ambientar, callar };
}

export type Spotify = ReturnType<typeof useSpotify>;

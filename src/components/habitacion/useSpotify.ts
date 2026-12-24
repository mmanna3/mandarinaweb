import { useCallback, useRef, useState } from "react";
import type { Tema } from "./datos";

// Reproductor embebido oficial: https://developer.spotify.com/documentation/embeds/references/iframe-api
interface Controlador {
  loadUri(uri: string): void;
  play(): void;
  togglePlay(): void;
  destroy(): void;
  addListener(evento: "ready", f: () => void): void;
  addListener(evento: "playback_update", f: (e: { data: Avance }) => void): void;
}
interface Avance {
  isPaused: boolean;
  position: number;
  duration: number;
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

/** Se pide al abrir la discoteca, así el primer play no espera. */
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
  const avisar = useRef(onEntera), oido = useRef({ ms: 0, cuando: 0 });
  avisar.current = onEntera;
  const contenedor = useRef<HTMLDivElement>(null);
  const control = useRef<Controlador | null>(null);
  const cola = useRef<{ temas: Tema[]; i: number }>({ temas: [], i: 0 });
  const ultimo = useRef(0);
  /** El tema actual ya terminó; se limpia cuando el siguiente empieza a avanzar. */
  const termino = useRef(false);
  /** Cambia con cada pedido: descarta los que quedaron viejos mientras cargaba Spotify. */
  const pedido = useRef(0);
  const [actual, setActual] = useState<Tema | null>(null);
  const [sonando, setSonando] = useState(false);
  /** Terminó el último tema (no es lo mismo que estar en pausa). */
  const [terminado, setTerminado] = useState(false);
  const [error, setError] = useState(false);

  const poner = useCallback(async (temas: Tema[], i: number) => {
    const mio = ++pedido.current;
    cola.current = { temas, i };
    ultimo.current = 0;
    oido.current = { ms: 0, cuando: performance.now() };
    setActual(temas[i]);
    setTerminado(false);
    setError(false);
    if (control.current) {
      control.current.loadUri(uri(temas[i]));
      control.current.play();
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
        c.addListener("ready", () => c.play());
        c.addListener("playback_update", ({ data }) => {
          // Al terminar, Spotify no avisa "pausado": repite la posición final (o vuelve a 0 en pausa).
          const { duration, position, isPaused } = data;
          const llego = duration > 0 && position >= duration - 60;
          const rebobino = isPaused && position === 0 && ultimo.current > duration - 1500 && ultimo.current > 0;
          // Se suma solo lo que avanzó al ritmo del reloj: un salto adelante no cuenta como escuchado.
          const o = oido.current, ahora = performance.now(), avance = position - ultimo.current;
          if (!termino.current && avance > 0 && avance < ahora - o.cuando + 1500) o.ms += avance;
          o.cuando = ahora;
          ultimo.current = position;
          if (!llego && !rebobino) {
            if (position > 0) { termino.current = false; setTerminado(false); }
            setSonando(!isPaused);
            return;
          }
          if (termino.current) return; // ya se avanzó: es un aviso repetido del tema anterior
          termino.current = true;
          if (o.ms > duration * 0.9) avisar.current?.(cola.current.temas[cola.current.i]);
          o.ms = 0;
          const { temas: lista, i: pos } = cola.current;
          if (pos + 1 < lista.length) void poner(lista, pos + 1);
          else { setSonando(false); setTerminado(true); }
        });
      });
    } catch {
      if (mio === pedido.current) setError(true);
    }
  }, []);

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
    control.current?.destroy();
    control.current = null;
    contenedor.current?.replaceChildren();
    setActual(null);
    setSonando(false);
    setError(false);
  }, []);

  return { contenedor, actual, sonando, terminado, error, reproducir, cerrar };
}

export type Spotify = ReturnType<typeof useSpotify>;

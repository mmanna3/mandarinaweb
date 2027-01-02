import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Bollo } from "./Bollo";
import { Brasas, type Quemado } from "./Brasas";
import { Celular } from "./Celular";
import { Discoteca } from "./Discoteca";
import { Escritos } from "./Escritos";
import { FOTOS, Foto } from "./Foto";
import { Reinicio } from "./Reinicio";
import { CEPAS } from "../../data/cepas";
import { Frasco } from "./Frasco";
import { Humo } from "./Humo";
import { Letras } from "./Letras";
import { Tinta } from "./Tinta";
import { TituloCuaderno } from "./TituloCuaderno";
import { Pelicula } from "./Pelicula";
import { Premios } from "./Premios";
import { abiertos } from "../../data/premios";
import { Pizarron } from "./Pizarron";
import { Guillotina } from "./Guillotina";
import { ListaGajos } from "./ListaGajos";
import { DISCOS, LETRAS, tapa, type Disco, type Tema } from "./datos";
import { frases, PAPELES, sacarPapel, type Papel } from "./papeles";
import { Dibujo, Reproductor } from "./Reproductor";
import { useMusica } from "./useMusica";
import { Aa } from "./Aa";
import { Diagnostico } from "./Diagnostico";
import { pasearFoto } from "./pasearFoto";
import { anotar, nivelDeHoy, vigilar } from "./salud";
import { contarVisita } from "./visita";
import { Landing } from "./Puerta";
import { usePuerta } from "./usePuerta";
import type { Cuarto, Estado } from "./vivo/cuarto";
import type { Desde } from "./vivo/tocadiscos";
import type { Logro } from "../../data/logros";
import { Gajo } from "./Gajo";
import { useGajos } from "./useGajos";
import { ESTRELLAS } from "./vivo/medidas.js";
import "./habitacion.css";

type Lugar = "cuarto" | "discoteca" | "reproductor" | "letras" | "frasco" | "foto" | "guillotina" | "gajos" | "bollo" | "escritos" | "celular" | "reinicio" | "premios";

/** Las cuerdas de la guitarra en la imagen, en %. Salen de arte/salida/puntos.json. */
const CUERDAS: [number[], number[]][] = [[[92.3, 17.741], [91.188, 40.268]], [[92.379, 17.735], [91.263, 40.3]], [[92.458, 17.728], [91.338, 40.332]], [[92.538, 17.722], [91.414, 40.364]], [[92.618, 17.716], [91.49, 40.396]], [[92.698, 17.71], [91.566, 40.428]]];
/** Cuatro marcas en la madera del mástil, al lado de las cuerdas: se prende una por cada acorde de "El Sensei" que sale seguido. */
const MARCAS = [0.08, 0.17, 0.26, 0.35].map((t) => [0, 1].map((k) => CUERDAS[5][0][k] * (1 - t) + CUERDAS[5][1][k] * t + (k ? 0 : 0.28)));
/** El resplandor de la lámpara, en un lienzo chiquito que la página estira. */
const resplandor = (c: HTMLCanvasElement | null) => {
  const g = c?.getContext("2d"), d = g?.createRadialGradient(64, 64, 0, 64, 64, 64 * Math.SQRT2);
  if (!g || !d) return;
  for (const [p, color] of [[0, "255,214,130,.62"], [0.14, "255,190,95,.3"], [0.36, "255,165,70,.12"], [0.68, "255,165,70,0"]] as const) d.addColorStop(p, `rgba(${color})`);
  g.clearRect(0, 0, 128, 128);
  g.fillStyle = d;
  g.fillRect(0, 0, 128, 128);
};
/** Lo que cuenta la foto, para quien no la ve. */
const SE_VE = "Un living de noche, con luz cálida: un ventanal con cortinas, un sillón verde, un tocadiscos con vinilos, una biblioteca llena, una tele vieja, plantas, un teclado Casio, Pochi, una gata blanca y negra, echada en el sillón, un pizarrón, tres fotitos de la banda, un cuadro de Los Beatles y una guitarra criolla en la pared, un celular apoyado al lado del tocadiscos, y hojas de cuaderno, una birome, un mate, mandarinas y un cenicero con un porro prendido en el piso.";
/** Cuántas veces se prueba armar el cuarto en 3D, y cuánto se espera entre una y otra (milésimas). */
const INTENTOS = 3, ESPERA = 1200;
const INICIAL: Estado = { sobre: null, mano: null, acercado: false, instrumento: false, noche: false, viajando: false, dibujado: false, agarrando: false, fuego: false, sinLampara: false, celuRoto: false, presenta: false, senal: null, consejo: false };
const FRESAS = DISCOS.flatMap((d) => d.temas).find((t) => t.cancion === "frases-y-fresas")!;

export default function Habitacion() {
  const [lugar, setLugar] = useState<Lugar>("cuarto");
  const [letra, setLetra] = useState<string | null>(null);
  const [foto, setFoto] = useState(0);
  const [humareda, setHumareda] = useState(0);
  const [cepa, setCepa] = useState("limon");
  const [cortados, setCortados] = useState(0);
  /** La frase del último bollo que se quemó. */
  const [quemado, setQuemado] = useState<Quemado | null>(null);
  const [bollo, setBollo] = useState<{ papel: Papel; desde: [number, number] } | null>(null);
  const [celu, setCelu] = useState<[number, number]>([0, 0]);
  const gajos = useGajos(), musica = useMusica((t) => { if (t.cancion === "cancion-para-desayunar") gajos.gano("desayuno"); });
  const botones = { discoteca: useRef<HTMLButtonElement>(null), letras: useRef<HTMLButtonElement>(null), reinicio: useRef<HTMLButtonElement>(null) };
  const puerta = usePuerta(), [cruza, setCruza] = useState(false);
  const vengoDe = useRef<Lugar>("cuarto");
  const abrirFrasco = (c: string) => { setCepa(c); setLugar("frasco"); };

  const marco = useRef<HTMLDivElement>(null), camara = useRef<HTMLDivElement>(null), lienzo = useRef<HTMLCanvasElement>(null), detras = useRef<HTMLCanvasElement>(null), cuerdas = useRef<SVGSVGElement>(null);
  const teclas = useRef<SVGSVGElement>(null), callan = useRef<ReturnType<typeof setTimeout>>(undefined);
  const vivo = useRef<Cuarto>(null);
  const [listo, setListo] = useState(false), [quieta, setQuieta] = useState(false);
  const [estado, setEstado] = useState(INICIAL);

  // Todo lo que se mueve se carga aparte. Hasta entonces (o si no hay WebGL) se ve la foto de la habitación, que en el celular se desliza igual.
  const [intento, setIntento] = useState(0), foto3d = useRef<ReturnType<typeof pasearFoto>>(null), miraba = useRef<number>(undefined);
  useEffect(() => {
    if (listo) return;
    const p = foto3d.current = pasearFoto(marco.current!, camara.current!, miraba.current);
    return () => { miraba.current = p.centro(); p.destruir(); foto3d.current = null; };
  }, [listo]);
  useEffect(() => {
    let cancelado = false, reloj = 0, soltarEspera = () => {};
    const nivel = nivelDeHoy(), tela = lienzo.current!;
    if (nivel === 2) { setQuieta(true); return; }
    /** No arrancó, o el teléfono le sacó la placa de video: se arma de nuevo, más liviano, cuando haya alguien mirando. */
    const otraVez = (que: string) => {
      if (cancelado) return;
      cancelado = true;
      anotar(que);
      miraba.current = vivo.current?.centro() ?? miraba.current;
      vivo.current?.destruir(); vivo.current = null;
      setListo(false); setEstado(INICIAL);
      if (intento + 1 >= INTENTOS) { console.error("La habitación queda quieta:", que); setQuieta(true); return; }
      const probar = () => { if (document.hidden) return; document.removeEventListener("visibilitychange", probar); reloj = window.setTimeout(() => setIntento(intento + 1), ESPERA); };
      document.addEventListener("visibilitychange", probar);
      soltarEspera = () => { document.removeEventListener("visibilitychange", probar); clearTimeout(reloj); };
      probar();
    };
    const perdida = () => otraVez("se perdió la placa de video");
    tela.addEventListener("webglcontextlost", perdida);
    import("./vivo/cuarto")
      .then(({ crearCuarto }) =>
        cancelado ? null : crearCuarto({
          marco: marco.current!, camara: camara.current!, lienzo: lienzo.current!, detras: detras.current!, cuerdas: CUERDAS, onEstado: setEstado, onFrasco: abrirFrasco, onMandarina: (n) => { if (abiertos(n).length) setLugar("premios"); }, onEstante: (n) => { setCortados(n); setLugar("guillotina"); }, onQuemado: (x, y) => { const todas = PAPELES.flatMap(frases); setQuemado((q) => q ?? { frase: todas[Math.floor(Math.random() * todas.length)], x, y }); }, onBollo: (x, y) => { setBollo({ papel: sacarPapel(), desde: [x, y] }); setLugar("bollo"); }, onCelular: (x, y) => { setCelu([x, y]); setLugar("celular"); }, onLogro: gajos.gano, onOrdenar: gajos.borrar, centro: () => foto3d.current?.centro() ?? miraba.current, liviano: nivel > 0 || intento > 0,
          onTecla: (e) => {
            const p = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
            p.setAttribute("points", e.map((x) => x.join()).join(" "));
            teclas.current?.append(p);
            p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-in" }).onfinish = () => p.remove();
          },
          onCuerdas: (son, van) => {
            const c = cuerdas.current;
            if (!c) return;
            c.dataset.van = String(van);
            if (!son.length) return;
            c.classList.add("suenan");
            clearTimeout(callan.current);
            callan.current = setTimeout(() => c.classList.remove("suenan"), 950);
            for (const i of son) c.children[i]?.animate([0.16, -0.14, 0.1, -0.07, 0.04, 0].map((x) => ({ transform: `translateX(${x}px)`, opacity: Math.abs(x) * 4 })), { duration: 900, easing: "ease-out" });
          },
        }))
      .then((c) => {
        if (!c) return;
        if (cancelado) return c.destruir();
        vivo.current = c;
        if (__PRUEBAS__) Object.assign(window, { cuarto: c });
        setListo(true);
      })
      .catch((e) => otraVez(String(e)));
    return () => { cancelado = true; tela.removeEventListener("webglcontextlost", perdida); soltarEspera(); vivo.current?.destruir(); vivo.current = null; };
  }, [intento]);

  // Al volver a la habitación, el foco queda en el objeto que se había abierto.
  useEffect(() => {
    if (lugar === "cuarto" && (vengoDe.current === "discoteca" || vengoDe.current === "letras" || vengoDe.current === "reinicio")) botones[vengoDe.current].current?.focus({ preventScroll: true });
    vengoDe.current = lugar;
  });

  // Con "Canción para desayunar" vienen las chicas del video. En pausa esperan sentadas; cuando termina, se van.
  const desayuno = musica.actual?.cancion === "cancion-para-desayunar", [visita, setVisita] = useState(false);
  if (visita ? !desayuno : desayuno && musica.sonando) setVisita(!visita);
  useEffect(() => { vivo.current?.visitas(visita); }, [visita, listo]);

  // Mientras suena, cada canción le da su luz y su cielo al cuarto (vivo/ambientes.ts). En pausa vuelven de a poco los de siempre.
  const cancion = musica.sonando ? musica.actual?.cancion ?? null : null;
  useEffect(() => { vivo.current?.ambientar(cancion); }, [cancion, listo]);

  // Al entrar suena la banda: queda todo listo cuando ya cargó el cuarto (o si queda quieto, a los pocos segundos), y arranca con el primer toque.
  const { motor, actual, disco, fase, puesto, sonando } = musica;
  const titulo = actual && (LETRAS.find((l) => l.cancion === actual.cancion)?.titulo ?? actual.titulo);
  // Con la landing adelante no se baja la canción ni se dibuja el cuarto: recién al apoyar el dedo en la puertita.
  const tapada = puerta.tapa && !cruza, temprano = useRef(false);
  useEffect(() => { if (!tapada) return vigilar(); }, [tapada]);
  useEffect(() => { if (motor && temprano.current) { temprano.current = false; motor.tocaronAntes(); } }, [motor]);
  useEffect(() => { if (!motor || tapada) return; const t = setTimeout(motor.ambientar, listo ? 0 : 6000); return () => clearTimeout(t); }, [listo, motor, tapada]);
  useEffect(() => vivo.current?.tapar(tapada), [listo, tapada]);
  // La cuenta de visitas (visita.ts). No cambia nada de lo que se ve.
  const cuenta = useRef<ReturnType<typeof contarVisita>>(null), suena = useRef(false);
  useEffect(() => { suena.current = sonando; }, [sonando]);
  useEffect(() => { const c = cuenta.current = contarVisita(() => suena.current); return c.parar; }, []);
  useEffect(() => { if (!puerta.tapa) cuenta.current?.entro(); }, [puerta.tapa]);
  useEffect(() => { if (listo || quieta) cuenta.current?.cuarto(listo ? "anda" : "foto"); }, [listo, quieta]);
  const [premio, setPremio] = useState<{ logro: Logro; habia: number } | null>(null);
  // Con algo adelante (otra escena 3D, las letras, los discos), el cuarto queda quieto y suelta la memoria que usa para dibujarse: en un teléfono es lo que más pesa.
  const otraEscena = !!premio || (lugar !== "cuarto" && lugar !== "reproductor");
  useEffect(() => vivo.current?.atras(otraEscena), [listo, otraEscena]);
  // El disco y el brazo del tocadiscos siguen lo que suena.
  useEffect(() => { if (motor) vivo.current?.surcos(motor.surco); }, [motor, listo]);
  useEffect(() => { if (disco && puesto) vivo.current?.musica({ tapa: tapa(disco), gira: sonando, pua: sonando, descansa: fase === "espera" || fase === "cambio" }); }, [disco, puesto, fase, sonando, listo]);
  // El primer disco se saca de su estuche cuando ya se está viendo el cuarto. Si el cuarto no termina de cargar o va muy lento, la música no se queda esperando.
  useEffect(() => {
    if (!motor || !actual || !disco || fase !== "entra" || puerta.tapa) return;
    const llego = () => motor.llego(actual);
    if (listo) vivo.current?.presentar(tapa(disco), llego);
    const t = setTimeout(llego, quieta ? 0 : listo ? 10000 : 15000);
    return () => clearTimeout(t);
  }, [motor, actual, disco, fase, listo, quieta, puerta.tapa]);
  // Con la guitarra y el teclado, la música queda de fondo. En el viaje es la misma canción, deformada.
  const otroSonido = estado.instrumento, { viajando } = estado;
  useEffect(() => motor?.deformar(viajando), [viajando, motor]);
  useEffect(() => motor?.bajar(otroSonido), [otroSonido, motor]);

  // El gajo ganado espera a que haya alguien mirando y a que no se esté fumando, viajando ni arrastrando algo.
  const [mirando, setMirando] = useState(true);
  useEffect(() => { const f = () => setMirando(!document.hidden); f(); document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  const { pendiente, vistos } = gajos;
  useEffect(() => {
    if (premio || !pendiente || !mirando || puerta.tapa || lugar === "frasco" || lugar === "guillotina" || lugar === "gajos" || lugar === "bollo" || lugar === "escritos" || lugar === "celular" || lugar === "reinicio" || lugar === "premios" || estado.viajando || estado.agarrando) return;
    const t = setTimeout(() => setPremio({ logro: pendiente, habia: vistos }), 900);
    return () => clearTimeout(t);
  }, [premio, pendiente, vistos, mirando, puerta.tapa, lugar, estado.viajando, estado.agarrando]);
  // La mandarina grande se pela cuando el gajo ya se mostró y se volvió al cuarto.
  useEffect(() => { if (!premio) vivo.current?.pelar(vistos); }, [premio, vistos, listo]);

  /** Con la canción de la mandarina el tocadiscos se calla; después sigue, si estaba sonando. */
  const callado = useRef(false);
  const callarDisco = (si: boolean) => {
    if (si && sonando) { callado.current = true; motor?.pausar(); }
    else if (!si && callado.current) { callado.current = false; motor?.seguir(); }
  };

  const volver = useCallback(() => setLugar("cuarto"), []);
  const [album, setAlbum] = useState<string>();
  // Los discos se eligen y se manejan frente al tocadiscos.
  const abrirDiscoteca = (id?: string) => { vivo.current?.usar("tocadiscos"); setAlbum(id); vivo.current?.acercar("tocadiscos"); setLugar("discoteca"); };
  const abrirReproductor = () => { vivo.current?.usar("tocadiscos"); vivo.current?.acercar("reproductor"); setLugar("reproductor"); };
  const vuelta = useRef<ReturnType<typeof setTimeout>>(undefined), trayendo = useRef<Tema | null>(null);
  /** Deja el tocadiscos, salvo que el disco elegido esté yendo para ahí. */
  const alejarse = useCallback(() => { if (!trayendo.current) vivo.current?.dejarTocadiscos(); setLugar("cuarto"); }, []);
  /** El disco va al tocadiscos: se lo ve llegar, baja la púa, y a los segundos la vista vuelve sola al cuarto. */
  const escuchar = (d: Disco, tema: number, desde: Desde) => {
    clearTimeout(vuelta.current);
    motor?.elegir(d.temas, tema);
    const t = d.temas[tema];
    if (!vivo.current) return motor?.llego(t);
    trayendo.current = t;
    vivo.current.atras(false); // las tapas todavía se están yendo
    vivo.current.traerDisco(tapa(d), desde, () => {
      motor?.llego(t);
      if (trayendo.current !== t) return;
      trayendo.current = null;
      vuelta.current = setTimeout(() => { if (enCuarto.current) vivo.current?.dejarTocadiscos(); }, 5200);
    });
  };
  const enCuarto = useRef(true);
  useEffect(() => { enCuarto.current = lugar === "cuarto"; }, [lugar]);
  useEffect(() => () => clearTimeout(vuelta.current), []);
  const abrirLetras = (cancion: string | null) => {
    setLetra(cancion);
    vivo.current?.usar("letras");
    vivo.current?.dejarTocadiscos();
    setLugar("letras");
  };

  const silencio = <button type="button" className="silencio" onClick={() => motor?.guardarVolumen({ mudo: !musica.mudo })} aria-label={musica.mudo ? "Volver a escuchar" : "Silenciar todo"} aria-pressed={musica.mudo}><Dibujo de={musica.mudo ? "mudo" : "volumen"} /></button>;

  // Lo que se le señala a quien no toca nada (vivo/guia.ts).
  const { senal } = estado;
  const reflejo = (que: string) => senal?.que === que && <div className={`reflejo reflejo--${que}`} aria-hidden="true"><i /></div>;

  return (<>
    {puerta.tapa && <Landing onApoyar={() => { setCruza(true); if (motor) motor.ambientar(); else temprano.current = true; }} onEntrar={() => { puerta.entrar(); setCruza(false); }} />}
    {puerta.tapa && silencio}
    <main inert={puerta.tapa} className={`habitacion${tapada ? " tapada" : ""} en-${lugar}${sonando ? " suena" : ""}${premio ? " con-gajo" : ""}`}>
      <h1 className="solo-lectores">Mandarina Extrema</h1>

      <div className="mirador">
      <div ref={marco} className={`cuarto${listo ? " esta-vivo" : ""}`} inert={lugar !== "cuarto" || !!premio}>
        {/* En líneas no se toca nada, pero el marco sigue recibiendo el dedo que desliza la vista. */}
        <div ref={camara} className="cuarto__camara" inert={estado.dibujado}>
        {!listo && <img className="cuarto__img" src="/habitacion/habitacion.webp" alt={SE_VE} width={2560} height={1440} />}
        <canvas key={`fondo${intento}`} ref={detras} className="cuarto__fondo" role="img" aria-label={SE_VE} aria-hidden={!listo} />
        {!listo && <svg className="estrellas" viewBox="0 0 1440 810" aria-hidden="true">
          <defs>
            <radialGradient id="halo-luna"><stop offset="0" stopColor="#dbe9ff" stopOpacity=".62" /><stop offset=".3" stopColor="#bcd4fa" stopOpacity=".26" /><stop offset=".65" stopColor="#a9c5f0" stopOpacity=".07" /><stop offset="1" stopColor="#a9c5f0" stopOpacity="0" /></radialGradient>
          </defs>
          {/* Encima de la luna pintada en la foto. Cuando carga lo interactivo, el cielo pasa a ser el de vivo/cielo.ts. */}
          <circle className="luna__halo" cx="288" cy="177" r="105" fill="url(#halo-luna)" />
          <path className="luna" d="M281.9 150A25.3 25.3 0 1 1 262.2 189.5A22.1 22.1 0 0 0 281.9 150Z" />
          {ESTRELLAS.map(([x, y, r], i) => (
            <g key={i} transform={`translate(${x} ${y})`} style={{ "--t": 1.7 + ((i * 7) % 11) * 0.23, "--d": -((i * 13) % 27) * 0.37, "--c": 5 + ((i * 5) % 9) * 0.7 } as CSSProperties}>
              <circle r={r * 0.25} />
              <path d={`M0 ${-r * 1.25}L${r * 0.13} ${-r * 0.13}L${r * 1.25} 0L${r * 0.13} ${r * 0.13}L0 ${r * 1.25}L${-r * 0.13} ${r * 0.13}L${-r * 1.25} 0L${-r * 0.13} ${-r * 0.13}Z`} />
            </g>
          ))}
        </svg>}
        {titulo && <TituloCuaderno titulo={titulo} />}
        {senal?.cenicero && <div className="cenicero" aria-hidden="true" />}
        <canvas key={intento} ref={lienzo} className="cuarto__vivo" aria-hidden="true" />
        <svg ref={cuerdas} className="cuerdas cuerdas--guitarra" viewBox="90 16 4 26" preserveAspectRatio="none" aria-hidden="true">
          {CUERDAS.map(([a, b], i) => <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />)}
          {MARCAS.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={0.11} ry={0.21} />)}
        </svg>
        <svg ref={teclas} className="cuerdas teclas" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" />
        {cancion === "cine" && <Pelicula quieta={lugar !== "cuarto" || tapada} />}
        <div className="tele__brillo" aria-hidden="true" />

        <Pizarron />
        <canvas ref={resplandor} className="brillo-lampara" width={128} height={128} aria-hidden="true" />
        <div className="brillo-mandarina" aria-hidden="true" />
        <div className="vapor"><i /><i /></div>
        <Humo quieto={lugar !== "cuarto" || tapada} />
        <div className="motas" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <i key={i} style={{ "--x": (i * 37 + 11) % 100, "--y": (i * 53 + 20) % 80, "--t": 14 + ((i * 7) % 12), "--d": -((i * 5) % 20) } as CSSProperties} />
          ))}
        </div>

        <button aria-label="Escuchar" ref={botones.discoteca} type="button" className="objeto objeto--discoteca" onClick={() => { vivo.current?.resaltarTocadiscos(false); if (actual) abrirReproductor(); else abrirDiscoteca(); }} onPointerEnter={() => vivo.current?.resaltarTocadiscos(true)} onPointerLeave={() => vivo.current?.resaltarTocadiscos(false)}>
          <span className="cartelito">Escuchar</span>
        </button>
        <div className={`resalte resalte--discoteca${senal?.que === "tocadiscos" ? " resalte--brilla" : ""}`} />
        {reflejo("tocadiscos")}
        <button aria-label="Letras" ref={botones.letras} type="button" className="objeto objeto--letras" onClick={() => abrirLetras(null)}>
          <span className="cartelito">Letras</span>
        </button>
        <div className={`resalte resalte--letras${senal?.que === "letras" ? " resalte--brilla" : ""}`} />
        {reflejo("letras")}
        <a aria-label="Ver en YouTube" className="objeto objeto--tele" href="https://www.youtube.com/@mandarina.extrema" target="_blank" rel="noopener noreferrer">
          <span className="cartelito">Ver en YouTube</span>
        </a>
        <div className="resalte resalte--tele" />
        {/* Si el cuarto queda quieto, el celular está en la foto y se toca igual. */}
        {quieta && <button type="button" className="objeto objeto--celular" onClick={(e) => { const c = e.currentTarget.getBoundingClientRect(); setCelu([c.x + c.width / 2, c.y + c.height / 2]); setLugar("celular"); }}><span className="solo-lectores">Mirar el celular</span></button>}
        {FOTOS.map((f, i) => (
          <button key={f.id} type="button" className={`objeto objeto--foto${senal?.que === "fotos" ? " objeto--brilla" : ""}`} style={{ left: `${f.lugar[0]}%`, top: `${f.lugar[1]}%`, "--n": i } as CSSProperties} onClick={() => { vivo.current?.usar("fotos"); setFoto(i); setLugar("foto"); }}>
            <span className="solo-lectores">{f.titulo}</span>
          </button>
        ))}
        </div>
      </div>
      </div>

      {quemado && lugar === "cuarto" && !premio && <Brasas quemado={quemado} onFin={() => setQuemado(null)} />}

      {/* El nombre de la canción con la que se entra, mientras el disco sale de su estuche. */}
      {listo && titulo && <p className={`va-a-sonar${estado.presenta ? " se-ve" : ""}`} aria-hidden={!estado.presenta || !!premio}><Tinta texto={titulo} n={1} /></p>}

      {listo && lugar === "cuarto" && !premio && (
        <>
          {estado.sobre && <p className="libro-cartel" style={{ left: estado.sobre.x, top: estado.sobre.y }}><b>{estado.sobre.titulo}</b> {estado.sobre.autor}</p>}
          {senal?.que === "costado" && [-1, 1].map((l) => senal.lados[l < 0 ? 0 : 1] && (
            <button key={l} type="button" className={`flecha flecha--${l < 0 ? "izquierda" : "derecha"}`} aria-label={`Ver lo que hay a la ${l < 0 ? "izquierda" : "derecha"}`} onClick={() => vivo.current?.ir(l)}>
              <svg viewBox="0 0 60 44" aria-hidden="true"><path d="M6 24Q26 17 52 22" /><path d="M37 8Q44 17 53 22Q43 27 36 37" /></svg>
            </button>
          ))}
          {estado.consejo && <p className="consejo" role="status">Dejá el dedo apoyado y llevátelo</p>}
          {estado.fuego && <p className="solo-lectores" role="status">Se prende fuego</p>}
          {estado.mano && (
            <section className="libro-mano" aria-live="polite">
              {estado.mano.titulo && <><h2>{estado.mano.titulo}</h2><p>{estado.mano.autor}</p></>}
              {estado.mano.disco && <button type="button" onClick={() => { vivo.current?.guardarLibro(); abrirDiscoteca(estado.mano?.album); }}>Escuchar</button>}
              {estado.mano.escritos && <button type="button" onClick={() => { vivo.current?.guardarLibro(); setLugar("escritos"); }}>Abrir</button>}{" "}
              <button type="button" className={estado.mano.disco || estado.mano.escritos ? "frasco__guardar" : undefined} onClick={() => vivo.current?.guardarLibro()}>Volver a guardarlo</button>
            </section>
          )}
          {estado.acercado && <button type="button" className="papelito papelito--volver" onClick={() => vivo.current?.alejar()}>← Volver a la habitación</button>}
          {!estado.sinLampara && <button type="button" className="solo-lectores" onClick={() => vivo.current?.luz()}>{estado.noche ? "Prender la luz" : "Apagar la luz"}</button>}
          <button type="button" className="solo-lectores" onClick={() => vivo.current?.cortinas()}>Abrir o cerrar las cortinas</button>
          <button type="button" className="solo-lectores" onClick={() => vivo.current?.acercar("teclado")}>Acercarse al teclado</button>
          <button type="button" className="solo-lectores" onClick={() => vivo.current?.acercar("guitarra")}>Acercarse a la guitarra</button>
          <button type="button" className="solo-lectores" onClick={() => { setCortados(vivo.current!.cortados()); setLugar("guillotina"); }}>Ver el estante de los muñecos</button>
          <button type="button" className="solo-lectores" onClick={() => abrirFrasco("limon")}>Ver el frasco de Lemon Haze</button>
          <button type="button" className="solo-lectores" onClick={() => abrirFrasco("violeta")}>Ver el frasco de Purple Kush</button>
          <button type="button" className="solo-lectores" onClick={() => vivo.current?.regar()}>Regar la planta</button>
          <button type="button" className="solo-lectores" onClick={() => vivo.current?.desarrugar()}>Desarrugar un bollo de papel</button>
          <button type="button" className="solo-lectores" onClick={() => vivo.current?.mirarCelu()}>Mirar el celular</button>
          {abiertos(vistos).length > 0 && <button type="button" className="solo-lectores" onClick={() => setLugar("premios")}>Abrir la mandarina</button>}
          <button type="button" className="solo-lectores" onClick={() => setLugar("escritos")}>Abrir el libro de escritos</button>
        </>
      )}


      {lugar === "discoteca" && <Discoteca inicial={album} puesto={actual?.id} onCerrar={alejarse} onLetra={abrirLetras} onEscuchar={escuchar} />}
      {lugar === "reproductor" && <Reproductor musica={musica} onCerrar={alejarse} onOtra={() => abrirDiscoteca()} onTema={(d, i) => motor?.reproducir(d.temas, i)} />}
      {lugar === "premios" && <Premios gajos={vistos} mudo={musica.mudo} volumen={musica.volumen} onSuena={callarDisco} onCerrar={volver} />}
      {lugar === "foto" && <Foto inicial={foto} onCerrar={volver} />}
      {lugar === "frasco" && <Frasco cepa={cepa} onCerrar={volver} onFumado={() => { volver(); setHumareda((n) => n + 1); vivo.current?.viajar(CEPAS[cepa].tipo === "índica"); gajos.fumo(); }} />}
      {lugar === "guillotina" && <Guillotina cortados={cortados} onCorte={(n) => vivo.current?.cortar(n)} onCancion={() => { if (actual?.id !== FRESAS.id || !sonando) motor?.reproducir([FRESAS]); }} onCerrar={volver} />}
      {lugar === "bollo" && bollo && <Bollo {...bollo} onArrugar={() => vivo.current?.arrugar()} onCerrar={volver} />}
      {lugar === "celular" && <Celular desde={celu} roto={estado.celuRoto} onCerrar={volver} />}
      {lugar === "reinicio" && <Reinicio onSi={() => { vivo.current?.ordenar(); volver(); }} onCerrar={volver} />}
      {lugar === "escritos" && <Escritos onCerrar={volver} />}
      {lugar === "gajos" && <ListaGajos ganados={gajos.ganados.slice(0, gajos.vistos)} total={gajos.total} onCerrar={volver} />}
      {humareda > 0 && <div key={humareda} className="humareda" aria-hidden="true" />}
      {lugar === "letras" && <Letras musica={musica} inicial={letra} onCerrar={volver} />}

      {premio && <Gajo key={premio.logro} {...premio} total={gajos.total} onEncaja={gajos.visto} onFin={() => setPremio(null)} />}

      <div className="controles">
        {(lugar === "letras" || lugar === "bollo" || lugar === "escritos") && <Aa />}
        {silencio}
        <button ref={botones.reinicio} type="button" className="reiniciar" aria-label="Empezar de nuevo" disabled={!listo || lugar !== "cuarto" || !!premio} onClick={() => setLugar("reinicio")}><Dibujo de="reinicio" /></button>
        <button type="button" className="gajos" aria-label={`Gajos: ${gajos.vistos} de ${gajos.total}`} disabled={!gajos.vistos || lugar !== "cuarto" || !!premio} onClick={() => setLugar("gajos")}>gajos <b key={gajos.vistos}>{gajos.vistos}/{gajos.total}</b></button>
      </div>
    </main>
    <Diagnostico cuarto={listo ? "anda" : quieta ? "quedó la foto" : "cargando"} />
  </>);
}

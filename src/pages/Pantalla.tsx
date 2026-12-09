/**
 * /pantalla: lo que se proyecta (diseño Stitch "Pantalla", 1920x1080).
 * Solo lectura, sin login, sin controles. Todo lo maneja el admin desde /control.
 */
import { useCallback, useEffect, useState } from 'react';
import { Ruleta } from '../components/Ruleta';
import { usePantalla } from '../hooks/usePantalla';
import { useSonido } from '../hooks/useSonido';
import { Copo, Guirnalda, Nieve } from '../ui/Decoracion';
import { Icono } from '../ui/Icono';

export function Pantalla() {
  const { datos, error } = usePantalla();
  const sonido = useSonido();
  // Id del giro cuya animación ya terminó: el modal solo sale cuando la rueda se detiene
  const [giroTerminado, setGiroTerminado] = useState<string | null>(null);

  const alTerminar = useCallback((giroId: string, animado: boolean) => {
    setGiroTerminado(giroId);
    if (animado) sonido.fanfarria();
  }, [sonido]);

  const resultado = datos?.resultado;
  const mostrarGanador = Boolean(resultado && resultado.estado === 'pendiente' && resultado.giroId === giroTerminado);

  // Pantalla completa con F, para no depender del mouse
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'f') void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);

  if (error || !datos) {
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <Nieve />
        <p className="relative font-headline text-headline-md">{error ? `No se pudo conectar: ${error}` : 'Esperando al control del sorteo…'}</p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-hidden">
      <Nieve />
      <Copo className="-left-12 -top-12 h-80 w-80 text-plateado opacity-10" />
      <Copo className="-bottom-16 -right-16 h-96 w-96 text-blanco-nieve opacity-10" />
      <Guirnalda />

      {/* Logo a la izquierda, título centrado */}
      <header className="relative z-10 mx-auto grid w-full max-w-[1840px] grid-cols-1 items-center gap-3 px-4 pb-4 pt-2 md:px-10 md:landscape:grid-cols-3 md:landscape:gap-0">
        <div className="justify-self-center md:landscape:justify-self-start">
          <div className="inline-flex items-center rounded-lg border border-plateado/35 bg-blanco-nieve px-3 py-1.5 md:px-4 md:py-2">
            <img src="/logo-multicom.jpeg" alt="Multicom 10 años de soluciones tecnológicas" className="h-8 w-auto object-contain md:h-11" />
          </div>
        </div>
        <div className="flex flex-col items-center justify-self-center text-center">
          <h1 className="text-balance font-headline text-display-lg-mobile md:text-display-lg">Gran Rifa Navideña</h1>
          <p className="-mt-1 font-script text-headline-lg text-dorado-suave md:text-script-accent">Cena Navideña 2026</p>
        </div>
        <div className="hidden md:landscape:block" aria-hidden="true" />
      </header>

      {/* Horizontal: ruleta 60% + tarjetas 40%. Vertical (pantalla 1080x1920): ruleta arriba, tarjetas abajo */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1840px] flex-1 grid-cols-[minmax(0,1fr)] items-center content-center gap-6 px-4 pb-20 md:gap-10 md:px-10 md:pb-8 lg:landscape:grid-cols-[minmax(0,60fr)_minmax(0,40fr)]">
        <section className="flex w-full items-center justify-center" aria-label="Ruleta de premios">
          <Ruleta nombres={datos.nombres} giro={datos.giro} onTermino={alTerminar} onTick={sonido.tick}
            className="w-full max-w-[min(820px,78vh)] portrait:max-w-[min(1000px,55vh)]" />
        </section>

        <aside className="flex w-full max-w-[660px] flex-col gap-6 justify-self-center lg:landscape:justify-self-stretch md:portrait:grid md:portrait:max-w-[1000px] md:portrait:grid-cols-2 md:portrait:items-start">
          <article className="flex w-full flex-col gap-3 rounded-lg border border-plateado/35 bg-azul-profundo p-5 md:p-8">
            <div className="flex items-center gap-3">
              <Icono nombre="card_giftcard" className="text-[24px] text-dorado-suave" />
              <span className="text-label-lg font-bold uppercase tracking-wider">Premio en juego</span>
            </div>
            <h2 className="text-balance font-headline text-display-lg-mobile md:text-display-lg">{datos.premio?.nombre ?? '¡Todos los premios entregados!'}</h2>
            {datos.premio?.descripcion && <p className="text-body-lg text-celeste-claro">{datos.premio.descripcion}</p>}
            <p className="text-body-lg tabular-nums">
              {datos.premiosPendientes === 1 ? 'Queda 1 premio' : `Quedan ${datos.premiosPendientes} premios`}
            </p>
          </article>

          <article className="flex w-full flex-col gap-5 rounded-lg border border-plateado/35 bg-azul-profundo p-5 md:p-8">
            <header className="flex items-center justify-between border-b border-plateado/25 pb-3">
              <h2 className="font-headline text-headline-md">Últimos ganadores</h2>
              <Icono nombre="emoji_events" className="text-[24px] text-dorado-suave" />
            </header>
            {datos.ganadores.length === 0 && <p className="text-body-lg text-celeste-claro">Aún no hay ganadores. ¡Mucha suerte!</p>}
            <ul className="flex flex-col gap-3">
              {datos.ganadores.slice(0, 5).map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-4 rounded-md border border-plateado/25 bg-azul-noche px-5 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Icono nombre="star" lleno className="shrink-0 text-[20px] text-dorado-suave" />
                    <span className="truncate text-title-md font-semibold">{g.nombre}</span>
                  </div>
                  {g.premio && <span className="shrink-0 text-body-md text-celeste-claro">{g.premio}</span>}
                </li>
              ))}
            </ul>
          </article>
        </aside>
      </main>

      {/* Único botón: el navegador exige un clic para sonar */}
      <div className="fixed bottom-5 left-6 z-20">
        <button type="button" onClick={sonido.activar} aria-pressed={sonido.activo}
          className="inline-flex items-center gap-2 rounded-full border border-plateado/35 bg-azul-profundo px-3.5 py-1.5 text-label-sm font-semibold transition-colors hover:border-dorado-suave">
          <Icono nombre={sonido.activo ? 'volume_up' : 'volume_off'} className="text-[16px] text-dorado-suave" />
          <span>{sonido.activo ? 'Sonido activado' : 'Activar sonido'}</span>
        </button>
      </div>

      {/* Ganador: sin botones, se confirma o descarta desde el control */}
      {mostrarGanador && resultado && (
        <section role="dialog" aria-modal="true" aria-label="Anuncio de ganador" className="fixed inset-0 z-30 flex items-center justify-center bg-azul-noche/80 px-6 backdrop-blur-sm">
          <Nieve confeti cantidad={36} className="absolute" />
          <div className="aparecer relative z-10 flex w-full max-w-[900px] flex-col items-center gap-6 rounded-[28px] border-2 border-dorado-suave bg-azul-profundo px-6 py-8 text-center md:px-12 md:py-14">
            <p className="font-script text-[44px] leading-[1.15] text-dorado-suave md:text-[64px]">¡Felicidades!</p>
            <h2 className="text-balance break-words font-headline text-[40px] leading-[1.1] md:text-[72px]">{resultado.nombre}</h2>
            <div className="my-1 h-0.5 w-48 rounded-full bg-dorado-suave" aria-hidden="true" />
            {resultado.premio && (
              <div className="flex flex-col items-center gap-2">
                <p className="text-headline-md uppercase tracking-widest text-celeste-claro">Ganaste</p>
                <p className="text-balance font-headline text-headline-lg text-celeste-claro">{resultado.premio}</p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

/**
 * Sección "Sorteo" del panel (diseños Stitch control_sorteo, _ganador, _tablet, _desktop).
 * Las piezas (tanda, premio, girar/ganador) son las mismas; cambia cómo se acomodan:
 *  - celular: todo apilado, tandas como chips T1..T4
 *  - tablet: 2 columnas, tandas en lista + últimos ganadores
 *  - compu: 3 columnas, tandas con barra de progreso, vista previa de la ruleta e historial
 */
import { useEffect } from 'react';
import { Ruleta } from '../components/Ruleta';
import { FILTROS } from '../domain/datos';
import { gajosRueda, premioActual, premiosDisponibles, tandaActiva } from '../domain/estado';
import type { DatosPantalla, Resultado } from '../domain/pantalla';
import { formatearNombre } from '../domain/sorteo';
import type { Accion, EstadoSorteo, Tanda } from '../domain/tipos';
import type { Dispositivo } from '../hooks/useDispositivo';
import { Icono } from '../ui/Icono';
import { descargarCsv } from './Historial';

interface Props {
  dispositivo: Dispositivo;
  estado: EstadoSorteo;
  pantalla: DatosPantalla | null;
  pendiente: Resultado | null;
  guardando: boolean;
  despachar: (a: Accion) => Promise<unknown>;
  girar: () => Promise<void>;
  confirmar: () => Promise<void>;
  descartar: () => Promise<void>;
}

const tarjeta = 'w-full rounded-lg border border-plateado/35 bg-azul-profundo';
const entregados = (t: Tanda) => t.premios.filter((p) => p.entregado).length;
const completa = (t: Tanda) => t.premios.length > 0 && entregados(t) === t.premios.length;

/** Elementos que manejan su propia tecla espacio: ahí no se gira. */
const esCampoOBoton = (el: EventTarget | null) => el instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName);

export function PanelSorteo(props: Props) {
  const { dispositivo, estado, pantalla, pendiente, guardando, despachar, girar, confirmar, descartar } = props;
  const tanda = tandaActiva(estado);
  const premio = premioActual(estado);
  const disponibles = premiosDisponibles(estado);
  const elegibles = gajosRueda(estado).filter((g) => g.elegible).length;
  const bloqueado = guardando || Boolean(pendiente);
  const puedeGirar = !bloqueado && elegibles > 0 && Boolean(premio);

  // En compu: barra espaciadora = Girar
  useEffect(() => {
    if (dispositivo !== 'compu') return;
    const tecla = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || esCampoOBoton(e.target)) return;
      e.preventDefault();
      if (puedeGirar) void girar();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [dispositivo, puedeGirar, girar]);

  const seleccionar = (t: Tanda) => despachar({ tipo: 'SELECCIONAR_TANDA', tandaId: t.id });

  // ---------- Piezas ----------

  const candado = (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-azul-noche px-2.5 py-1 text-label-sm font-semibold text-celeste-claro">
      <Icono nombre="lock" className="text-[14px]" />Solo tú ves esto
    </span>
  );
  const pildoraFiltro = tanda && (
    <span className="rounded-full border border-plateado/35 bg-azul-noche px-3 py-1 text-label-sm font-semibold tabular-nums">
      {FILTROS[tanda.filtro].nombre} · {elegibles} {elegibles === 1 ? 'persona' : 'personas'}
    </span>
  );

  /** Tanda actual. variante: chips (celular), lista (tablet) o progreso (compu). */
  const tarjetaTanda = (variante: 'chips' | 'lista' | 'progreso') => (
    <article className={`${tarjeta} flex flex-col gap-4 p-4 md:p-5`}>
      {variante === 'progreso' ? (
        <div className="flex flex-col items-start gap-2">
          <h2 className="text-title-md font-semibold">Tanda actual</h2>{candado}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-1">
            {candado}<span className="text-label-sm font-semibold uppercase tracking-wider">Tanda actual</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-md">{tanda?.nombre ?? 'Sorteo terminado'}</h2>{pildoraFiltro}
          </div>
        </>
      )}

      <div role="group" aria-label="Seleccionar tanda"
        className={variante === 'chips' ? 'grid grid-cols-4 gap-1' : 'flex flex-col gap-3'}>
        {estado.tandas.map((t, i) => {
          const activa = t.id === estado.tandaActivaId;
          const borde = activa ? 'border-2 border-dorado-suave text-dorado-suave' : 'border border-plateado/35 hover:border-dorado-suave';
          if (variante === 'chips') {
            return (
              <button key={t.id} type="button" aria-pressed={activa} disabled={bloqueado} onClick={() => seleccionar(t)}
                className={`rounded-md bg-azul-noche py-2 text-label-lg font-bold ${borde} ${completa(t) && !activa ? 'text-celeste-claro' : ''}`}>
                T{i + 1}{completa(t) && ' ✓'}
              </button>
            );
          }
          if (variante === 'lista') {
            return (
              <button key={t.id} type="button" aria-pressed={activa} disabled={bloqueado} onClick={() => seleccionar(t)}
                className={`flex min-h-[48px] items-center justify-between gap-2 rounded-md bg-azul-noche px-4 text-left text-label-lg font-bold ${borde}`}>
                <span>T{i + 1} · {t.nombre}{completa(t) && ' ✓'}</span>
                <span className={activa ? '' : 'text-celeste-claro'}>{FILTROS[t.filtro].nombre} · {estado.participantes[t.filtro].length}</span>
              </button>
            );
          }
          const hechos = entregados(t);
          return (
            <button key={t.id} type="button" aria-pressed={activa} disabled={bloqueado} onClick={() => seleccionar(t)}
              className={`flex w-full flex-col gap-2 rounded-md bg-azul-noche p-3.5 text-left ${activa ? 'border-2 border-dorado-suave' : 'border border-plateado/25 hover:border-plateado/60'}`}>
              <span className="flex items-center justify-between gap-2">
                <span className={`text-label-lg font-bold ${activa ? 'text-dorado-suave' : ''}`}>{t.nombre}</span>
                <span className="rounded-full bg-azul-profundo px-2 py-0.5 text-label-sm font-semibold">{FILTROS[t.filtro].nombre}</span>
              </span>
              <span className={`text-label-sm font-semibold tabular-nums ${activa ? '' : 'text-celeste-claro'}`}>{hechos} de {t.premios.length} premios entregados</span>
              <span className="h-1.5 w-full overflow-hidden rounded-full bg-azul-profundo">
                <span className="block h-full rounded-full bg-dorado-suave" style={{ width: `${t.premios.length ? (hechos / t.premios.length) * 100 : 0}%` }} />
              </span>
            </button>
          );
        })}
      </div>
    </article>
  );

  const posicion = premio ? disponibles.findIndex((p) => p.id === premio.id) + 1 : 0;
  const flecha = (direccion: -1 | 1) => (
    <button type="button" aria-label={direccion < 0 ? 'Premio anterior' : 'Siguiente premio'} disabled={disponibles.length < 2 || bloqueado}
      onClick={() => despachar({ tipo: 'NAVEGAR_PREMIO', direccion })}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-plateado/35 bg-azul-noche hover:border-dorado-suave hover:text-dorado-suave">
      <Icono nombre={direccion < 0 ? 'chevron_left' : 'chevron_right'} className="text-[22px]" />
    </button>
  );
  const tarjetaPremio = (compacta: boolean) => (
    <article className={`${tarjeta} flex flex-col items-center gap-2 text-center ${compacta ? 'px-6 py-4' : 'p-6 md:min-h-[260px] md:justify-center'}`}>
      {!compacta && <span className="text-label-sm font-semibold uppercase tracking-wider">Premio</span>}
      <div className="my-1 flex w-full items-center justify-between gap-2">
        {flecha(-1)}
        <div>
          {compacta && <span className="text-label-sm font-semibold uppercase tracking-wider">Premio en juego</span>}
          <h3 className={`text-balance font-headline italic ${compacta ? 'text-headline-md' : 'text-display-lg-mobile md:text-[52px] md:leading-[60px]'}`}>
            {premio?.nombre ?? 'Sin premios pendientes'}
          </h3>
          {premio?.descripcion && <p className="text-body-md text-celeste-claro">{premio.descripcion}</p>}
        </div>
        {flecha(1)}
      </div>
      {!compacta && premio && <p className="text-body-md tabular-nums">{posicion} de {disponibles.length} en esta tanda</p>}
    </article>
  );

  const accion = pendiente ? (
    <article className="flex w-full flex-col items-center gap-4 rounded-lg border-2 border-dorado-suave bg-azul-profundo p-6 text-center">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-azul-noche px-2.5 py-1 text-label-sm font-semibold uppercase tracking-wider text-dorado-suave">
        <Icono nombre="star" lleno className="text-[14px]" />Ganador en pantalla
      </span>
      <h3 className="text-balance font-headline text-headline-lg">{pendiente.nombre}</h3>
      {pendiente.premio && <p className="-mt-2 text-body-md text-celeste-claro">{pendiente.premio}</p>}
      <div className="grid w-full grid-cols-2 gap-2">
        <button type="button" disabled={guardando} onClick={descartar}
          className="min-h-[48px] rounded-full border border-plateado text-label-lg font-bold transition-colors hover:border-dorado-suave hover:text-dorado-suave">No está</button>
        <button type="button" disabled={guardando} onClick={confirmar}
          className="min-h-[48px] rounded-full bg-dorado-suave text-label-lg font-bold text-azul-noche transition-colors hover:bg-blanco-nieve">Confirmar</button>
      </div>
    </article>
  ) : (
    <div className="flex w-full flex-col items-center gap-2">
      <button type="button" disabled={!puedeGirar} onClick={girar}
        className="flex h-16 w-full items-center justify-center gap-2 rounded-full bg-dorado-suave text-label-lg font-bold uppercase tracking-wider text-azul-noche transition-colors hover:bg-blanco-nieve md:h-[72px]">
        <Icono nombre="autorenew" className="text-[24px]" />
        {!premio ? 'Sorteo terminado' : elegibles === 0 ? 'Nadie puede ganar ahora' : 'Girar'}
      </button>
      {dispositivo === 'compu' && <span className="text-label-sm font-semibold text-celeste-claro">Espacio = Girar</span>}
    </div>
  );

  const ganadores = estado.ganadores;
  const filaGanador = (g: (typeof ganadores)[number], i: number | null) => (
    <li key={g.id} className="flex items-center justify-between gap-3 rounded-md border border-plateado/25 bg-azul-noche px-3 py-2">
      <span className="flex min-w-0 items-center gap-2 text-label-lg font-bold">
        {i !== null && <span className="text-label-sm text-dorado-suave tabular-nums">{String(i).padStart(2, '0')}</span>}
        <span className="truncate">{formatearNombre(g.nombre)}</span>
      </span>
      <span className="shrink-0 text-label-sm font-semibold text-celeste-claro">{g.premio ?? 'Sin premio'}</span>
    </li>
  );

  // ---------- Layouts ----------

  if (dispositivo === 'celular') {
    return <div className="flex flex-col gap-4">{tarjetaTanda('chips')}{tarjetaPremio(false)}{accion}</div>;
  }

  if (dispositivo === 'tablet') {
    return (
      <div className="grid grid-cols-[3fr_2fr] items-start gap-6">
        <div className="flex flex-col gap-6">{tarjetaPremio(false)}{accion}</div>
        <div className="flex flex-col gap-6">
          {tarjetaTanda('lista')}
          <article className={`${tarjeta} flex flex-col gap-3 p-5`}>
            <header className="flex items-center justify-between border-b border-plateado/25 pb-2">
              <h2 className="text-title-md font-semibold">Últimos ganadores</h2>
              <Icono nombre="emoji_events" className="text-[22px] text-dorado-suave" />
            </header>
            {ganadores.length === 0 && <p className="text-body-md text-celeste-claro">Todavía no hay ganadores.</p>}
            <ul className="flex flex-col gap-2">{ganadores.slice(0, 5).map((g) => filaGanador(g, null))}</ul>
          </article>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[3fr_5fr_3fr] items-start gap-5">
      {tarjetaTanda('progreso')}
      <section className="flex flex-col items-center gap-4" aria-label="Vista previa y control de giro">
        {/* Lo mismo que ve el público (sin sonido) */}
        {pantalla && <Ruleta nombres={pantalla.nombres} giro={pantalla.giro} className="w-[360px] max-w-full" />}
        {tarjetaPremio(true)}
        {accion}
      </section>
      <article className={`${tarjeta} flex flex-col gap-4 p-5`}>
        <header className="flex items-center justify-between border-b border-plateado/25 pb-3">
          <h2 className="text-title-md font-semibold">Historial</h2>
          <span className="rounded-full bg-azul-noche px-2.5 py-0.5 text-label-sm font-semibold tabular-nums">{ganadores.length}</span>
        </header>
        {ganadores.length === 0 && <p className="text-body-md text-celeste-claro">Todavía no hay ganadores.</p>}
        <ul className="flex max-h-[420px] flex-col gap-2 overflow-y-auto">
          {ganadores.map((g, i) => filaGanador(g, ganadores.length - i))}
        </ul>
        <button type="button" disabled={ganadores.length === 0} onClick={() => descargarCsv(estado)}
          className="min-h-[44px] rounded-full border border-plateado text-label-lg font-bold transition-colors hover:border-dorado-suave hover:text-dorado-suave">Exportar CSV</button>
      </article>
    </div>
  );
}

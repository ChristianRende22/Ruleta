/** Sección "Historial" (diseño Stitch control_historial): ganadores, CSV y opciones. */
import { FILTROS } from '../domain/datos';
import { formatearNombre } from '../domain/sorteo';
import type { Accion, EstadoSorteo } from '../domain/tipos';
import { Icono } from '../ui/Icono';

interface Props { estado: EstadoSorteo; despachar: (a: Accion) => Promise<unknown> }

/** CSV con comillas escapadas y BOM para que Excel respete tildes y ñ. */
export function ganadoresACsv(estado: EstadoSorteo): string {
  const celda = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const filas = [['#', 'Nombre', 'Filtro', 'Tanda', 'Premio', 'Fecha']].concat(
    [...estado.ganadores].reverse().map((g, i) => [
      String(i + 1), formatearNombre(g.nombre), FILTROS[g.filtro]?.nombre ?? '', g.tanda, g.premio ?? '',
      new Date(g.fechaISO).toLocaleString('es-SV'),
    ]),
  );
  return '﻿' + filas.map((f) => f.map(celda).join(',')).join('\r\n');
}

/** Descarga el CSV de ganadores (lo usa también el panel de compu). */
export function descargarCsv(estado: EstadoSorteo) {
  const url = URL.createObjectURL(new Blob([ganadoresACsv(estado)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ganadores-rifa-multicom.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export function Historial({ estado, despachar }: Props) {
  const total = estado.ganadores.length;
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-4">
      <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-plateado/35 bg-azul-profundo p-4">
        <span className="text-title-md font-semibold">Un premio por persona</span>
        {/* Switch accesible: es un checkbox real con apariencia de interruptor */}
        <input type="checkbox" role="switch" checked={estado.retiroAutomatico} onChange={() => despachar({ tipo: 'ALTERNAR_RETIRO' })}
          className="relative h-7 w-12 cursor-pointer appearance-none rounded-full border border-plateado/35 bg-azul-noche transition-colors checked:bg-dorado-suave
            after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-plateado after:transition-transform checked:after:translate-x-5 checked:after:bg-azul-noche" />
      </label>

      <section className="flex flex-col gap-3 rounded-lg border border-plateado/35 bg-azul-profundo p-4">
        <header className="flex items-center justify-between border-b border-plateado/25 pb-3">
          <h2 className="font-headline text-headline-lg">Ganadores</h2>
          <span className="rounded-full bg-azul-noche px-2.5 py-0.5 text-label-sm font-semibold text-dorado-suave">{total} {total === 1 ? 'registrado' : 'registrados'}</span>
        </header>
        {total === 0 && <p className="text-body-md text-celeste-claro">Todavía no hay ganadores.</p>}
        <ol className="flex flex-col gap-2">
          {estado.ganadores.map((g, i) => (
            <li key={g.id} className="flex items-center justify-between gap-3 rounded-md border border-plateado/25 bg-azul-noche px-3 py-2.5">
              <span className="flex min-w-0 items-center gap-2">
                <span className="text-label-sm font-semibold text-dorado-suave tabular-nums">{String(total - i).padStart(2, '0')}</span>
                <span className="truncate text-body-lg">{formatearNombre(g.nombre)}</span>
              </span>
              <span className="shrink-0 text-label-sm font-semibold text-celeste-claro">{g.premio ?? 'Sin premio'}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <button type="button" disabled={total === 0} onClick={() => descargarCsv(estado)}
          className="min-h-[48px] rounded-full border border-plateado text-label-lg font-bold transition-colors hover:border-dorado-suave hover:text-dorado-suave">Exportar CSV</button>
        <button type="button" onClick={() => { if (confirm('Se borran los ganadores y todos los premios vuelven a estar disponibles. Las tandas, premios y personas que editaste se conservan. ¿Seguro?')) void despachar({ tipo: 'REINICIAR' }); }}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-dorado-suave text-label-lg font-bold text-dorado-suave transition-colors hover:bg-dorado-suave hover:text-azul-noche">
          <Icono nombre="warning" className="text-[20px]" />Reiniciar sorteo
        </button>
      </div>
    </div>
  );
}

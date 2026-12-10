/** Sección "Personas" (diseño Stitch control_personas): un nombre por línea por filtro. */
import { useState } from 'react';
import { FILTROS } from '../domain/datos';
import { parsearLista } from '../domain/sorteo';
import type { Accion, EstadoSorteo, FiltroId } from '../domain/tipos';
import type { Dispositivo } from '../hooks/useDispositivo';

interface Props { dispositivo: Dispositivo; estado: EstadoSorteo; despachar: (a: Accion) => Promise<boolean> }

const IDS: FiltroId[] = ['filtro1', 'filtro2'];

export function Participantes({ dispositivo, estado, despachar }: Props) {
  const [textos, setTextos] = useState<Record<FiltroId, string>>({
    filtro1: estado.participantes.filtro1.join('\n'),
    filtro2: estado.participantes.filtro2.join('\n'),
  });
  const [mensaje, setMensaje] = useState<string | null>(null);
  const editar = (f: FiltroId, v: string) => { setTextos({ ...textos, [f]: v }); setMensaje(null); };

  // Un solo Guardar para ambos listados (como en el diseño)
  const guardar = async () => {
    for (const f of IDS) {
      if (!await despachar({ tipo: 'ACTUALIZAR_PARTICIPANTES', filtro: f, nombres: parsearLista(textos[f]) })) {
        setMensaje('No se pudo guardar. Revisa la conexión e intenta de nuevo.');
        return;
      }
    }
    setMensaje('✓ Listados guardados');
  };
  const restaurar = async () => {
    if (!confirm('¿Restaurar los dos listados tal como vienen en el Excel?')) return;
    for (const f of IDS) {
      if (!await despachar({ tipo: 'RESTAURAR_EXCEL', filtro: f })) {
        setMensaje('No se pudo restaurar. Revisa la conexión e intenta de nuevo.');
        return;
      }
    }
    setTextos({ filtro1: FILTROS.filtro1.participantes.join('\n'), filtro2: FILTROS.filtro2.participantes.join('\n') });
    setMensaje('✓ Listados del Excel restaurados');
  };

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-4">
      <div className={`grid gap-4 ${dispositivo === 'celular' ? '' : 'grid-cols-2'}`}>
        {IDS.map((f) => (
          <section key={f} className="flex flex-col gap-3 rounded-lg border border-plateado/35 bg-azul-profundo p-4">
            <header className="flex items-center justify-between">
              <h2 className="text-title-md font-bold">{FILTROS[f].nombre} ({parsearLista(textos[f]).length})</h2>
              <span className="rounded-full bg-azul-noche px-2.5 py-0.5 text-label-sm font-semibold">1 por línea</span>
            </header>
            <textarea aria-label={`Personas de ${FILTROS[f].nombre}`} value={textos[f]} onChange={(e) => editar(f, e.target.value)} spellCheck={false}
              rows={dispositivo === 'celular' ? 8 : 16}
              className="w-full rounded-md border border-plateado/35 bg-azul-noche p-3 text-body-lg leading-[28px] text-blanco-nieve focus:outline-none focus:ring-2 focus:ring-azul-principal" />
          </section>
        ))}
      </div>
      {mensaje && <p role="status" className="text-center text-label-lg font-semibold text-celeste-claro">{mensaje}</p>}
      <div className={`grid grid-cols-2 gap-3 ${dispositivo === 'celular' ? '' : 'ml-auto w-[420px]'}`}>
        <button type="button" onClick={restaurar}
          className="min-h-[48px] rounded-full border border-plateado text-label-lg font-bold transition-colors hover:border-dorado-suave hover:text-dorado-suave">Restaurar Excel</button>
        <button type="button" onClick={guardar}
          className="min-h-[48px] rounded-full bg-dorado-suave text-label-lg font-bold text-azul-noche transition-colors hover:bg-blanco-nieve">Guardar</button>
      </div>
    </div>
  );
}

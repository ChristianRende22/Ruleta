/**
 * Editor de tandas con cuadros por premio. Se trabaja sobre un BORRADOR y solo
 * se aplica al tocar "Guardar", para no cambiar el sorteo a medias.
 * Diseños Stitch control_tandas (celular), _tablet (2 columnas) y _desktop (3 columnas).
 */
import { useEffect, useState } from 'react';
import { FILTROS } from '../domain/datos';
import { validarTandas } from '../domain/sorteo';
import type { Accion, EstadoSorteo, FiltroId, TandaEntrada } from '../domain/tipos';
import type { Dispositivo } from '../hooks/useDispositivo';
import { Icono } from '../ui/Icono';

interface PremioBorrador { id: string | null; nombre: string; descripcion: string; entregado: boolean }
interface TandaBorrador { id: string; nombre: string; filtro: FiltroId; premios: PremioBorrador[] }

const clonar = (e: EstadoSorteo): TandaBorrador[] => e.tandas.map((t) => ({
  id: t.id, nombre: t.nombre, filtro: t.filtro,
  premios: t.premios.map((p) => ({ id: p.id, nombre: p.nombre, descripcion: p.descripcion, entregado: p.entregado })),
}));
const premioVacio = (): PremioBorrador => ({ id: null, nombre: '', descripcion: '', entregado: false });

interface Props { dispositivo: Dispositivo; estado: EstadoSorteo; despachar: (a: Accion) => Promise<boolean> }

export function EditorTandas({ dispositivo, estado, despachar }: Props) {
  const [borrador, setBorrador] = useState<TandaBorrador[]>(() => clonar(estado));
  const [sucio, setSucio] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  // Si el estado cambia desde otro lado y no hay cambios locales, refrescamos el borrador
  useEffect(() => { if (!sucio) setBorrador(clonar(estado)); }, [estado, sucio]);

  /** Aplica un cambio inmutable al borrador y lo marca como sucio. */
  const cambiar = (fn: (b: TandaBorrador[]) => TandaBorrador[]) => {
    setBorrador((b) => fn(structuredClone(b)));
    setSucio(true);
    setMensaje(null);
  };

  const mover = (i: number, d: -1 | 1) => cambiar((b) => { [b[i], b[i + d]] = [b[i + d], b[i]]; return b; });

  const guardar = async () => {
    const { tandas, errores } = validarTandas(borrador as TandaEntrada[]);
    if (errores.length) { setMensaje({ tipo: 'error', texto: errores.join(' ') }); return; }
    if (!await despachar({ tipo: 'ACTUALIZAR_TANDAS', tandas })) {
      setMensaje({ tipo: 'error', texto: 'No se pudo guardar. Revisa la conexión e intenta de nuevo.' });
      return;
    }
    setSucio(false);
    setMensaje({ tipo: 'ok', texto: '✓ Tandas guardadas' });
  };

  const agregarTanda = () => cambiar((b) => {
    const ultimo = b[b.length - 1];
    b.push({ id: `nueva-${crypto.randomUUID()}`, nombre: `Tanda ${b.length + 1}`, filtro: ultimo?.filtro === 'filtro1' ? 'filtro2' : 'filtro1', premios: [premioVacio()] });
    return b;
  });

  const campo = 'rounded-md border border-plateado/35 bg-azul-noche px-3 text-body-lg text-blanco-nieve focus:outline-none focus:ring-2 focus:ring-azul-principal';
  const botonIcono = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-plateado/35 bg-azul-noche hover:border-dorado-suave';
  const columnas = { celular: '', tablet: 'grid-cols-2', compu: 'grid-cols-3' }[dispositivo];
  const botonAgregarTanda = (
    <button type="button" onClick={agregarTanda}
      className="min-h-[48px] w-full rounded-lg border border-dashed border-celeste-claro px-5 text-label-lg font-bold text-celeste-claro hover:bg-azul-profundo/40">+ Agregar tanda</button>
  );

  return (
    <div className="flex flex-col gap-4 pb-24">
      {dispositivo === 'celular' && mensaje?.tipo === 'ok' && (
        <p role="status" className="mx-auto inline-flex items-center gap-1 rounded-full border border-plateado/35 px-4 py-1.5 text-label-lg font-semibold text-celeste-claro">{mensaje.texto}</p>
      )}

      <div className={`grid items-start gap-4 ${columnas}`}>
        {borrador.map((t, ti) => {
          const conEntregados = t.premios.some((p) => p.entregado);
          return (
            <section key={t.id} aria-label={t.nombre}
              className={`flex flex-col gap-3 rounded-lg bg-azul-profundo p-4 ${t.id === estado.tandaActivaId ? 'border-2 border-dorado-suave' : 'border border-plateado/35'}`}>
              {/* En celular el nombre va en su propia fila para que quepan filtro y botones */}
              <div className="flex flex-wrap items-center gap-1.5">
                <input aria-label="Nombre de la tanda" className={`${campo} h-11 min-w-0 ${dispositivo === 'celular' ? 'basis-full' : 'flex-1'}`} value={t.nombre}
                  onChange={(e) => cambiar((b) => { b[ti].nombre = e.target.value; return b; })} />
                <select aria-label="Filtro que juega" className={`${campo} h-11 pr-2 text-label-lg font-bold ${dispositivo === 'celular' ? 'mr-auto' : 'w-auto'}`} value={t.filtro}
                  onChange={(e) => cambiar((b) => { b[ti].filtro = e.target.value as FiltroId; return b; })}>
                  {(['filtro1', 'filtro2'] as const).map((f) => <option key={f} value={f}>{FILTROS[f].nombre}</option>)}
                </select>
                <button type="button" aria-label="Subir tanda" className={botonIcono} disabled={ti === 0} onClick={() => mover(ti, -1)}><Icono nombre="arrow_upward" className="text-[20px]" /></button>
                <button type="button" aria-label="Bajar tanda" className={botonIcono} disabled={ti === borrador.length - 1} onClick={() => mover(ti, 1)}><Icono nombre="arrow_downward" className="text-[20px]" /></button>
                <button type="button" aria-label="Eliminar tanda" className={botonIcono} disabled={conEntregados}
                  title={conEntregados ? 'Tiene premios entregados' : 'Eliminar tanda'}
                  onClick={() => { if (confirm(`¿Eliminar "${t.nombre}" y sus premios?`)) cambiar((b) => { b.splice(ti, 1); return b; }); }}>
                  <Icono nombre="close" className="text-[20px]" />
                </button>
              </div>

              <ul className="flex flex-col gap-2">
                {t.premios.map((p, pi) => (
                  <li key={pi} className={`flex h-12 items-center gap-2 rounded-md border border-plateado/35 bg-azul-noche pl-3 pr-1.5 ${p.entregado ? 'opacity-70' : ''}`}>
                    <input placeholder="Nombre del premio" aria-label={`Premio ${pi + 1}`} value={p.nombre} disabled={p.entregado}
                      className="h-full min-w-0 flex-1 bg-transparent text-body-lg text-blanco-nieve placeholder:text-plateado/50 focus:outline-none"
                      onChange={(e) => cambiar((b) => { b[ti].premios[pi].nombre = e.target.value; return b; })} />
                    {p.entregado ? (
                      <span className="shrink-0 rounded-full bg-azul-profundo px-2.5 py-0.5 text-label-sm font-semibold text-celeste-claro">Entregado</span>
                    ) : (
                      <button type="button" aria-label="Quitar premio" className="flex h-9 w-9 shrink-0 items-center justify-center text-celeste-claro hover:text-dorado-suave"
                        onClick={() => cambiar((b) => { b[ti].premios.splice(pi, 1); return b; })}>
                        <Icono nombre="close" className="text-[20px]" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => cambiar((b) => { b[ti].premios.push(premioVacio()); return b; })}
                className="min-h-[44px] rounded-md border border-dashed border-plateado/60 bg-azul-noche/30 text-label-lg font-bold hover:border-dorado-suave">+ Agregar premio</button>
            </section>
          );
        })}
      </div>

      {botonAgregarTanda}

      {/* Barra de guardar pegada abajo (encima de las pestañas en celular) */}
      <div className={`fixed right-0 z-10 flex items-center gap-3 border-t border-plateado/35 bg-azul-profundo px-6 py-3
        ${dispositivo === 'celular' ? 'bottom-[68px] left-0' : dispositivo === 'tablet' ? 'bottom-0 left-[88px]' : 'bottom-0 left-60'}`}>
        <span role="status" className="mr-auto text-label-lg font-semibold">
          {mensaje ? (
            <span className={`rounded-full border px-3 py-1 ${mensaje.tipo === 'ok' ? 'border-plateado/35 text-celeste-claro' : 'border-dorado-suave text-dorado-suave'}`}>{mensaje.texto}</span>
          ) : sucio && <span className="text-dorado-suave">Cambios sin guardar</span>}
        </span>
        <button type="button" disabled={!sucio} onClick={() => { setBorrador(clonar(estado)); setSucio(false); setMensaje(null); }}
          className="min-h-[44px] px-4 text-label-lg font-bold hover:text-dorado-suave">Descartar</button>
        <button type="button" disabled={!sucio} onClick={guardar}
          className="min-h-[48px] rounded-full bg-dorado-suave px-8 text-label-lg font-bold text-azul-noche transition-colors hover:bg-blanco-nieve">Guardar</button>
      </div>
    </div>
  );
}

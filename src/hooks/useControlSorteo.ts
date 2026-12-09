/**
 * Cerebro del control remoto. Cada acción:
 *  1) pasa por el reducer puro (estado nuevo),
 *  2) se guarda en sorteo_privado (solo admins),
 *  3) se proyecta a sorteo_pantalla (lo que ve el público, sin tandas).
 * El proyector escucha sorteo_pantalla por realtime y se actualiza solo.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  guardarPantalla, guardarPrivado, leerPantalla, leerPrivado, suscribirPantalla, suscribirPrivado,
} from '../data/repositorio';
import { estadoInicial, gajosRueda, premioActual, reducer } from '../domain/estado';
import { crearGiro, proyectarPantalla, type DatosPantalla } from '../domain/pantalla';
import { formatearNombre } from '../domain/sorteo';
import type { Accion, EstadoSorteo } from '../domain/tipos';

const nuevoId = () => crypto.randomUUID();

export function useControlSorteo(habilitado: boolean) {
  const [estado, setEstado] = useState<EstadoSorteo | null>(null);
  const [pantalla, setPantalla] = useState<DatosPantalla | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  // Refs para leer siempre el último valor dentro de callbacks async
  const estadoRef = useRef(estado);
  const pantallaRef = useRef(pantalla);
  estadoRef.current = estado;
  pantallaRef.current = pantalla;

  // Carga inicial (y siembra con el Excel si la base está vacía) + realtime
  useEffect(() => {
    if (!habilitado) return;
    let vivo = true;
    (async () => {
      try {
        let e = await leerPrivado();
        if (!e) { e = estadoInicial(); await guardarPrivado(e); }
        let p = await leerPantalla();
        if (!p) { p = proyectarPantalla(e); await guardarPantalla(p); }
        if (vivo) { setEstado(e); setPantalla(p); }
      } catch (err) {
        if (vivo) setError((err as Error).message);
      }
    })();
    // Si controlas desde dos dispositivos, ambos se mantienen sincronizados
    const c1 = suscribirPrivado((e) => setEstado(e));
    const c2 = suscribirPantalla((p) => setPantalla(p));
    return () => { vivo = false; c1(); c2(); };
  }, [habilitado]);

  /** Guarda privado y pantalla. Si falla, avisa y no deja la UI en un estado a medias. */
  const persistir = useCallback(async (e: EstadoSorteo, p: DatosPantalla) => {
    setGuardando(true);
    setError(null);
    try {
      await guardarPrivado(e);
      await guardarPantalla(p);
      setEstado(e);
      setPantalla(p);
    } catch (err) {
      setError(`No se pudo guardar: ${(err as Error).message}`);
    } finally {
      setGuardando(false);
    }
  }, []);

  const despachar = useCallback(async (accion: Accion) => {
    const e = estadoRef.current;
    if (!e) return;
    const nuevo = reducer(e, accion);
    await persistir(nuevo, proyectarPantalla(nuevo, pantallaRef.current));
  }, [persistir]);

  const pendiente = pantalla?.resultado?.estado === 'pendiente' ? pantalla.resultado : null;

  const girar = useCallback(async () => {
    const e = estadoRef.current;
    if (!e || pantallaRef.current?.resultado?.estado === 'pendiente') return;
    const r = crearGiro(e, nuevoId());
    if (!r) return;
    const base = proyectarPantalla(e, pantallaRef.current);
    await persistir(e, {
      ...base,
      giro: r.giro,
      resultado: {
        giroId: r.giro.id,
        nombre: formatearNombre(r.gajo.nombre),
        premio: premioActual(e)?.nombre ?? null,
        estado: 'pendiente',
      },
    });
  }, [persistir]);

  /** La persona está: se registra como ganadora del premio en juego. */
  const confirmar = useCallback(async () => {
    const e = estadoRef.current;
    const p = pantallaRef.current;
    if (!e || !p?.giro || p.resultado?.estado !== 'pendiente') return;
    // El gajo sale del mismo estado con que se calculó el giro (no cambia hasta confirmar)
    const gajo = gajosRueda(e)[p.giro.indice];
    const nuevo = reducer(e, {
      tipo: 'REGISTRAR_GANADOR', nombre: gajo.nombre, filtro: gajo.filtro, conPremio: true,
      id: nuevoId(), fechaISO: new Date().toISOString(),
    });
    await persistir(nuevo, proyectarPantalla(nuevo, { ...p, resultado: { ...p.resultado, estado: 'confirmado' } }));
  }, [persistir]);

  /** La persona no está: se descarta y se puede volver a girar. */
  const descartar = useCallback(async () => {
    const e = estadoRef.current;
    const p = pantallaRef.current;
    if (!e || !p?.resultado) return;
    await persistir(e, { ...p, resultado: { ...p.resultado, estado: 'descartado' } });
  }, [persistir]);

  return { estado, pantalla, pendiente, error, guardando, despachar, girar, confirmar, descartar };
}

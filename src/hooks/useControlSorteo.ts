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
  // Refs con el último valor, actualizadas JUNTO con el state (no al renderizar):
  // así una acción que va justo después de otra ya parte del estado nuevo.
  const estadoRef = useRef(estado);
  const pantallaRef = useRef(pantalla);
  const aplicarEstado = useCallback((e: EstadoSorteo) => { estadoRef.current = e; setEstado(e); }, []);
  const aplicarPantalla = useCallback((p: DatosPantalla) => { pantallaRef.current = p; setPantalla(p); }, []);
  // Cola: los guardados van uno detrás de otro, nunca dos a la vez
  const cola = useRef<Promise<unknown>>(Promise.resolve());
  const enCola = useCallback(<T,>(tarea: () => Promise<T>): Promise<T> => {
    const corrida = cola.current.then(tarea);
    cola.current = corrida.catch(() => undefined);
    return corrida;
  }, []);
  // Marcas de tiempo de lo que escribió ESTE dispositivo: su eco por realtime se
  // ignora (ya está aplicado y, si llega tarde, revertiría un cambio más nuevo)
  const propios = useRef(new Set<number>());

  // Carga inicial (y siembra con el Excel si la base está vacía) + realtime
  useEffect(() => {
    if (!habilitado) return;
    let vivo = true;
    (async () => {
      try {
        let e = await leerPrivado();
        if (!e) { e = estadoInicial(); propios.current.add(await guardarPrivado(e)); }
        let p = await leerPantalla();
        if (!p) { p = proyectarPantalla(e); propios.current.add(await guardarPantalla(p)); }
        if (vivo) { aplicarEstado(e); aplicarPantalla(p); }
      } catch (err) {
        if (vivo) setError((err as Error).message);
      }
    })();
    // Si controlas desde dos dispositivos, ambos se mantienen sincronizados
    const c1 = suscribirPrivado((e, t) => { if (!propios.current.has(t)) aplicarEstado(e); });
    const c2 = suscribirPantalla((p, t) => { if (!propios.current.has(t)) aplicarPantalla(p); });
    return () => { vivo = false; c1(); c2(); };
  }, [habilitado, aplicarEstado, aplicarPantalla]);

  /**
   * Guarda privado y pantalla. Devuelve si se guardó; si falla, avisa y la UI
   * sigue mostrando lo último que sí quedó guardado.
   */
  const persistir = useCallback(async (e: EstadoSorteo, p: DatosPantalla): Promise<boolean> => {
    setGuardando(true);
    setError(null);
    try {
      propios.current.add(await guardarPrivado(e));
      aplicarEstado(e);
      propios.current.add(await guardarPantalla(p));
      aplicarPantalla(p);
      return true;
    } catch (err) {
      setError(`No se pudo guardar: ${(err as Error).message}`);
      return false;
    } finally {
      setGuardando(false);
    }
  }, [aplicarEstado, aplicarPantalla]);

  const despachar = useCallback((accion: Accion) => enCola(async () => {
    const e = estadoRef.current;
    if (!e) return false;
    const nuevo = reducer(e, accion);
    // Al reiniciar también se limpia la pantalla (sin giro ni ganador anterior)
    const anterior = accion.tipo === 'REINICIAR' ? null : pantallaRef.current;
    return persistir(nuevo, proyectarPantalla(nuevo, anterior));
  }), [enCola, persistir]);

  const pendiente = pantalla?.resultado?.estado === 'pendiente' ? pantalla.resultado : null;

  const girar = useCallback(() => enCola(async () => {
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
  }), [enCola, persistir]);

  /** La persona está: se registra como ganadora del premio en juego. */
  const confirmar = useCallback(() => enCola(async () => {
    const e = estadoRef.current;
    const p = pantallaRef.current;
    if (!e || !p?.giro || p.resultado?.estado !== 'pendiente') return;
    // El gajo sale del mismo estado con que se calculó el giro (no cambia hasta confirmar)
    const gajos = gajosRueda(e);
    const gajo = gajos[p.giro.indice];
    // Si la rueda cambió desde el giro (p. ej. se editaron personas), no se puede saber quién era
    if (!gajo || gajos.length !== p.giro.n) {
      setError('La ruleta cambió después del giro. Marca "No está" y vuelve a girar.');
      return;
    }
    const nuevo = reducer(e, {
      tipo: 'REGISTRAR_GANADOR', nombre: gajo.nombre, filtro: gajo.filtro, conPremio: true,
      id: nuevoId(), fechaISO: new Date().toISOString(),
    });
    await persistir(nuevo, proyectarPantalla(nuevo, { ...p, resultado: { ...p.resultado, estado: 'confirmado' } }));
  }), [enCola, persistir]);

  /** La persona no está: se descarta y se puede volver a girar. */
  const descartar = useCallback(() => enCola(async () => {
    const e = estadoRef.current;
    const p = pantallaRef.current;
    if (!e || !p?.resultado) return;
    await persistir(e, { ...p, resultado: { ...p.resultado, estado: 'descartado' } });
  }), [enCola, persistir]);

  return { estado, pantalla, pendiente, error, guardando, despachar, girar, confirmar, descartar };
}

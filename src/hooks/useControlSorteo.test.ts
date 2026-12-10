// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { estadoInicial } from '../domain/estado';
import type { EstadoSorteo } from '../domain/tipos';

// Base de datos falsa: guarda lo último y deja disparar ecos de realtime a mano
const db = vi.hoisted(() => ({
  privado: null as unknown, pantalla: null as unknown, reloj: 1000,
  ecoPrivado: null as null | ((e: unknown, t: number) => void),
}));
vi.mock('../data/repositorio', () => ({
  leerPrivado: async () => db.privado,
  leerPantalla: async () => db.pantalla,
  guardarPrivado: async (e: unknown) => { await new Promise((r) => setTimeout(r, 5)); db.privado = e; return ++db.reloj; },
  guardarPantalla: async (p: unknown) => { db.pantalla = p; return ++db.reloj; },
  suscribirPrivado: (cb: (e: unknown, t: number) => void) => { db.ecoPrivado = cb; return () => {}; },
  suscribirPantalla: () => () => {},
}));

const { useControlSorteo } = await import('./useControlSorteo');

describe('useControlSorteo', () => {
  it('dos cambios seguidos se guardan los dos (el segundo parte del primero)', async () => {
    db.privado = estadoInicial();
    const { result } = renderHook(() => useControlSorteo(true));
    await waitFor(() => expect(result.current.estado).not.toBeNull());

    await act(async () => {
      // Igual que "Guardar" en Personas: dos acciones una tras otra sin re-render entre medio
      await Promise.all([
        result.current.despachar({ tipo: 'ACTUALIZAR_PARTICIPANTES', filtro: 'filtro1', nombres: ['Ana'] }),
        result.current.despachar({ tipo: 'ACTUALIZAR_PARTICIPANTES', filtro: 'filtro2', nombres: ['Beto'] }),
      ]);
    });
    const guardado = db.privado as EstadoSorteo;
    expect(guardado.participantes).toEqual({ filtro1: ['Ana'], filtro2: ['Beto'] });
    expect(result.current.estado?.participantes).toEqual({ filtro1: ['Ana'], filtro2: ['Beto'] });
  });

  it('un eco atrasado de un guardado propio no revierte el estado', async () => {
    db.privado = estadoInicial();
    const { result } = renderHook(() => useControlSorteo(true));
    await waitFor(() => expect(result.current.estado).not.toBeNull());
    await act(async () => { await result.current.despachar({ tipo: 'ACTUALIZAR_PARTICIPANTES', filtro: 'filtro1', nombres: ['Ana'] }); });
    const marcaPrimero = db.reloj - 1; // guardarPrivado del primer cambio
    const primero = db.privado;
    await act(async () => { await result.current.despachar({ tipo: 'ACTUALIZAR_PARTICIPANTES', filtro: 'filtro1', nombres: ['Ana', 'Carla'] }); });

    act(() => db.ecoPrivado?.(primero, marcaPrimero));
    expect(result.current.estado?.participantes.filtro1).toEqual(['Ana', 'Carla']);
  });

  it('avisa si no se pudo guardar', async () => {
    db.privado = estadoInicial();
    const { result } = renderHook(() => useControlSorteo(true));
    await waitFor(() => expect(result.current.estado).not.toBeNull());
    const repo = await import('../data/repositorio');
    vi.spyOn(repo, 'guardarPrivado').mockRejectedValueOnce(new Error('sin red'));
    let ok = true;
    await act(async () => { ok = await result.current.despachar({ tipo: 'ALTERNAR_RETIRO' }); });
    expect(ok).toBe(false);
    expect(result.current.error).toContain('sin red');
  });
});

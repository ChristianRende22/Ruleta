import { describe, expect, it } from 'vitest';
import { FILTROS } from './datos.ts';
import { esElegible, estadoInicial, gajosRueda, premioActual, reducer, tandaActiva } from './estado.ts';
import type { Accion, FiltroId } from './tipos.ts';

const F1 = [...FILTROS.filtro1.participantes];
const F2 = [...FILTROS.filtro2.participantes];
const ganar = (nombre: string, filtro: FiltroId, conPremio = true): Accion => ({
  tipo: 'REGISTRAR_GANADOR', nombre, filtro, conPremio, id: `g-${nombre}`, fechaISO: '2026-12-20T20:00:00.000Z',
});

describe('datos del Excel', () => {
  it('listados completos y sin repetidos entre filtros', () => {
    expect(F1).toHaveLength(19);
    expect(F2).toHaveLength(18);
    expect(new Set([...F1, ...F2]).size).toBe(37);
  });
});

describe('sorteo por tandas', () => {
  it('estado inicial: 4 tandas F1, F2, F1, F2 y arranca en la Tanda 1', () => {
    const e = estadoInicial();
    expect(e.tandas.map((t) => t.filtro)).toEqual(['filtro1', 'filtro2', 'filtro1', 'filtro2']);
    expect(e.tandas[1].premios[0].nombre).toBe('Televisor');
    expect(premioActual(e)?.nombre).toBe('Premio 1');
  });

  it('la rueda muestra a los 37, pero en Tanda 1 solo el Filtro 1 es elegible', () => {
    const gajos = gajosRueda(estadoInicial());
    expect(gajos).toHaveLength(37);
    expect(gajos.filter((g) => g.elegible).every((g) => g.filtro === 'filtro1')).toBe(true);
    expect(gajos.filter((g) => g.elegible)).toHaveLength(19);
    expect([gajos[0].filtro, gajos[1].filtro]).toEqual(['filtro1', 'filtro2']);
  });

  it('quien gana sale de la rueda y los demás se quedan', () => {
    const e = reducer(estadoInicial(), ganar(F1[0], 'filtro1'));
    const gajos = gajosRueda(e);
    expect(gajos).toHaveLength(36);
    expect(gajos.map((g) => g.nombre)).not.toContain(F1[0]);
  });

  it('sin "un premio por persona" el ganador sigue en la rueda', () => {
    let e = reducer(estadoInicial(), { tipo: 'ALTERNAR_RETIRO' });
    e = reducer(e, ganar(F1[0], 'filtro1'));
    expect(gajosRueda(e)).toHaveLength(37);
    expect(gajosRueda(e)[0]).toMatchObject({ nombre: F1[0], gano: true, elegible: true });
  });

  it('no registra a alguien del filtro que no juega', () => {
    const e0 = estadoInicial();
    expect(reducer(e0, ganar(F2[0], 'filtro2'))).toBe(e0);
  });

  it('ganar entrega el premio, avanza y el ganador ya no es elegible', () => {
    const e1 = reducer(estadoInicial(), ganar(F1[0], 'filtro1'));
    expect(e1.ganadores[0]).toMatchObject({ premio: 'Premio 1', tanda: 'Tanda 1' });
    expect(premioActual(e1)?.nombre).toBe('Premio 2');
    expect(e1.participantes.filtro1).toHaveLength(19);
    expect(esElegible(e1, F1[0], 'filtro1')).toBe(false);
  });

  it('al terminar la Tanda 1 pasa sola a la Tanda 2 (Filtro 2, tele)', () => {
    let e = estadoInicial();
    F1.slice(0, 3).forEach((n) => { e = reducer(e, ganar(n, 'filtro1')); });
    expect(tandaActiva(e)?.id).toBe('tanda-1');
    expect(premioActual(e)?.nombre).toBe('Televisor');
    expect(gajosRueda(e).filter((g) => g.elegible).every((g) => g.filtro === 'filtro2')).toBe(true);
  });

  it('recorrido completo F1 -> F2 -> F1 -> F2 y luego nadie es elegible', () => {
    let e = estadoInicial();
    let i1 = 0, i2 = 0;
    const orden: string[] = [];
    while (tandaActiva(e)) {
      const t = tandaActiva(e)!;
      orden.push(t.nombre);
      e = reducer(e, ganar(t.filtro === 'filtro1' ? F1[i1++] : F2[i2++], t.filtro));
    }
    expect(e.ganadores).toHaveLength(10);
    expect([...new Set(orden)]).toEqual(['Tanda 1', 'Tanda 2', 'Tanda 3', 'Tanda 4']);
    expect(gajosRueda(e)).toHaveLength(27);
    expect(gajosRueda(e).some((g) => g.elegible)).toBe(false);
  });

  it('sin "un premio por persona" puede volver a ganar', () => {
    let e = reducer(estadoInicial(), { tipo: 'ALTERNAR_RETIRO' });
    e = reducer(e, ganar(F1[0], 'filtro1'));
    expect(esElegible(e, F1[0], 'filtro1')).toBe(true);
  });

  it('seleccionar tanda a mano y navegar premios', () => {
    let e = reducer(estadoInicial(), { tipo: 'SELECCIONAR_TANDA', tandaId: 'tanda-1' });
    expect(premioActual(e)?.nombre).toBe('Televisor');
    e = reducer(estadoInicial(), { tipo: 'NAVEGAR_PREMIO', direccion: -1 });
    expect(premioActual(e)?.nombre).toBe('Premio 3');
  });
});

describe('editor de tandas', () => {
  it('mover una tanda conserva sus entregados y la tanda en curso', () => {
    let e = reducer(estadoInicial(), ganar(F1[0], 'filtro1'));
    const [t0, t1] = e.tandas;
    e = reducer(e, { tipo: 'ACTUALIZAR_TANDAS', tandas: [t1, t0] });
    expect(e.tandas[1].premios[0].entregado).toBe(true);
    expect(e.tandas[0].premios[0].entregado).toBe(false);
    expect(tandaActiva(e)?.nombre).toBe('Tanda 1');
  });

  it('una tanda nueva arranca sin entregados', () => {
    let e = reducer(estadoInicial(), ganar(F1[0], 'filtro1'));
    e = reducer(e, { tipo: 'ACTUALIZAR_TANDAS', tandas: [
      { id: 'nueva-1', nombre: 'Extra', filtro: 'filtro1', premios: [{ nombre: 'Premio 1' }] }, ...e.tandas,
    ] });
    expect(e.tandas[0].premios[0].entregado).toBe(false);
    expect(e.tandas[1].premios[0].entregado).toBe(true);
  });

  it('actualizar y restaurar participantes', () => {
    let e = reducer(estadoInicial(), { tipo: 'ACTUALIZAR_PARTICIPANTES', filtro: 'filtro2', nombres: ['A', 'B'] });
    expect(gajosRueda(e)).toHaveLength(21);
    e = reducer(e, { tipo: 'RESTAURAR_EXCEL', filtro: 'filtro2' });
    expect(e.participantes.filtro2).toHaveLength(18);
  });
});

describe('reiniciar el sorteo', () => {
  it('borra ganadores y entregas pero conserva tandas, premios, personas y opciones editadas', () => {
    let e = reducer(estadoInicial(), { tipo: 'ACTUALIZAR_PARTICIPANTES', filtro: 'filtro1', nombres: ['Ana', 'Beto', F1[0]] });
    e = reducer(e, { tipo: 'ACTUALIZAR_TANDAS', tandas: [
      { nombre: 'Primera', filtro: 'filtro1', premios: [{ nombre: 'Bicicleta' }, { nombre: 'Licuadora' }] },
      { nombre: 'Segunda', filtro: 'filtro2', premios: [{ nombre: 'Televisor' }] },
    ] });
    e = reducer(e, { tipo: 'ALTERNAR_RETIRO' });
    e = reducer(e, ganar('Ana', 'filtro1'));
    e = reducer(e, ganar('Beto', 'filtro1'));
    expect(tandaActiva(e)?.nombre).toBe('Segunda');

    e = reducer(e, { tipo: 'REINICIAR' });
    expect(e.ganadores).toEqual([]);
    expect(e.participantes.filtro1).toEqual(['Ana', 'Beto', F1[0]]);
    expect(e.tandas.map((t) => t.nombre)).toEqual(['Primera', 'Segunda']);
    expect(e.tandas.flatMap((t) => t.premios).every((p) => !p.entregado)).toBe(true);
    expect(e.retiroAutomatico).toBe(false);
    expect(tandaActiva(e)?.nombre).toBe('Primera');
    expect(premioActual(e)?.nombre).toBe('Bicicleta');
  });
});

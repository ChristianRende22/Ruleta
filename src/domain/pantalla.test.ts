import { describe, expect, it } from 'vitest';
import { FILTROS } from './datos.ts';
import { estadoInicial, gajosRueda, reducer } from './estado.ts';
import { crearGiro, proyectarPantalla } from './pantalla';

describe('proyectarPantalla', () => {
  it('no filtra tandas ni filtros al público', () => {
    const json = JSON.stringify(proyectarPantalla(estadoInicial())).toLowerCase();
    expect(json).not.toContain('tanda');
    expect(json).not.toContain('filtro');
  });

  it('muestra los 37 nombres formateados y el premio en juego', () => {
    const d = proyectarPantalla(estadoInicial());
    expect(d.nombres).toHaveLength(37);
    expect(d.nombres[0]).toBe('Damaris Santo');
    expect(d.premio?.nombre).toBe('Premio 1');
    expect(d.premiosPendientes).toBe(10);
  });

  it('saca de la rueda a quien ya ganó y conserva el giro anterior', () => {
    const nombre = FILTROS.filtro1.participantes[0];
    const e = reducer(estadoInicial(), {
      tipo: 'REGISTRAR_GANADOR', nombre, filtro: 'filtro1', conPremio: true, id: 'g1', fechaISO: '2026-12-20T20:00:00Z',
    });
    const giro = { id: 'x', indice: 0, n: 37, desfase: 0 };
    const d = proyectarPantalla(e, { ...proyectarPantalla(e), giro });
    expect(d.nombres).toHaveLength(36);
    expect(d.nombres).not.toContain('Damaris Santo');
    expect(d.ganadores[0]).toEqual({ id: 'g1', nombre: 'Damaris Santo', premio: 'Premio 1' });
    expect(d.giro).toEqual(giro);
  });
});

describe('crearGiro', () => {
  it('siempre cae en un gajo elegible de la tanda activa', () => {
    const e = estadoInicial();
    const gajos = gajosRueda(e);
    for (let i = 0; i < 300; i++) {
      const r = crearGiro(e, `g${i}`)!;
      expect(gajos[r.giro.indice].elegible).toBe(true);
      expect(r.gajo.filtro).toBe('filtro1');
      expect(Math.abs(r.giro.desfase)).toBeLessThanOrEqual(0.35);
      expect(r.giro.n).toBe(37);
    }
  });

  it('devuelve null si nadie puede ganar', () => {
    const e = { ...estadoInicial(), tandaActivaId: null };
    expect(crearGiro(e, 'g')).toBeNull();
  });
});

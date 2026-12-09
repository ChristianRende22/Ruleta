import { describe, expect, it } from 'vitest';
import { estadoInicial, reducer } from '../domain/estado';
import { ganadoresACsv } from './Historial';

describe('ganadoresACsv', () => {
  it('exporta con BOM, encabezados y comillas escapadas', () => {
    const e = reducer(
      { ...estadoInicial(), tandas: estadoInicial().tandas.map((t, i) => (i === 0 ? { ...t, premios: [{ ...t.premios[0], nombre: 'TV "50"' }] } : t)) },
      { tipo: 'REGISTRAR_GANADOR', nombre: 'DAMARIS SANTO', filtro: 'filtro1', conPremio: true, id: 'g1', fechaISO: '2026-12-20T20:00:00Z' },
    );
    const csv = ganadoresACsv(e);
    expect(csv.startsWith('﻿"#","Nombre","Filtro","Tanda","Premio","Fecha"')).toBe(true);
    expect(csv).toContain('"Damaris Santo","Filtro 1","Tanda 1","TV ""50"""');
  });
});

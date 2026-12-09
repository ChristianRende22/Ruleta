import { describe, expect, it } from 'vitest';
import {
  calcularRotacionFinal, elegirIndiceElegible, enteroAleatorio, formatearNombre, indiceEnPuntero,
  intercalar, parsearLista, validarTandas,
} from './sorteo.ts';

describe('enteroAleatorio', () => {
  it('devuelve valores en [0, max)', () => {
    for (let i = 0; i < 2000; i++) {
      const x = enteroAleatorio(19);
      expect(Number.isInteger(x) && x >= 0 && x < 19).toBe(true);
    }
  });

  it('rechaza max inválido', () => {
    expect(() => enteroAleatorio(0)).toThrow(RangeError);
    expect(() => enteroAleatorio(2.5)).toThrow(RangeError);
  });

  it('descarta el tramo sesgado (rejection sampling)', () => {
    const valores = [4294967295, 7]; // con max=3 el límite es 4294967295: se descarta
    expect(enteroAleatorio(3, (arr) => { arr[0] = valores.shift()!; })).toBe(7 % 3);
    expect(valores).toHaveLength(0);
  });

  it('es aproximadamente uniforme', () => {
    const n = 18, vueltas = 180000, conteo = new Array(n).fill(0);
    for (let i = 0; i < vueltas; i++) conteo[enteroAleatorio(n)]++;
    for (const c of conteo) expect(Math.abs(c - vueltas / n) / (vueltas / n)).toBeLessThan(0.08);
  });
});

describe('elegirIndiceElegible', () => {
  it('solo devuelve gajos elegibles', () => {
    const items = [{ elegible: false }, { elegible: true }, { elegible: false }, { elegible: true }];
    for (let i = 0; i < 500; i++) expect([1, 3]).toContain(elegirIndiceElegible(items));
    expect(elegirIndiceElegible(items, () => 0)).toBe(1);
    expect(elegirIndiceElegible(items, () => 1)).toBe(3);
    expect(elegirIndiceElegible([{ elegible: false }])).toBe(-1);
  });

  it('reparte parejo entre elegibles', () => {
    const items = Array.from({ length: 37 }, (_, i) => ({ elegible: i % 2 === 0 }));
    const conteo: Record<number, number> = {};
    for (let i = 0; i < 95000; i++) { const x = elegirIndiceElegible(items); conteo[x] = (conteo[x] ?? 0) + 1; }
    expect(Object.keys(conteo)).toHaveLength(19);
    for (const c of Object.values(conteo)) expect(Math.abs(c - 5000) / 5000).toBeLessThan(0.08);
  });
});

describe('geometría de la ruleta', () => {
  it('calcularRotacionFinal deja el segmento elegido bajo el puntero', () => {
    for (const n of [1, 2, 3, 7, 18, 37]) {
      let rot = 0;
      for (let i = 0; i < n; i++) {
        for (const desfase of [-0.4, 0, 0.4]) {
          rot = calcularRotacionFinal(rot, i, n, { vueltas: 5, desfase });
          expect(indiceEnPuntero(rot, n)).toBe(i);
        }
      }
    }
  });

  it('siempre gira hacia adelante con las vueltas pedidas', () => {
    const final = calcularRotacionFinal(1234.5, 3, 18, { vueltas: 7 });
    expect(final - 1234.5).toBeGreaterThanOrEqual(7 * 360);
    expect(final - 1234.5).toBeLessThan(8 * 360);
  });

  it('valida el índice y limita el desfase', () => {
    expect(indiceEnPuntero(calcularRotacionFinal(0, 0, 4, { vueltas: 0, desfase: 5 }), 4)).toBe(0);
    expect(() => calcularRotacionFinal(0, 4, 4)).toThrow(RangeError);
  });

  it('sin girar, arriba está el segmento 0', () => {
    expect(indiceEnPuntero(0, 18)).toBe(0);
    expect(indiceEnPuntero(10, 18)).toBe(17);
  });
});

describe('utilidades', () => {
  it('intercalar alterna aunque tengan distinto largo', () => {
    expect(intercalar(['a1', 'a2', 'a3'], ['b1', 'b2'])).toEqual(['a1', 'b1', 'a2', 'b2', 'a3']);
  });

  it('formatearNombre', () => {
    expect(formatearNombre('DAMARIS SANTO')).toBe('Damaris Santo');
    expect(formatearNombre('JOSE GONZALEZ IT')).toBe('Jose Gonzalez IT');
    expect(formatearNombre('  ROMAN   (BAC) ')).toBe('Roman (BAC)');
    expect(formatearNombre('ÁNGEL ÑUÑEZ')).toBe('Ángel Ñuñez');
  });

  it('parsearLista limpia vacíos y duplicados', () => {
    expect(parsearLista('ANA\n\n  ana \r\nLUIS   PEREZ\n')).toEqual(['ANA', 'LUIS PEREZ']);
  });
});

describe('validarTandas', () => {
  it('limpia cuadros vacíos y espacios', () => {
    const { tandas, errores } = validarTandas([{ id: 'tanda-0', nombre: '  Tanda   1 ', filtro: 'filtro1', premios: [
      { nombre: ' Camioneta ', descripcion: ' 4x4 ' }, { nombre: '   ', descripcion: '' },
    ] }]);
    expect(errores).toEqual([]);
    expect(tandas[0].nombre).toBe('Tanda 1');
    expect(tandas[0].premios).toEqual([{ nombre: 'Camioneta', descripcion: '4x4' }]);
  });

  it('reporta errores', () => {
    expect(validarTandas([]).errores).toEqual(['Necesitas al menos una tanda.']);
    // @ts-expect-error filtro inválido a propósito
    const { errores } = validarTandas([{ nombre: '', filtro: 'filtro3', premios: [{ nombre: '' }] }]);
    expect(errores).toHaveLength(3);
  });

  it('conserva premios entregados aunque queden sin nombre', () => {
    const { tandas } = validarTandas([{ nombre: 'T', filtro: 'filtro2', premios: [{ nombre: '', entregado: true }] }]);
    expect(tandas[0].premios).toHaveLength(1);
  });
});

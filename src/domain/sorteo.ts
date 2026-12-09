/**
 * Lógica pura del sorteo: azar, geometría de la ruleta y utilidades de texto.
 * Sin React ni DOM (Single Responsibility): se testea con Vitest y se puede
 * defender que el sorteo es justo sin abrir el navegador.
 */
import type { TandaEntrada } from './tipos.ts';

const UINT32_RANGO = 0x100000000; // 2^32

export type FuenteAzar = (buffer: Uint32Array<ArrayBuffer>) => void;

/**
 * Entero aleatorio uniforme en [0, max).
 * - crypto.getRandomValues en vez de Math.random (no predecible).
 * - Rejection sampling para evitar el sesgo de módulo: si 2^32 no es múltiplo
 *   de max, se descartan los valores del tramo final incompleto.
 */
export function enteroAleatorio(max: number, fuente?: FuenteAzar): number {
  if (!Number.isInteger(max) || max <= 0) throw new RangeError('max debe ser un entero mayor que 0');
  const llenar: FuenteAzar = fuente ?? ((arr) => { globalThis.crypto.getRandomValues(arr); });
  const limite = Math.floor(UINT32_RANGO / max) * max;
  const buffer = new Uint32Array(new ArrayBuffer(4));
  let x: number;
  do {
    llenar(buffer);
    x = buffer[0];
  } while (x >= limite);
  return x % max;
}

/** Elige uniformemente un índice SOLO entre los gajos elegibles; -1 si no hay. */
export function elegirIndiceElegible(items: { elegible: boolean }[], azar: (max: number) => number = enteroAleatorio): number {
  const indices: number[] = [];
  items.forEach((it, i) => { if (it.elegible) indices.push(i); });
  if (indices.length === 0) return -1;
  return indices[azar(indices.length)];
}

export const normalizar = (grados: number) => ((grados % 360) + 360) % 360;

/**
 * Segmento bajo el puntero (arriba) con la rueda girada `rotacion` grados en
 * sentido horario. El segmento i ocupa [i*s, (i+1)*s) desde las 12 en punto.
 */
export function indiceEnPuntero(rotacion: number, n: number): number {
  const s = 360 / n;
  return Math.floor(normalizar(-rotacion) / s) % n;
}

/**
 * Rotación acumulada final para que `indice` quede bajo el puntero.
 * Siempre gira hacia adelante (vueltas completas + lo que falte).
 * desfase: fracción del segmento en [-0.4, 0.4] para que no caiga siempre al centro.
 */
export function calcularRotacionFinal(
  rotacionActual: number, indice: number, n: number,
  { vueltas = 6, desfase = 0 }: { vueltas?: number; desfase?: number } = {},
): number {
  if (indice < 0 || indice >= n) throw new RangeError('indice fuera de rango');
  const d = Math.max(-0.4, Math.min(0.4, desfase));
  const s = 360 / n;
  const objetivo = indice * s + s / 2 + d * s;
  let delta = normalizar(-objetivo) - normalizar(rotacionActual);
  if (delta < 0) delta += 360;
  return rotacionActual + vueltas * 360 + delta;
}

/** [a1, b1, a2, b2, ...]: reparte los dos filtros por toda la rueda. */
export function intercalar<T>(a: readonly T[], b: readonly T[]): T[] {
  const salida: T[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i < a.length) salida.push(a[i]);
    if (i < b.length) salida.push(b[i]);
  }
  return salida;
}

const SIGLAS = new Set(['IT']);
/** "JOSE GONZALEZ IT" -> "Jose Gonzalez IT", "ROMAN (BAC)" -> "Roman (BAC)". */
export function formatearNombre(crudo: string): string {
  return String(crudo).trim().split(/\s+/).filter(Boolean).map((tok) => {
    if (/^\(.*\)$/.test(tok) || SIGLAS.has(tok.toUpperCase())) return tok.toUpperCase();
    const minus = tok.toLocaleLowerCase('es');
    return minus.charAt(0).toLocaleUpperCase('es') + minus.slice(1);
  }).join(' ');
}

/** Texto de textarea (un nombre por línea) a lista limpia, sin duplicados. */
export function parsearLista(texto: string): string[] {
  const vistos = new Set<string>();
  const salida: string[] = [];
  for (const linea of String(texto).split(/\r?\n/)) {
    const limpio = linea.trim().replace(/\s+/g, ' ');
    if (!limpio) continue;
    const clave = limpio.toLocaleUpperCase('es');
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    salida.push(limpio);
  }
  return salida;
}

/** Valida y limpia el borrador del editor de tandas. Si hay errores no se guarda. */
export function validarTandas(borrador: TandaEntrada[]): { tandas: TandaEntrada[]; errores: string[] } {
  const errores: string[] = [];
  const limpiar = (v: unknown) => String(v ?? '').trim().replace(/\s+/g, ' ');
  const tandas = borrador.map((t, i) => {
    const nombre = limpiar(t.nombre);
    const etiqueta = nombre || `Tanda #${i + 1}`;
    if (!nombre) errores.push(`La tanda #${i + 1} necesita un nombre.`);
    if (t.filtro !== 'filtro1' && t.filtro !== 'filtro2') errores.push(`${etiqueta}: elige Filtro 1 o Filtro 2.`);
    const premios = (t.premios ?? [])
      .map((p) => ({ ...p, nombre: limpiar(p.nombre), descripcion: String(p.descripcion ?? '').trim() }))
      .filter((p) => p.nombre || p.entregado);
    if (premios.length === 0) errores.push(`${etiqueta} no tiene premios.`);
    return { ...t, nombre, premios };
  });
  if (tandas.length === 0) errores.push('Necesitas al menos una tanda.');
  return { tandas, errores };
}

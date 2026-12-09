/**
 * Contrato entre el control (celular) y la pantalla del proyector.
 *
 * La pantalla SOLO recibe esto: nombres, premio en juego, ganadores y la orden
 * de giro. Nunca tandas ni filtros, así nadie puede verlos aunque abra la
 * consola del navegador del proyector. El estado completo vive en
 * sorteo_privado, protegido con RLS (solo admins).
 */
import { gajosRueda, premioActual, premiosPendientesTotal } from './estado.ts';
import { elegirIndiceElegible, enteroAleatorio, formatearNombre } from './sorteo.ts';
import type { EstadoSorteo, Gajo } from './tipos.ts';

export interface Giro {
  id: string;
  /** Gajo donde debe caer la rueda. */
  indice: number;
  /** Cantidad de gajos al momento del giro (la pantalla valida que coincida). */
  n: number;
  /** Fracción del gajo en [-0.35, 0.35] para que no caiga siempre al centro. */
  desfase: number;
}

export interface Resultado {
  giroId: string;
  nombre: string;
  premio: string | null;
  estado: 'pendiente' | 'confirmado' | 'descartado';
}

export interface DatosPantalla {
  nombres: string[];
  premio: { nombre: string; descripcion: string } | null;
  premiosPendientes: number;
  ganadores: { id: string; nombre: string; premio: string | null }[];
  giro: Giro | null;
  resultado: Resultado | null;
}

/** Arma lo que ve el público a partir del estado privado. */
export function proyectarPantalla(estado: EstadoSorteo, anterior?: DatosPantalla | null): DatosPantalla {
  const premio = premioActual(estado);
  return {
    nombres: gajosRueda(estado).map((g) => (g.gano ? '★ ' : '') + formatearNombre(g.nombre)),
    premio: premio ? { nombre: premio.nombre, descripcion: premio.descripcion } : null,
    premiosPendientes: premiosPendientesTotal(estado),
    ganadores: estado.ganadores.map((g) => ({ id: g.id, nombre: formatearNombre(g.nombre), premio: g.premio })),
    giro: anterior?.giro ?? null,
    resultado: anterior?.resultado ?? null,
  };
}

/**
 * Decide el ganador ANTES de animar (azar criptográfico, solo entre elegibles
 * de la tanda activa). La pantalla solo anima hasta ese gajo.
 */
export function crearGiro(
  estado: EstadoSorteo, id: string, azar: (max: number) => number = enteroAleatorio,
): { giro: Giro; gajo: Gajo } | null {
  const gajos = gajosRueda(estado);
  const indice = elegirIndiceElegible(gajos, azar);
  if (indice < 0) return null;
  const desfase = (azar(71) - 35) / 100;
  return { giro: { id, indice, n: gajos.length, desfase }, gajo: gajos[indice] };
}

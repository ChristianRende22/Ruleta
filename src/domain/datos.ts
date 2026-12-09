/**
 * Listados de RIFA.xlsx (hoja LISTADO, "INVITADOS RIFA").
 * La hoja "Hoja1 (2)" son mesas y no se usa.
 * Typos conocidos del Excel: "ELVIS HERNADEZ", "RABINDRANTH MEDINA".
 * Cuando conectemos Supabase, esto queda solo como semilla inicial.
 */
import type { FiltroId, TandaEntrada } from './tipos.ts';

export const FILTRO_1 = [
  'DAMARIS SANTO', 'ILEANA MONTERROSA', 'JOSE GONZALEZ IT', 'BEATRIZ HENRIQUEZ', 'CARLOS SERPAS',
  'MARCELO MELENDEZ', 'ROMAN (BAC)', 'ELVIS HERNADEZ', 'ANTONIO MARTINEZ', 'ARTURO GRANADOS',
  'ORLANDO MARROQUIN', 'JENIFFER FRANCO', 'HELEN FLORES', 'JHONY PORTILLO', 'IRVING RIVERA',
  'RABINDRANTH MEDINA', 'LIGIA LIMA', 'GEOVANNY CASTILLO', 'RODRIGO GONZALEZ',
] as const;

export const FILTRO_2 = [
  'DANY HENRIQUEZ', 'WILLIAMS RAUDA', 'KENIA GONZALEZ', 'LAURA ZECENA', 'ELIA MUNGUIA',
  'JONATHAN RIVERA', 'CARLOS HERNANDEZ', 'WILLIAM SANCHEZ', 'MOISES CHAVEZ', 'ANGEL BONIFACIO',
  'ALEXIS RAUDA', 'MANUEL MARIAS', 'JAIME ASCENCIO', 'NOE ALVARADO', 'NERI SARMIENTO',
  'ISRAEL BARRERA', 'EDUARDO HERRERA', 'MELVIN BAC',
] as const;

export const FILTROS: Record<FiltroId, { id: FiltroId; nombre: string; participantes: readonly string[] }> = {
  filtro1: { id: 'filtro1', nombre: 'Filtro 1', participantes: FILTRO_1 },
  filtro2: { id: 'filtro2', nombre: 'Filtro 2', participantes: FILTRO_2 },
};

const p = (nombre: string, descripcion = '') => ({ nombre, descripcion });

/** Orden pedido: F1 (3 premios) → F2 (Televisor) → F1 → F2. Premios de ejemplo salvo la tele. */
export const TANDAS_INICIALES: TandaEntrada[] = [
  { nombre: 'Tanda 1', filtro: 'filtro1', premios: [p('Premio 1'), p('Premio 2'), p('Premio 3')] },
  { nombre: 'Tanda 2', filtro: 'filtro2', premios: [p('Televisor')] },
  { nombre: 'Tanda 3', filtro: 'filtro1', premios: [p('Premio 5'), p('Premio 6'), p('Premio 7')] },
  { nombre: 'Tanda 4', filtro: 'filtro2', premios: [p('Premio 8'), p('Premio 9'), p('Premio 10')] },
];

/**
 * Tipos del dominio del sorteo. Se separan para que UI, reducer y la capa de
 * datos (Supabase) hablen el mismo idioma sin depender entre sí.
 */
export type FiltroId = 'filtro1' | 'filtro2';

export interface Premio {
  id: string;
  nombre: string;
  descripcion: string;
  entregado: boolean;
}

export interface Tanda {
  id: string;
  nombre: string;
  /** Qué filtro puede ganar en esta tanda. El público no lo ve. */
  filtro: FiltroId;
  premios: Premio[];
}

export interface Ganador {
  id: string;
  nombre: string;
  filtro: FiltroId;
  premio: string | null;
  tanda: string;
  fechaISO: string;
}

export interface EstadoSorteo {
  participantes: Record<FiltroId, string[]>;
  tandas: Tanda[];
  tandaActivaId: string | null;
  premioActualId: string | null;
  ganadores: Ganador[];
  /** Si está activo, quien ya ganó sigue visible pero no puede volver a ganar. */
  retiroAutomatico: boolean;
}

/** Gajo de la ruleta: todos los nombres, con la marca de quién puede ganar ahora. */
export interface Gajo {
  nombre: string;
  filtro: FiltroId;
  elegible: boolean;
  gano: boolean;
}

/** Tanda tal como la manda el editor (sin ids definitivos todavía). */
export interface TandaEntrada {
  id?: string | null;
  nombre: string;
  filtro: FiltroId;
  premios: { id?: string | null; nombre: string; descripcion?: string; entregado?: boolean }[];
}

export type Accion =
  | { tipo: 'SELECCIONAR_TANDA'; tandaId: string }
  | { tipo: 'REGISTRAR_GANADOR'; nombre: string; filtro: FiltroId; conPremio: boolean; id: string; fechaISO: string }
  | { tipo: 'NAVEGAR_PREMIO'; direccion: 1 | -1 }
  | { tipo: 'ACTUALIZAR_PARTICIPANTES'; filtro: FiltroId; nombres: string[] }
  | { tipo: 'RESTAURAR_EXCEL'; filtro: FiltroId }
  | { tipo: 'ACTUALIZAR_TANDAS'; tandas: TandaEntrada[] }
  | { tipo: 'ALTERNAR_RETIRO' }
  | { tipo: 'REINICIAR' };

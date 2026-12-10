/**
 * Reducer puro del sorteo: (estado, accion) => nuevoEstado.
 * Patrón Command + estado inmutable: cada cambio es una acción con nombre, la
 * UI no muta datos a mano (evita Shotgun Surgery) y todo se testea sin React.
 * Sirve igual con useReducer local o sincronizado con Supabase.
 */
import { FILTROS, TANDAS_INICIALES } from './datos.ts';
import { intercalar } from './sorteo.ts';
import type { Accion, EstadoSorteo, FiltroId, Gajo, Premio, Tanda, TandaEntrada } from './tipos.ts';

/**
 * Arma tandas con ids por posición. Para no "revivir" premios entregados al
 * editar: si la tanda trae id se compara con la que tenía ese id (aunque se
 * haya movido); si no, con la de la misma posición. El premio se busca por id
 * y si no por nombre.
 */
export function crearTandas(lista: TandaEntrada[], anteriores: Tanda[] = []): Tanda[] {
  return lista.map((t, i) => {
    const previa = t.id ? anteriores.find((a) => a.id === t.id) : anteriores[i];
    const fueEntregado = (p: TandaEntrada['premios'][number]) => {
      if (!previa) return false;
      const match = (p.id && previa.premios.find((x) => x.id === p.id)) ||
        previa.premios.find((x) => x.nombre === p.nombre && x.entregado);
      return Boolean(match && match.entregado);
    };
    return {
      id: `tanda-${i}`,
      nombre: t.nombre,
      filtro: t.filtro,
      premios: t.premios.map((p, j): Premio => ({
        id: `tanda-${i}-premio-${j}`,
        nombre: p.nombre,
        descripcion: p.descripcion ?? '',
        entregado: fueEntregado(p),
      })),
    };
  });
}

const disponibles = (t: Tanda | null | undefined) => (t ? t.premios.filter((p) => !p.entregado) : []);
const primerDisponibleId = (t: Tanda | null | undefined) => disponibles(t)[0]?.id ?? null;
const tandaCompleta = (t: Tanda) => disponibles(t).length === 0;

function siguienteTandaPendiente(tandas: Tanda[], desde: number): Tanda | null {
  for (let i = desde; i < tandas.length; i++) if (!tandaCompleta(tandas[i])) return tandas[i];
  for (let i = 0; i < Math.min(desde, tandas.length); i++) if (!tandaCompleta(tandas[i])) return tandas[i];
  return null;
}

export function estadoInicial(): EstadoSorteo {
  const tandas = crearTandas(TANDAS_INICIALES);
  return {
    participantes: { filtro1: [...FILTROS.filtro1.participantes], filtro2: [...FILTROS.filtro2.participantes] },
    tandas,
    tandaActivaId: tandas[0].id,
    premioActualId: primerDisponibleId(tandas[0]),
    ganadores: [],
    retiroAutomatico: true,
  };
}

// ---------------- Selectores ----------------
export const tandaActiva = (e: EstadoSorteo) => e.tandas.find((t) => t.id === e.tandaActivaId) ?? null;
export const premiosDisponibles = (e: EstadoSorteo) => disponibles(tandaActiva(e));
export const premioActual = (e: EstadoSorteo) => premiosDisponibles(e).find((p) => p.id === e.premioActualId) ?? null;
export const premiosPendientesTotal = (e: EstadoSorteo) => e.tandas.reduce((n, t) => n + disponibles(t).length, 0);
const yaGano = (e: EstadoSorteo, nombre: string) => e.ganadores.some((g) => g.nombre === nombre);

export function esElegible(e: EstadoSorteo, nombre: string, filtro: FiltroId): boolean {
  const t = tandaActiva(e);
  if (!t || t.filtro !== filtro || !premioActual(e)) return false;
  if (!e.participantes[filtro].includes(nombre)) return false;
  return !(e.retiroAutomatico && yaGano(e, nombre));
}

/**
 * La rueda muestra a todos (los dos filtros intercalados) para que el público
 * no sepa qué grupo juega en cada tanda; solo la tanda activa es elegible.
 * Con "un premio por persona" activo, quien ya ganó sale de la rueda y los
 * demás gajos se reparten el espacio.
 */
export function gajosRueda(e: EstadoSorteo): Gajo[] {
  const sigue = (nombre: string) => !(e.retiroAutomatico && yaGano(e, nombre));
  const de = (filtro: FiltroId) => e.participantes[filtro].filter(sigue).map((nombre) => ({ nombre, filtro }));
  return intercalar(de('filtro1'), de('filtro2'))
    .map((g) => ({ ...g, elegible: esElegible(e, g.nombre, g.filtro), gano: yaGano(e, g.nombre) }));
}

// ---------------- Reducer ----------------
const activarTanda = (e: EstadoSorteo, t: Tanda | null): EstadoSorteo =>
  ({ ...e, tandaActivaId: t?.id ?? null, premioActualId: primerDisponibleId(t) });

export function reducer(estado: EstadoSorteo, accion: Accion): EstadoSorteo {
  switch (accion.tipo) {
    case 'SELECCIONAR_TANDA': {
      const t = estado.tandas.find((x) => x.id === accion.tandaId);
      return t ? activarTanda(estado, t) : estado;
    }

    case 'REGISTRAR_GANADOR': {
      // Defensa: el reducer también valida, no solo la UI
      if (!esElegible(estado, accion.nombre, accion.filtro)) return estado;
      const tanda = tandaActiva(estado)!;
      const premio = accion.conPremio ? premioActual(estado) : null;
      const tandas = premio
        ? estado.tandas.map((t) => (t.id !== tanda.id ? t : {
          ...t, premios: t.premios.map((p) => (p.id === premio.id ? { ...p, entregado: true } : p)),
        }))
        : estado.tandas;
      let nuevo: EstadoSorteo = {
        ...estado,
        tandas,
        ganadores: [{
          id: accion.id, nombre: accion.nombre, filtro: accion.filtro,
          premio: premio?.nombre ?? null, tanda: tanda.nombre, fechaISO: accion.fechaISO,
        }, ...estado.ganadores],
      };
      if (premio) {
        const tandaNueva = tandas.find((t) => t.id === tanda.id)!;
        nuevo = tandaCompleta(tandaNueva)
          ? activarTanda(nuevo, siguienteTandaPendiente(tandas, tandas.indexOf(tandaNueva) + 1))
          : { ...nuevo, premioActualId: primerDisponibleId(tandaNueva) };
      }
      return nuevo;
    }

    case 'NAVEGAR_PREMIO': {
      const disp = premiosDisponibles(estado);
      if (disp.length === 0) return estado;
      const i = Math.max(0, disp.findIndex((p) => p.id === estado.premioActualId));
      return { ...estado, premioActualId: disp[(i + accion.direccion + disp.length) % disp.length].id };
    }

    case 'ACTUALIZAR_PARTICIPANTES':
      return { ...estado, participantes: { ...estado.participantes, [accion.filtro]: [...accion.nombres] } };

    case 'RESTAURAR_EXCEL':
      return { ...estado, participantes: { ...estado.participantes, [accion.filtro]: [...FILTROS[accion.filtro].participantes] } };

    case 'ACTUALIZAR_TANDAS': {
      if (!accion.tandas.length) return estado;
      const tandas = crearTandas(accion.tandas, estado.tandas);
      const porId = accion.tandas.findIndex((t) => t.id && t.id === estado.tandaActivaId);
      const idx = porId >= 0 ? porId : Math.max(0, estado.tandas.findIndex((t) => t.id === estado.tandaActivaId));
      const enCurso = tandas[idx] && !tandaCompleta(tandas[idx]) ? tandas[idx] : siguienteTandaPendiente(tandas, 0);
      return activarTanda({ ...estado, tandas }, enCurso);
    }

    case 'ALTERNAR_RETIRO':
      return { ...estado, retiroAutomatico: !estado.retiroAutomatico };

    case 'REINICIAR': {
      // Empieza el sorteo de nuevo SIN perder lo editado: se conservan personas,
      // tandas, premios y opciones; solo se borran ganadores y entregas.
      const tandas = estado.tandas.map((t) => ({ ...t, premios: t.premios.map((p) => ({ ...p, entregado: false })) }));
      return activarTanda({ ...estado, tandas, ganadores: [] }, tandas[0] ?? null);
    }
  }
}

/**
 * Repositorio del sorteo (patrón Repository): la UI no sabe de tablas ni de
 * SQL, solo llama a estas funciones. Si mañana cambiamos Supabase por otra
 * cosa, solo se toca este archivo.
 *
 * Tablas (una fila con id = 1 cada una):
 * - sorteo_privado.estado  -> EstadoSorteo completo (solo admins)
 * - sorteo_pantalla.datos  -> DatosPantalla (lectura pública, sin tandas)
 */
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { DatosPantalla } from '../domain/pantalla';
import type { EstadoSorteo } from '../domain/tipos';
import { supabase } from './supabase';

export async function leerPrivado(): Promise<EstadoSorteo | null> {
  const { data, error } = await supabase.from('sorteo_privado').select('estado').eq('id', 1).maybeSingle();
  if (error) throw error;
  return (data?.estado as EstadoSorteo) ?? null;
}

/** Devuelve la marca de tiempo escrita (ms) para reconocer luego el eco de realtime. */
export async function guardarPrivado(estado: EstadoSorteo): Promise<number> {
  const actualizado = new Date().toISOString();
  const { error } = await supabase.from('sorteo_privado').upsert({ id: 1, estado, actualizado });
  if (error) throw error;
  return Date.parse(actualizado);
}

export async function leerPantalla(): Promise<DatosPantalla | null> {
  const { data, error } = await supabase.from('sorteo_pantalla').select('datos').eq('id', 1).maybeSingle();
  if (error) throw error;
  return (data?.datos as DatosPantalla) ?? null;
}

export async function guardarPantalla(datos: DatosPantalla): Promise<number> {
  const actualizado = new Date().toISOString();
  const { error } = await supabase.from('sorteo_pantalla').upsert({ id: 1, datos, actualizado });
  if (error) throw error;
  return Date.parse(actualizado);
}

/**
 * Escucha cambios en tiempo real de una tabla de una sola fila. Pasa también la
 * marca de tiempo (ms) de la fila. Devuelve la función para cancelar.
 */
function suscribir<T>(tabla: string, columna: string, alCambiar: (valor: T, actualizado: number) => void): () => void {
  const canal: RealtimeChannel = supabase
    .channel(`cambios-${tabla}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: tabla }, (payload) => {
      const fila = payload.new as Record<string, unknown> | null;
      if (fila && columna in fila) alCambiar(fila[columna] as T, Date.parse(String(fila.actualizado)));
    })
    .subscribe();
  return () => { void supabase.removeChannel(canal); };
}

export const suscribirPantalla = (cb: (d: DatosPantalla, actualizado: number) => void) => suscribir<DatosPantalla>('sorteo_pantalla', 'datos', cb);
export const suscribirPrivado = (cb: (e: EstadoSorteo, actualizado: number) => void) => suscribir<EstadoSorteo>('sorteo_privado', 'estado', cb);

/** ¿El usuario logueado está en public.admins? (RLS solo deja ver su propia fila). */
export async function soyAdmin(): Promise<boolean> {
  const { data: sesion } = await supabase.auth.getUser();
  if (!sesion.user) return false;
  const { data, error } = await supabase.from('admins').select('user_id').eq('user_id', sesion.user.id).maybeSingle();
  if (error) return false;
  return Boolean(data);
}

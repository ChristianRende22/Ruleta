/**
 * Cliente de Supabase (uno solo para toda la app: patrón Singleton por módulo).
 * La publishable key es pública por diseño; lo que protege los datos son las
 * políticas RLS (solo los usuarios en public.admins leen/escriben lo privado).
 */
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

if (!url || !key) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_PUBLISHABLE_KEY. Copia .env.example como .env.');
}

export const supabase = createClient(url, key);

/** "chris" -> "chris@example.com". El login muestra usuario, Supabase Auth pide email. */
export function usuarioAEmail(usuario: string): string {
  const dominio = (import.meta.env.VITE_DOMINIO_USUARIO as string | undefined) || 'example.com';
  const limpio = usuario.trim().toLowerCase();
  return limpio.includes('@') ? limpio : `${limpio}@${dominio}`;
}

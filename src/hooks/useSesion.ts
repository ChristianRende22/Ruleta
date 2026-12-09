/** Sesión de Supabase Auth + verificación de admin. */
import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useState } from 'react';
import { soyAdmin } from '../data/repositorio';
import { supabase, usuarioAEmail } from '../data/supabase';

export function useSesion() {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [esAdmin, setEsAdmin] = useState(false);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const verificar = async (s: Session | null) => {
      setSesion(s);
      setEsAdmin(s ? await soyAdmin() : false);
      setCargando(false);
    };
    void supabase.auth.getSession().then(({ data }) => verificar(data.session));
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => { void verificar(s); });
    return () => data.subscription.unsubscribe();
  }, []);

  const entrar = useCallback(async (usuario: string, contrasena: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: usuarioAEmail(usuario), password: contrasena });
    // Mensaje genérico: no revelamos si el usuario existe
    if (error) throw new Error('Usuario o contraseña incorrectos.');
  }, []);

  const salir = useCallback(async () => { await supabase.auth.signOut(); }, []);

  return { sesion, esAdmin, cargando, entrar, salir };
}

/** Proyector: lee la fila pública y se queda escuchando cambios en tiempo real. */
import { useEffect, useState } from 'react';
import { leerPantalla, suscribirPantalla } from '../data/repositorio';
import type { DatosPantalla } from '../domain/pantalla';

export function usePantalla() {
  const [datos, setDatos] = useState<DatosPantalla | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    leerPantalla()
      .then((d) => { if (vivo) setDatos(d); })
      .catch((e: Error) => { if (vivo) setError(e.message); });
    const cancelar = suscribirPantalla((d) => setDatos(d));
    return () => { vivo = false; cancelar(); };
  }, []);

  return { datos, error };
}

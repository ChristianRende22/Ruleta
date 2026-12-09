/**
 * Qué layout usar en /control según el ancho: celular, tablet o compu.
 * Se hace en JS (y no solo con clases md:/xl:) porque cada layout tiene
 * componentes distintos (barra abajo, riel lateral o sidebar con 3 columnas).
 */
import { useEffect, useState } from 'react';

export type Dispositivo = 'celular' | 'tablet' | 'compu';

/** Mismos cortes que los breakpoints de index.css (md = 768, xl = 1280). */
export function dispositivoPorAncho(ancho: number): Dispositivo {
  if (ancho >= 1280) return 'compu';
  if (ancho >= 768) return 'tablet';
  return 'celular';
}

export function useDispositivo(): Dispositivo {
  const [d, setD] = useState<Dispositivo>(() => dispositivoPorAncho(window.innerWidth));
  useEffect(() => {
    const alCambiar = () => setD(dispositivoPorAncho(window.innerWidth));
    window.addEventListener('resize', alCambiar);
    return () => window.removeEventListener('resize', alCambiar);
  }, []);
  return d;
}

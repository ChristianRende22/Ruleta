/** Sonidos con Web Audio (sin archivos). El navegador exige un clic antes de sonar. */
import { useCallback, useRef, useState } from 'react';

export function useSonido() {
  const ctx = useRef<AudioContext | null>(null);
  const [activo, setActivo] = useState(false);

  const activar = useCallback(() => {
    ctx.current ??= new AudioContext();
    void ctx.current.resume();
    setActivo(true);
  }, []);

  const tono = useCallback((freq: number, dur: number, tipo: OscillatorType, vol: number, inicio = 0) => {
    const c = ctx.current;
    if (!c || !activo) return;
    const t = c.currentTime + inicio;
    const osc = c.createOscillator();
    const gan = c.createGain();
    osc.type = tipo;
    osc.frequency.value = freq;
    gan.gain.setValueAtTime(vol, t);
    gan.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gan).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur);
  }, [activo]);

  const tick = useCallback(() => tono(1400, 0.04, 'square', 0.05), [tono]);
  const fanfarria = useCallback(() => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tono(f, 0.6, 'sine', 0.14, i * 0.11));
  }, [tono]);

  return { activo, activar, tick, fanfarria };
}

/**
 * Ruleta en SVG. Solo ANIMA: el ganador ya viene decidido en `giro` (lo eligió
 * el control con azar criptográfico). Recibe el índice y gira hasta ahí.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { calcularRotacionFinal, indiceEnPuntero } from '../domain/sorteo';
import type { Giro } from '../domain/pantalla';

const RADIO = 240;
const FOCOS = 36;
export const DURACION_GIRO_MS = 7000;

// Solo colores de la paleta "Navidad Invernal". Cada gajo lleva su color de
// texto para que el nombre tenga buen contraste.
export const COLORES = {
  noche: '#0E2A4A', profundo: '#1F5A96', principal: '#3A87C9', dorado: '#D4B26A',
  celeste: '#A9D1F2', nieve: '#F7F9FC', plateado: '#C9D3DE',
} as const;
const PALETA = [
  { fondo: COLORES.profundo, texto: COLORES.nieve },
  { fondo: COLORES.nieve, texto: COLORES.noche },
  { fondo: COLORES.principal, texto: COLORES.noche },
  { fondo: COLORES.celeste, texto: COLORES.noche },
];

const punto = (grados: number, r: number): [number, number] => {
  const rad = (grados * Math.PI) / 180;
  return [r * Math.cos(rad), r * Math.sin(rad)];
};

interface Props {
  nombres: string[];
  giro: Giro | null;
  /** Avisa cuando la rueda terminó de caer en el gajo del giro. `animado` = false si fue al cargar. */
  onTermino?: (giroId: string, animado: boolean) => void;
  onTick?: () => void;
  /** Clases de tamaño (ej. w-full max-w-[820px]). */
  className?: string;
}

export function Ruleta({ nombres, giro, onTermino, onTick, className = '' }: Props) {
  const [rotacion, setRotacion] = useState(0);
  const [animando, setAnimando] = useState(false);
  const rotacionRef = useRef(0);
  const procesado = useRef<string | null>(null);
  const primeraCarga = useRef(true);
  const ruedaRef = useRef<SVGSVGElement>(null);
  const n = nombres.length;

  // Cada giro nuevo (id distinto) se anima una sola vez
  useEffect(() => {
    const esPrimera = primeraCarga.current;
    primeraCarga.current = false;
    if (!giro || giro.id === procesado.current || n === 0) return;
    procesado.current = giro.id;
    // Giro viejo calculado con otra rueda (ya salió el ganador o cambió la tanda): no se puede ubicar
    if (giro.n !== n || giro.indice >= n) return;

    // Al abrir la pantalla con un giro viejo, se deja quieta en ese gajo (sin animar)
    const final = calcularRotacionFinal(rotacionRef.current, giro.indice, n, { vueltas: esPrimera ? 0 : 7, desfase: giro.desfase });
    rotacionRef.current = final;
    if (esPrimera) {
      setRotacion(final);
      onTermino?.(giro.id, false);
      return;
    }
    setAnimando(true);
    setRotacion(final);
    const t = window.setTimeout(() => {
      setAnimando(false);
      if (indiceEnPuntero(final, n) !== giro.indice) console.warn('Desfase de puntero');
      onTermino?.(giro.id, true);
    }, DURACION_GIRO_MS + 150);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [giro?.id]);

  // "Tic" cada vez que un separador pasa por el puntero (lee la rotación real del CSS)
  useEffect(() => {
    if (!animando || !onTick || n === 0) return;
    let ultimo = -1;
    let frame = 0;
    const paso = () => {
      const m = ruedaRef.current ? getComputedStyle(ruedaRef.current).transform : 'none';
      const v = m !== 'none' ? m.slice(7, -1).split(',').map(Number) : [1, 0];
      const idx = indiceEnPuntero((Math.atan2(v[1], v[0]) * 180) / Math.PI, n);
      if (idx !== ultimo) { if (ultimo !== -1) onTick(); ultimo = idx; }
      frame = requestAnimationFrame(paso);
    };
    frame = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(frame);
  }, [animando, onTick, n]);

  const gajos = useMemo(() => {
    if (n === 0) return [];
    const s = 360 / n;
    const largoMax = Math.max(...nombres.map((x) => x.length));
    const fs = Math.max(10, Math.min(24, ((2 * Math.PI * RADIO * 0.7) / n) * 0.55, (RADIO - 62) / (largoMax * 0.6)));
    return nombres.map((nombre, i) => {
      // Evita que el último gajo tenga el mismo color que el primero
      const color = i === n - 1 && n > 1 && i % PALETA.length === 0 ? PALETA[2] : PALETA[i % PALETA.length];
      const a0 = i * s - 90; // empezamos a las 12 en punto
      const [x0, y0] = punto(a0, RADIO);
      const [x1, y1] = punto(a0 + s, RADIO);
      const medio = a0 + s / 2;
      // Todos los nombres en el mismo sentido: del centro hacia el borde
      return { nombre, color, d: `M0 0 L${x0} ${y0} A${RADIO} ${RADIO} 0 ${s > 180 ? 1 : 0} 1 ${x1} ${y1} Z`, medio, fs };
    });
  }, [nombres, n]);

  // Hub y puntero escalan con el tamaño de la rueda (sirve igual para 820 px o la vista previa de 360 px).
  // Se centran sin `translate` ni `aspect-ratio`: los navegadores viejos (Smart TV) no los soportan
  // y el centro y el puntero quedaban corridos.
  return (
    <div className={`ruleta relative ${animando ? 'girando' : ''} ${className}`}>
      {/* Cuadrado: el padding en % se calcula con el ancho */}
      <div className="pt-[100%]" aria-hidden="true" />
      {/* Puntero dorado (diseño Stitch) */}
      <svg className="pointer-events-none absolute -top-[2%] left-[46.75%] z-20 w-[6.5%]" viewBox="0 0 52 58" fill="none" aria-hidden="true">
        <path d="M26 55L6 14C4.2 10.2 6.9 5.5 11.2 5.5H40.8C45.1 5.5 47.8 10.2 46 14L26 55Z" fill={COLORES.dorado} stroke={COLORES.noche} strokeWidth={3} />
        <circle cx={26} cy={17} r={5} fill={COLORES.noche} />
      </svg>
      {/* Aro grueso Azul Noche con borde plateado y focos dorados y blancos */}
      <svg className="ruleta-aro absolute inset-0 h-full w-full" viewBox="-270 -270 540 540" aria-hidden="true">
        <circle r={266} fill={COLORES.noche} stroke={COLORES.plateado} strokeWidth={2.5} />
        {Array.from({ length: FOCOS }, (_, i) => {
          const [x, y] = punto((360 / FOCOS) * i, 252);
          return <circle key={i} cx={x} cy={y} r={4.5} className={`foco ${i % 2 ? 'alterno' : ''}`} fill={i % 2 ? COLORES.nieve : COLORES.dorado} />;
        })}
      </svg>
      <svg
        ref={ruedaRef}
        className="ruleta-rueda absolute inset-[4%] h-[92%] w-[92%]"
        viewBox="-250 -250 500 500"
        role="img"
        aria-label={`Ruleta con ${n} nombres`}
        style={{ transform: `rotate(${rotacion}deg)`, transition: animando ? `transform ${DURACION_GIRO_MS}ms cubic-bezier(0.12, 0.8, 0.1, 1)` : 'none' }}
      >
        {n === 1 && <circle r={RADIO} fill={PALETA[0].fondo} />}
        {gajos.map((g, i) => (
          <g key={i}>
            {n > 1 && <path d={g.d} fill={g.color.fondo} stroke={COLORES.noche} strokeWidth={1} />}
            <g transform={`rotate(${g.medio})`}>
              <text
                x={RADIO - 14} y={0} fill={g.color.texto} fontSize={g.fs} fontFamily="Raleway, sans-serif" fontWeight={600}
                textAnchor="end" dominantBaseline="central"
              >{g.nombre}</text>
            </g>
          </g>
        ))}
      </svg>
      {/* Centro: Azul Noche con anillo dorado y "10 AÑOS" */}
      <svg className="pointer-events-none absolute left-[40.5%] top-[40.5%] z-10 h-[19%] w-[19%]" viewBox="0 0 160 160" aria-hidden="true">
        <circle cx={80} cy={80} r={76} fill={COLORES.noche} stroke={COLORES.dorado} strokeWidth={6} />
        <text x={80} y={78} textAnchor="middle" fill={COLORES.dorado} fontFamily="'Playfair Display', serif" fontSize={40} fontWeight={500}>10</text>
        <text x={80} y={106} textAnchor="middle" fill={COLORES.dorado} fontFamily="Raleway, sans-serif" fontSize={17} fontWeight={700} letterSpacing={3}>AÑOS</text>
      </svg>
    </div>
  );
}

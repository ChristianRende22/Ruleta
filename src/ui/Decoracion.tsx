/**
 * Decoración navideña del sistema Navidad Invernal: guirnalda con luces,
 * copos en las esquinas y nieve cayendo. Todo aria-hidden (no aporta info).
 */
import type { CSSProperties } from 'react';

const C = { profundo: '#1F5A96', principal: '#3A87C9', dorado: '#D4B26A', plateado: '#C9D3DE', celeste: '#A9D1F2', nieve: '#F7F9FC' } as const;

/** Guirnalda fina con luces doradas a lo ancho de la pantalla. */
export function Guirnalda({ className = '' }: { className?: string }) {
  // Luces cada 120 px menos en los "valles" de la curva, igual que en Stitch
  const luces = [120, 240, 360, 600, 720, 840, 1080, 1200, 1320, 1560, 1680, 1800];
  return (
    <div className={`pointer-events-none relative z-10 w-full overflow-hidden ${className}`} aria-hidden="true">
      <svg className="h-12 w-full" viewBox="0 0 1920 48" preserveAspectRatio="none" fill="none">
        <path d="M0,4 Q240,34 480,8 T960,8 T1440,8 T1920,4" stroke={C.profundo} strokeWidth={3.5} strokeLinecap="round" />
        <path d="M0,6 Q240,36 480,10 T960,10 T1440,10 T1920,6" stroke={C.principal} strokeWidth={1.2} strokeDasharray="4 6" strokeLinecap="round" opacity={0.8} />
        {luces.map((x) => {
          const y = x % 480 === 240 ? 26 : 22;
          return (
            <g key={x}>
              <circle cx={x} cy={y} r={7} fill={C.dorado} opacity={0.22} />
              <circle cx={x} cy={y} r={3.5} fill={C.dorado} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Copo de nieve en línea, para las esquinas. */
export function Copo({ className = '' }: { className?: string }) {
  return (
    <svg className={`pointer-events-none fixed z-0 ${className}`} viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth={1} aria-hidden="true">
      <path strokeLinecap="round" d="M60 8V112M8 60H112M23 23L97 97M97 23L23 97M60 22L50 14M60 22L70 14M60 98L50 106M60 98L70 106M22 60L14 50M22 60L14 70M98 60L106 50M98 60L106 70" />
      <circle cx={60} cy={60} r={10} />
    </svg>
  );
}

/** Nieve cayendo (o confeti dorado si `confeti`). Posiciones deterministas: no salta entre renders. */
export function Nieve({ cantidad = 32, confeti = false, className = 'fixed' }: { cantidad?: number; confeti?: boolean; className?: string }) {
  return (
    <div className={`pointer-events-none inset-0 z-0 overflow-hidden ${className}`} aria-hidden="true">
      {Array.from({ length: cantidad }, (_, i) => {
        const esConfeti = confeti && i % 3 !== 0;
        const tam = esConfeti ? (i % 2 ? 6 : 8) : (i % 3) * 2 + 3;
        const estilo: CSSProperties = {
          left: `${(i * (confeti ? 2.8 : 3.1)) % 100}%`,
          top: -20,
          width: tam,
          height: esConfeti ? tam * 1.7 : tam,
          animationDuration: `${confeti ? 6 + (i % 5) * 1.8 : 11 + (i % 7) * 2.4}s`,
          animationDelay: `${-((i * (confeti ? 0.9 : 1.4)) % 15)}s`,
        };
        const color = esConfeti ? 'rounded-sm bg-dorado-suave/80' : i % 2 ? 'rounded-full bg-plateado/40' : 'rounded-full bg-blanco-nieve/50';
        return <span key={i} className={`cae absolute ${color}`} style={estilo} />;
      })}
    </div>
  );
}

/**
 * Explosión de confeti desde el centro: cada papelito sale disparado hacia
 * afuera y luego cae por gravedad. Posiciones deterministas (ángulo áureo),
 * solo colores de la paleta. Se anima con `transform` para que funcione
 * también en navegadores viejos.
 */
export function Confeti({ cantidad = 110 }: { cantidad?: number }) {
  const colores = [C.dorado, C.celeste, C.nieve, C.principal, C.dorado, C.plateado];
  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden" aria-hidden="true">
      {Array.from({ length: cantidad }, (_, i) => {
        const angulo = (i * 137.5 * Math.PI) / 180;
        const distancia = 22 + ((i * 37) % 38); // en vmin
        const ancho = 7 + (i % 4) * 2;
        const estilo = {
          left: '50%',
          top: '45%',
          width: ancho,
          height: i % 5 === 0 ? ancho : ancho * 1.8,
          background: colores[i % colores.length],
          borderRadius: i % 5 === 0 ? '50%' : 2,
          animationDuration: `${3.4 + (i % 6) * 0.35}s`,
          animationDelay: `${(i % 8) * 0.025}s`,
          '--dx': `${(Math.cos(angulo) * distancia).toFixed(1)}vmin`,
          '--dy': `${(Math.sin(angulo) * distancia - 12).toFixed(1)}vmin`,
          '--giro': `${(i % 2 ? 1 : -1) * (360 + (i % 7) * 120)}deg`,
        } as CSSProperties;
        return <span key={i} className="estalla absolute" style={estilo} />;
      })}
    </div>
  );
}

/**
 * Esferas navideñas colgando de la guirnalda en los costados, con un vaivén
 * suave. Tamaños en vmin para que escalen igual en horizontal y en vertical.
 * Cada SVG lleva sus propios degradados (ids únicos por índice).
 */
const ESFERAS = [
  // lado, posición desde el borde (%), largo del hilo (vmin), diámetro (vmin), color, oscuro
  { lado: 'left', x: 3, hilo: 6, tam: 9, color: C.dorado, sombra: C.profundo },
  { lado: 'left', x: 10.5, hilo: 17, tam: 6.5, color: C.principal, sombra: '#0E2A4A' },
  { lado: 'left', x: 16, hilo: 3, tam: 5, color: C.plateado, sombra: C.profundo },
  { lado: 'right', x: 3, hilo: 12, tam: 8, color: C.principal, sombra: '#0E2A4A' },
  { lado: 'right', x: 10, hilo: 4, tam: 6, color: C.dorado, sombra: C.profundo },
  { lado: 'right', x: 15.5, hilo: 19, tam: 5, color: C.celeste, sombra: C.profundo },
] as const;

export function Esferas({ className = '' }: { className?: string }) {
  return (
    <div className={`pointer-events-none absolute inset-x-0 top-0 z-0 ${className}`} aria-hidden="true">
      {ESFERAS.map((e, i) => {
        const id = `esfera-${i}`;
        const estilo: CSSProperties = {
          [e.lado]: `${e.x}%`,
          top: 14,
          width: `${e.tam}vmin`,
          animationDuration: `${5 + (i % 3) * 1.3}s`,
          animationDelay: `${-i * 0.9}s`,
        };
        // viewBox: 100 de ancho; el hilo ocupa la parte de arriba
        const hilo = (e.hilo / e.tam) * 100;
        return (
          <div key={id} className="columpio absolute" style={estilo}>
            <svg className="block w-full" viewBox={`0 0 100 ${hilo + 118}`} fill="none">
              <defs>
                <radialGradient id={`${id}-brillo`} cx="35%" cy="30%" r="75%">
                  <stop offset="0" stopColor={C.nieve} />
                  <stop offset="0.28" stopColor={e.color} />
                  <stop offset="1" stopColor={e.sombra} />
                </radialGradient>
              </defs>
              {/* Hilo */}
              <line x1={50} y1={0} x2={50} y2={hilo + 4} stroke={C.plateado} strokeWidth={1.5} opacity={0.7} />
              {/* Argolla y tapa */}
              <circle cx={50} cy={hilo + 4} r={4} stroke={C.dorado} strokeWidth={2} />
              <rect x={40} y={hilo + 7} width={20} height={12} rx={2} fill={C.dorado} />
              <path d={`M41 ${hilo + 11}H59M41 ${hilo + 15}H59`} stroke={C.profundo} strokeWidth={1} opacity={0.5} />
              {/* Esfera */}
              <circle cx={50} cy={hilo + 67} r={48} fill={`url(#${id}-brillo)`} />
              {/* Franja decorativa */}
              <path d={`M5 ${hilo + 60}Q50 ${hilo + 78} 95 ${hilo + 60}`} stroke={e.color === C.dorado ? C.nieve : C.dorado} strokeWidth={3} opacity={0.75} />
              <path d={`M7 ${hilo + 74}Q50 ${hilo + 92} 93 ${hilo + 74}`} stroke={e.color === C.dorado ? C.nieve : C.dorado} strokeWidth={1.5} strokeDasharray="2 5" strokeLinecap="round" opacity={0.75} />
              {/* Reflejo */}
              <ellipse cx={33} cy={hilo + 46} rx={9} ry={14} transform={`rotate(35 33 ${hilo + 46})`} fill={C.nieve} opacity={0.45} />
            </svg>
          </div>
        );
      })}
    </div>
  );
}

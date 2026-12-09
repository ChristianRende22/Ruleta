/**
 * Decoración navideña del sistema Navidad Invernal: guirnalda con luces,
 * copos en las esquinas y nieve cayendo. Todo aria-hidden (no aporta info).
 */
import type { CSSProperties } from 'react';

const C = { profundo: '#1F5A96', principal: '#3A87C9', dorado: '#D4B26A', plateado: '#C9D3DE' } as const;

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

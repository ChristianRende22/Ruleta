/** Ícono de Material Symbols por nombre (casino, layers, lock, star...). */
export function Icono({ nombre, lleno = false, className = '' }: { nombre: string; lleno?: boolean; className?: string }) {
  return <span className={`icono ${lleno ? 'icono-lleno' : ''} ${className}`} aria-hidden="true">{nombre}</span>;
}

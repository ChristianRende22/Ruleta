/**
 * Marco del panel admin con 3 layouts (diseños Stitch):
 *  - celular: barra arriba + pestañas abajo
 *  - tablet: riel lateral de íconos (88 px)
 *  - compu: sidebar de 240 px + barra superior con "En vivo"
 * Las secciones (Sorteo, Tandas...) van como children y no saben del marco.
 */
import type { ReactNode } from 'react';
import type { Dispositivo } from '../hooks/useDispositivo';
import { Icono } from '../ui/Icono';

export type Pestana = 'sorteo' | 'tandas' | 'personas' | 'historial';

export const PESTANAS: { id: Pestana; texto: string; icono: string; titulo: string }[] = [
  { id: 'sorteo', texto: 'Sorteo', icono: 'casino', titulo: 'Sorteo en vivo' },
  { id: 'tandas', texto: 'Tandas', icono: 'layers', titulo: 'Configuración de tandas' },
  { id: 'personas', texto: 'Personas', icono: 'group', titulo: 'Personas' },
  { id: 'historial', texto: 'Historial', icono: 'history', titulo: 'Historial' },
];

interface Props {
  dispositivo: Dispositivo;
  pestana: Pestana;
  onPestana: (p: Pestana) => void;
  onSalir: () => void;
  error: string | null;
  children: ReactNode;
}

const Logo = ({ alto }: { alto: string }) => (
  <div className="shrink-0 self-start rounded-md border border-plateado/35 bg-blanco-nieve px-2.5 py-1">
    <img src="/logo-multicom.jpeg" alt="Multicom 10 años" className={`${alto} w-auto object-contain`} />
  </div>
);

const Aviso = ({ error }: { error: string | null }) => error && (
  <p role="alert" className="mb-4 flex items-center gap-2 rounded-md border border-dorado-suave bg-azul-noche px-4 py-3 text-label-lg text-dorado-suave">
    <Icono nombre="error" className="text-[20px]" />{error}
  </p>
);

export function Marco({ dispositivo, pestana, onPestana, onSalir, error, children }: Props) {
  const actual = PESTANAS.find((p) => p.id === pestana)!;

  if (dispositivo === 'celular') {
    return (
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-plateado/35 bg-azul-profundo px-4 py-3">
          <Logo alto="h-7" />
          <div className="flex items-center gap-2">
            <a href="/pantalla" target="_blank" rel="noreferrer" className="rounded-sm bg-azul-noche px-2.5 py-1.5 text-label-sm font-semibold text-celeste-claro underline underline-offset-4 hover:text-blanco-nieve">Abrir pantalla</a>
            <button type="button" onClick={onSalir} className="rounded-sm px-2.5 py-1.5 text-label-sm font-semibold hover:text-dorado-suave">Salir</button>
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col px-4 pb-28 pt-6">
          <Aviso error={error} />
          {children}
        </main>
        <nav aria-label="Navegación principal" className="fixed inset-x-0 bottom-0 z-20 border-t border-plateado/35 bg-azul-profundo px-2 py-2">
          <div className="mx-auto grid max-w-[480px] grid-cols-4 gap-1">
            {PESTANAS.map((p) => (
              <button key={p.id} type="button" onClick={() => onPestana(p.id)} aria-current={p.id === pestana ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 rounded-md py-1.5 ${p.id === pestana ? 'bg-dorado-suave text-azul-noche' : 'hover:text-dorado-suave'}`}>
                <Icono nombre={p.icono} className="text-[20px]" />
                <span className="text-label-sm font-semibold">{p.texto}</span>
              </button>
            ))}
          </div>
        </nav>
      </div>
    );
  }

  const barraSuperior = (
    <header className="flex items-center justify-between gap-4 border-b border-plateado/25 px-6 py-4">
      <h1 className="font-headline text-headline-lg">{actual.titulo}</h1>
      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-plateado/35 bg-azul-profundo px-3.5 py-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-dorado-suave" aria-hidden="true" />
          <span className="text-label-sm font-semibold uppercase tracking-wider">En vivo</span>
        </span>
        <a href="/pantalla" target="_blank" rel="noreferrer" className="rounded-full border border-plateado px-4 py-2.5 text-label-lg font-bold transition-colors hover:border-dorado-suave hover:text-dorado-suave">Abrir pantalla ↗</a>
      </div>
    </header>
  );

  if (dispositivo === 'tablet') {
    return (
      <div className="flex min-h-screen">
        <aside aria-label="Menú principal" className="fixed inset-y-0 left-0 z-20 flex w-[88px] flex-col justify-between border-r border-plateado/35 bg-azul-profundo py-4">
          <div className="flex flex-col items-center gap-5">
            <div className="rounded-md border border-plateado/35 bg-blanco-nieve p-1.5">
              <img src="/logo-multicom.jpeg" alt="Multicom 10 años" className="h-8 w-auto object-contain" />
            </div>
            <nav className="flex w-full flex-col" aria-label="Secciones">
              {PESTANAS.map((p) => (
                <button key={p.id} type="button" onClick={() => onPestana(p.id)} aria-current={p.id === pestana ? 'page' : undefined}
                  className={`flex min-h-[64px] w-full flex-col items-center justify-center gap-1 border-l-4 ${p.id === pestana ? 'border-dorado-suave bg-azul-noche/40 text-blanco-nieve' : 'border-transparent hover:bg-azul-noche/25'}`}>
                  <Icono nombre={p.icono} className={`text-[24px] ${p.id === pestana ? 'text-dorado-suave' : ''}`} />
                  <span className="text-label-sm font-semibold">{p.texto}</span>
                </button>
              ))}
            </nav>
          </div>
          <div className="flex flex-col items-center gap-2">
            <a href="/pantalla" target="_blank" rel="noreferrer" aria-label="Abrir pantalla" className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 text-celeste-claro hover:text-blanco-nieve">
              <Icono nombre="open_in_new" className="text-[22px]" /><span className="text-label-sm">Pantalla</span>
            </a>
            <button type="button" onClick={onSalir} className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 hover:text-dorado-suave">
              <Icono nombre="logout" className="text-[22px]" /><span className="text-label-sm">Salir</span>
            </button>
          </div>
        </aside>
        <div className="ml-[88px] flex min-w-0 flex-1 flex-col">
          {barraSuperior}
          <main className="flex-1 p-6"><Aviso error={error} />{children}</main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
      <aside aria-label="Menú principal" className="fixed inset-y-0 left-0 z-20 flex w-60 flex-col justify-between border-r border-plateado/35 bg-azul-profundo p-5">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <Logo alto="h-8" />
            <h2 className="font-headline text-headline-md">Panel de control</h2>
          </div>
          <nav className="flex flex-col gap-1.5" aria-label="Secciones">
            {PESTANAS.map((p) => (
              <button key={p.id} type="button" onClick={() => onPestana(p.id)} aria-current={p.id === pestana ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-md px-3.5 py-2.5 text-label-lg font-bold transition-colors ${p.id === pestana ? 'bg-dorado-suave text-azul-noche' : 'hover:bg-azul-noche/50'}`}>
                <Icono nombre={p.icono} className="text-[20px]" />{p.texto}
              </button>
            ))}
          </nav>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-plateado/25 pt-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-plateado/35 bg-azul-noche px-3 py-1.5 text-label-sm font-semibold">
            <Icono nombre="person" className="text-[16px] text-dorado-suave" />Admin
          </span>
          <button type="button" onClick={onSalir} className="rounded-sm bg-azul-noche px-2.5 py-1 text-label-sm font-semibold text-celeste-claro underline underline-offset-4 hover:text-blanco-nieve">Salir</button>
        </div>
      </aside>
      <div className="ml-60 flex min-w-0 flex-1 flex-col">
        {barraSuperior}
        <main className="flex-1 p-6"><Aviso error={error} />{children}</main>
      </div>
    </div>
  );
}

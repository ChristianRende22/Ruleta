// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { estadoInicial } from '../domain/estado';
import { dispositivoPorAncho } from '../hooks/useDispositivo';
import { pestanaDelHash } from '../pages/Control';
import { PanelSorteo } from './PanelSorteo';

vi.mock('../data/supabase', () => ({ supabase: {}, usuarioAEmail: (u: string) => u }));

afterEach(cleanup);

const base = () => ({
  estado: estadoInicial(), pantalla: null, pendiente: null, guardando: false,
  despachar: vi.fn(async () => {}), girar: vi.fn(async () => {}), confirmar: vi.fn(async () => {}), descartar: vi.fn(async () => {}),
});

describe('cortes de dispositivo', () => {
  it('celular < 768 <= tablet < 1280 <= compu', () => {
    expect(dispositivoPorAncho(390)).toBe('celular');
    expect(dispositivoPorAncho(767)).toBe('celular');
    expect(dispositivoPorAncho(768)).toBe('tablet');
    expect(dispositivoPorAncho(1279)).toBe('tablet');
    expect(dispositivoPorAncho(1280)).toBe('compu');
  });

  it('la pestaña sale del hash y cae a sorteo si no existe', () => {
    expect(pestanaDelHash('#tandas')).toBe('tandas');
    expect(pestanaDelHash('#nada')).toBe('sorteo');
    expect(pestanaDelHash('')).toBe('sorteo');
  });
});

describe('<PanelSorteo />', () => {
  it('celular: tandas como chips T1..T4', () => {
    render(<PanelSorteo dispositivo="celular" {...base()} />);
    expect(screen.getByRole('button', { name: 'T1' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'T4' })).toBeTruthy();
  });

  it('compu: tandas con progreso y Espacio gira', () => {
    const p = base();
    render(<PanelSorteo dispositivo="compu" {...p} />);
    expect(screen.getAllByText(/premios entregados/)).toHaveLength(4);
    fireEvent.keyDown(window, { code: 'Space' });
    expect(p.girar).toHaveBeenCalledTimes(1);
  });

  it('Espacio no gira en celular ni con un ganador pendiente', () => {
    const p = base();
    const { unmount } = render(<PanelSorteo dispositivo="celular" {...p} />);
    fireEvent.keyDown(window, { code: 'Space' });
    unmount();
    render(<PanelSorteo dispositivo="compu" {...p} pendiente={{ giroId: 'g', nombre: 'Ana', premio: 'TV', estado: 'pendiente' }} />);
    fireEvent.keyDown(window, { code: 'Space' });
    expect(p.girar).not.toHaveBeenCalled();
  });

  it('con ganador pendiente muestra Confirmar y No está', () => {
    const p = base();
    render(<PanelSorteo dispositivo="tablet" {...p} pendiente={{ giroId: 'g', nombre: 'Ana López', premio: 'TV', estado: 'pendiente' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    fireEvent.click(screen.getByRole('button', { name: 'No está' }));
    expect(p.confirmar).toHaveBeenCalled();
    expect(p.descartar).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /girar/i })).toBeNull();
  });
});

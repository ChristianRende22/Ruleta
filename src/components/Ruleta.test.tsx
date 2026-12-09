// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Ruleta } from './Ruleta';

describe('<Ruleta />', () => {
  it('dibuja un gajo con texto por cada nombre', () => {
    const { container } = render(<Ruleta nombres={['Ana', 'Luis', 'Sofía']} giro={null} />);
    const textos = [...container.querySelectorAll('.ruleta-rueda text')].map((t) => t.textContent);
    expect(textos).toEqual(['Ana', 'Luis', 'Sofía']);
    expect(container.querySelectorAll('.ruleta-rueda path')).toHaveLength(3);
  });

  it('al abrir con un giro ya hecho, queda quieta en ese gajo y avisa sin animar', () => {
    const onTermino = vi.fn();
    const { container } = render(
      <Ruleta nombres={['Ana', 'Luis', 'Sofía', 'Pedro']} giro={{ id: 'g1', indice: 2, n: 4, desfase: 0 }} onTermino={onTermino} />,
    );
    expect(onTermino).toHaveBeenCalledWith('g1', false);
    // Gajo 2 de 4 (centro en 225°) debe quedar arriba: rotación = 360 - 225 = 135°
    expect((container.querySelector('.ruleta-rueda') as SVGElement).style.transform).toBe('rotate(135deg)');
  });
});

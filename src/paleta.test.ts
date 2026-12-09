// Candado de diseño: la app solo puede usar los 7 colores del sistema
// "MULTICOM Navidad Invernal". Si alguien mete un color nuevo, este test falla.
import { describe, expect, it } from 'vitest';

const PALETA = ['#0E2A4A', '#1F5A96', '#3A87C9', '#D4B26A', '#A9D1F2', '#F7F9FC', '#C9D3DE'];

// Vite carga el texto de todos los archivos de UI (los tests se excluyen)
const fuentes = import.meta.glob<string>(['./**/*.{css,ts,tsx}', '!./**/*.test.*'], {
  query: '?raw', import: 'default', eager: true,
});

describe('paleta Navidad Invernal', () => {
  it('encuentra los archivos de UI', () => {
    expect(Object.keys(fuentes)).toContain('./index.css');
  });

  it('no usa colores hex fuera de la paleta', () => {
    for (const [ruta, texto] of Object.entries(fuentes)) {
      const hex = texto.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
      expect(hex.filter((h) => !PALETA.includes(h.toUpperCase())), ruta).toEqual([]);
    }
  });

  it('no usa rgb/rgba ni hsl sueltos (las transparencias van con color-mix)', () => {
    for (const [ruta, texto] of Object.entries(fuentes)) {
      expect(texto, ruta).not.toMatch(/\b(rgba?|hsla?)\(/);
    }
  });
});

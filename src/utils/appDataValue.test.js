import { describe, it, expect } from 'vitest';
import { parseAppDataValue } from './appDataValue';

describe('parseAppDataValue', () => {
  it('décode le format écrit par l\'application : JSON sérialisé en texte', () => {
    expect(parseAppDataValue('[{"id":1,"year":"2024-2025"}]')).toEqual([{ id: 1, year: '2024-2025' }]);
    expect(parseAppDataValue('{"name":"Collège"}')).toEqual({ name: 'Collège' });
  });

  it('prend tel quel un tableau ou un objet jsonb (lignes créées par les scripts d\'installation)', () => {
    const years = [{ id: 1, year: '2024-2025', isActive: true }];
    expect(parseAppDataValue(years)).toBe(years);
    const info = { name: 'Collège' };
    expect(parseAppDataValue(info)).toBe(info);
  });

  it('garde les valeurs simples et l\'absence de valeur', () => {
    expect(parseAppDataValue(null)).toBeNull();
    expect(parseAppDataValue(12)).toBe(12);
    expect(parseAppDataValue(true)).toBe(true);
    expect(parseAppDataValue([])).toEqual([]);
  });

  it('signale toujours un texte qui n\'est pas du JSON', () => {
    expect(() => parseAppDataValue('pas du json')).toThrow();
  });
});

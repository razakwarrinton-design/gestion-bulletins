// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const store = new Map();
const upserts = [];
let upsertError = null;
// Fonctions appelées par le temps réel (une par abonnement) : permet de simuler un changement venu d'ailleurs
const realtimeHandlers = [];

vi.mock('../config/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: (_col, key) => ({
          single: async () =>
            store.has(key)
              ? { data: { value: store.get(key) }, error: null }
              : { data: null, error: { code: 'PGRST116' } },
        }),
      }),
      upsert: async (row) => {
        upserts.push(row);
        if (upsertError) return { error: upsertError };
        store.set(row.key, row.value);
        return { error: null };
      },
    }),
    channel: () => ({
      on(_type, _filter, handler) { realtimeHandlers.push(handler); return this; },
      subscribe() { return this; },
    }),
    removeChannel() {},
  },
}));

import { useSupabaseState } from './useSupabaseState';

beforeEach(() => {
  store.clear();
  upserts.length = 0;
  realtimeHandlers.length = 0;
  upsertError = null;
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

const mount = async (key, defaultValue) => {
  const hook = renderHook(() => useSupabaseState(key, defaultValue));
  await waitFor(() => expect(hook.result.current[2]).toBe(false)); // fin du chargement
  return hook;
};

describe('useSupabaseState', () => {
  it('renvoie la valeur par défaut quand rien n\'est stocké', async () => {
    const { result } = await mount('k', ['défaut']);
    expect(result.current[0]).toEqual(['défaut']);
  });

  it('relit la valeur stockée (format existant : JSON dans la colonne jsonb)', async () => {
    store.set('k', JSON.stringify({ name: 'Collège' }));
    const { result } = await mount('k', {});
    expect(result.current[0]).toEqual({ name: 'Collège' });
  });

  it('relit aussi une ligne qui contient directement un tableau jsonb (script d\'installation) sans erreur', async () => {
    const years = [{ id: 1, year: '2024-2025', isActive: true }];
    store.set('academicYears', years); // pas une chaîne : PostgREST renvoie le tableau déjà décodé
    const { result } = await mount('academicYears', [{ id: 9, year: '2026-2027' }]);

    expect(result.current[0]).toEqual(years);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('une ligne en ancien format est réécrite en texte JSON à la première modification', async () => {
    store.set('academicYears', [{ id: 1, year: '2024-2025' }]);
    const { result } = await mount('academicYears', []);

    await act(async () => { await result.current[1]((prev) => [...prev, { id: 2, year: '2025-2026' }]); });

    expect(upserts.at(-1).value).toBe(JSON.stringify([{ id: 1, year: '2024-2025' }, { id: 2, year: '2025-2026' }]));
  });

  it('un changement en temps réel est relu dans les deux formats', async () => {
    const { result } = await mount('k', []);
    expect(realtimeHandlers).toHaveLength(1);

    act(() => realtimeHandlers[0]({ new: { key: 'k', value: JSON.stringify(['texte']) } }));
    expect(result.current[0]).toEqual(['texte']);

    act(() => realtimeHandlers[0]({ new: { key: 'k', value: ['tableau'] } }));
    expect(result.current[0]).toEqual(['tableau']);
  });

  it('enregistre une valeur directe', async () => {
    const { result } = await mount('k', []);
    await act(async () => { await result.current[1](['a']); });
    expect(result.current[0]).toEqual(['a']);
    expect(upserts.at(-1)).toMatchObject({ key: 'k', value: JSON.stringify(['a']) });
  });

  it('accepte une mise à jour fonctionnelle et l\'enregistre vraiment', async () => {
    // Régression : logActivity appelait setActivities(prev => [...]) ; la fonction était
    // envoyée telle quelle à Supabase (JSON.stringify(fn) === undefined) et rien n'était sauvegardé.
    const { result } = await mount('activities', [{ id: 1 }]);
    await act(async () => { await result.current[1](prev => [{ id: 2 }, ...prev]); });

    expect(result.current[0]).toEqual([{ id: 2 }, { id: 1 }]);
    expect(upserts.at(-1).value).toBe(JSON.stringify([{ id: 2 }, { id: 1 }]));
  });

  it('enchaîne deux mises à jour fonctionnelles sans perdre la première', async () => {
    const { result } = await mount('k', []);
    await act(async () => {
      const update = result.current[1];
      await Promise.all([update(prev => [...prev, 'a']), update(prev => [...prev, 'b'])]);
    });
    expect(result.current[0]).toEqual(['a', 'b']);
    expect(upserts.at(-1).value).toBe(JSON.stringify(['a', 'b']));
  });

  it('revient à la valeur précédente quand la sauvegarde échoue', async () => {
    store.set('k', JSON.stringify(['avant']));
    const { result } = await mount('k', []);
    upsertError = new Error('permission refusée');

    await act(async () => { await result.current[1](['après']); });

    expect(result.current[0]).toEqual(['avant']);
  });
});

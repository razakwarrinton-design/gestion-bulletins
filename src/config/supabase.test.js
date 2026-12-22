import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// vi.mock est remonté avant le reste du fichier : le simulacre doit être créé avec vi.hoisted
const { createClient } = vi.hoisted(() => ({ createClient: vi.fn(() => ({ fake: 'client' })) }));
vi.mock('@supabase/supabase-js', () => ({ createClient }));

// Le module lit les variables d'environnement à l'import : on le recharge pour chaque cas.
const load = async () => {
  vi.resetModules();
  return import('./supabase');
};

beforeEach(() => {
  createClient.mockClear();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => vi.unstubAllEnvs());

describe('configuration Supabase', () => {
  it('retire le retour à la ligne collé au bout des variables (sinon « apikey=…%0A » est refusé en temps réel)', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://projet.supabase.co\n');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'sb_publishable_exemple\n');

    const { supabaseConfigured } = await load();

    expect(supabaseConfigured).toBe(true);
    expect(createClient).toHaveBeenCalledTimes(1);
    expect(createClient).toHaveBeenCalledWith('https://projet.supabase.co', 'sb_publishable_exemple');
  });

  it('retire aussi les espaces et retours chariot (Windows) autour des valeurs', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '  https://projet.supabase.co\r\n');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '\tsb_publishable_exemple \r\n');

    await load();

    expect(createClient).toHaveBeenCalledWith('https://projet.supabase.co', 'sb_publishable_exemple');
  });

  it('laisse des valeurs déjà propres inchangées', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://projet.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'sb_publishable_exemple');

    await load();

    expect(createClient).toHaveBeenCalledWith('https://projet.supabase.co', 'sb_publishable_exemple');
  });

  it('une variable qui ne contient que des espaces compte comme absente', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://projet.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', ' \n');

    const { supabase, supabaseConfigured } = await load();

    expect(supabaseConfigured).toBe(false);
    expect(supabase).toBeNull();
    expect(createClient).not.toHaveBeenCalled();
  });

  it('sans variables, pas de client (comportement inchangé)', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');

    const { supabase, supabaseConfigured } = await load();

    expect(supabaseConfigured).toBe(false);
    expect(supabase).toBeNull();
  });
});

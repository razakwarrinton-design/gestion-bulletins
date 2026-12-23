// @vitest-environment jsdom
//
// Arrivée par le lien « mot de passe oublié » : le client d'authentification ouvre la session puis retire le jeton de
// l'adresse. Le nouveau mot de passe doit être demandé même si l'événement PASSWORD_RECOVERY a échappé à l'application.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

const RECOVERY_HASH = '#access_token=jeton&expires_in=3600&refresh_token=r&token_type=bearer&type=recovery';

// L'adresse est en place avant le chargement des modules : c'est à ce moment-là que le hook la lit
const state = vi.hoisted(() => {
  window.history.replaceState(null, '', '/#access_token=jeton&expires_in=3600&refresh_token=r&token_type=bearer&type=recovery');
  return { clientUsesLink: true };
});

vi.mock('../config/supabase', () => {
  const user = { id: 'u1', email: 'awa@ecole.test' };
  const profile = { id: 'u1', email: 'awa@ecole.test', first_name: 'Awa', last_name: 'Kossi', role: 'admin' };
  return {
    supabaseConfigured: true,
    supabase: {
      from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: profile, error: null }) }) }) }),
      auth: {
        // Comme le vrai client : session ouverte avec le jeton du lien, jeton retiré de l'adresse. Lien inutilisable :
        // le jeton reste dans l'adresse, la session éventuelle est celle déjà ouverte sur l'appareil.
        getSession: async () => {
          if (state.clientUsesLink) window.history.replaceState(null, '', '/');
          return { data: { session: { user } }, error: null };
        },
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      },
    },
  };
});

import { useSupabaseAuth } from './useSupabaseAuth';

const mount = async () => {
  const hook = renderHook(() => useSupabaseAuth());
  await waitFor(() => expect(hook.result.current.initializing).toBe(false));
  return hook;
};

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('useSupabaseAuth : arrivée par le lien « mot de passe oublié »', () => {
  it('le client a utilisé le lien : le nouveau mot de passe est demandé, sans attendre l’événement', async () => {
    state.clientUsesLink = true;
    const { result } = await mount();
    expect(result.current.passwordRecovery).toBe(true);
    expect(result.current.user.email).toBe('awa@ecole.test');
  });

  it('le jeton est resté dans l’adresse (lien inutilisable) : rien n’est demandé à la session déjà ouverte', async () => {
    window.history.replaceState(null, '', `/${RECOVERY_HASH}`);
    state.clientUsesLink = false;
    const { result } = await mount();
    expect(result.current.passwordRecovery).toBe(false);
  });
});

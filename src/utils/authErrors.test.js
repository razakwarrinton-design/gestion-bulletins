import { describe, it, expect } from 'vitest';
import { authErrorMessage } from './authErrors';

describe('authErrorMessage', () => {
  it('trop de demandes (limite d’envoi d’e-mails ou intervalle minimal entre deux demandes)', () => {
    const expected = /^Trop de demandes en peu de temps/;
    expect(authErrorMessage({ status: 429, code: 'over_email_send_rate_limit', message: 'email rate limit exceeded' })).toMatch(expected);
    expect(authErrorMessage({ status: 429, code: 'over_request_rate_limit', message: 'For security purposes, you can only request this after 42 seconds.' })).toMatch(expected);
    expect(authErrorMessage({ message: 'email rate limit exceeded' })).toMatch(expected);
  });

  it('adresse refusée par l’envoi d’e-mails par défaut de Supabase : renvoie vers l’administrateur', () => {
    expect(authErrorMessage({ status: 400, code: 'email_address_not_authorized', message: 'Email address not authorized' }))
      .toMatch(/l'envoi d'e-mails n'est pas encore configuré/);
    expect(authErrorMessage({ message: 'Email address not authorized' })).toMatch(/Prévenez l'administrateur/);
  });

  it('mot de passe refusé : identique à l’ancien, trop faible, présent dans des fuites', () => {
    expect(authErrorMessage({ code: 'same_password', message: 'New password should be different from the old password.' }))
      .toBe("Choisissez un mot de passe différent de l'ancien.");
    expect(authErrorMessage({ code: 'weak_password', message: 'Password should be at least 6 characters.', reasons: ['length'] }))
      .toMatch(/^Mot de passe trop faible/);
    expect(authErrorMessage({ code: 'weak_password', message: 'Password is known to be weak', reasons: ['pwned'] }))
      .toMatch(/fuites de données connues/);
  });

  it('session du lien absente ou expirée', () => {
    expect(authErrorMessage({ name: 'AuthSessionMissingError', message: 'Auth session missing!' })).toMatch(/^Le lien a expiré/);
    expect(authErrorMessage({ code: 'session_not_found', message: 'Session not found' })).toMatch(/^Le lien a expiré/);
  });

  it('réseau coupé', () => {
    expect(authErrorMessage({ name: 'AuthRetryableFetchError', message: 'Failed to fetch', status: 0 }))
      .toMatch(/^Connexion au serveur impossible/);
    expect(authErrorMessage(new TypeError('Load failed'))).toMatch(/^Connexion au serveur impossible/);
  });

  it('erreur inconnue : garde le message d’origine', () => {
    expect(authErrorMessage({ message: 'Something unexpected' })).toBe('Something unexpected');
    expect(authErrorMessage({})).toBe('Une erreur est survenue. Réessayez.');
    expect(authErrorMessage(null)).toBe('');
  });
});

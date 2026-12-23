import { describe, it, expect } from 'vitest';
import { isRecoveryLink, authLinkError } from './authRedirect';

describe('isRecoveryLink', () => {
  it('reconnaît le retour d’un lien « mot de passe oublié »', () => {
    expect(isRecoveryLink('#access_token=abc&expires_in=3600&refresh_token=r&token_type=bearer&type=recovery')).toBe(true);
  });

  it('ne confond pas avec une confirmation d’inscription, un jeton absent ou un écran de l’application', () => {
    expect(isRecoveryLink('#access_token=abc&refresh_token=r&type=signup')).toBe(false);
    expect(isRecoveryLink('#type=recovery')).toBe(false);
    expect(isRecoveryLink('#/dashboard')).toBe(false);
    expect(isRecoveryLink('')).toBe(false);
    expect(isRecoveryLink(undefined)).toBe(false);
  });
});

describe('authLinkError', () => {
  it('lien expiré ou déjà utilisé (adresse exacte renvoyée par Supabase) : message en français', () => {
    const hash = '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired&sb=';
    expect(authLinkError(hash)).toMatch(/^Ce lien a expiré ou a déjà servi\./);
    expect(authLinkError(hash)).toMatch(/«\u00a0Oublié\u00a0\?\u00a0»/); // insécables : rien ne reste seul en fin de ligne
  });

  it('autre refus : reprend l’explication du serveur', () => {
    expect(authLinkError('#error=server_error&error_description=Database+error'))
      .toBe("Le lien reçu par e-mail n'a pas pu être utilisé (Database error). Demandez-en un nouveau.");
  });

  it('rien à signaler : écrans de l’application, lien valable, adresse vide', () => {
    expect(authLinkError('#/classes')).toBeNull();
    expect(authLinkError('#access_token=abc&type=recovery')).toBeNull();
    expect(authLinkError('')).toBeNull();
  });
});

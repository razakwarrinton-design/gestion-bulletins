// Mot de passe oublié, sur téléphone (375 px), avec le vrai client d'authentification : seules les réponses du serveur
// Supabase sont simulées. Avant ces contrôles, « Oublié ? » ne faisait rien, et le lien envoyé par e-mail menait à une
// page /reset-password qui n'existe pas (erreur 404).
import { test, expect } from '@playwright/test';
import { mockSupabase, recoveryLinkHash } from './support/mockSupabase';

test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

const horizontalScroll = (page) => page.evaluate(() => ({
  scroll: document.documentElement.scrollWidth,
  client: document.documentElement.clientWidth,
}));

test('« Oublié ? » demande le lien à Supabase, avec un retour vers la racine de l’application', async ({ page, context, baseURL }) => {
  const unexpected = await mockSupabase(context, { signedIn: false });
  await page.goto('/');
  await page.getByPlaceholder('votre@email.com').fill('awa@ecole.test');
  await page.getByRole('button', { name: 'Oublié ?' }).click();
  await expect(page.getByRole('heading', { name: /Mot de passe oublié/ })).toBeVisible();

  const request = page.waitForRequest((r) => r.url().includes('/auth/v1/recover'));
  await page.getByRole('button', { name: 'Envoyer le lien' }).click();
  const sent = await request;
  expect(sent.method()).toBe('POST');
  expect(sent.postDataJSON().email).toBe('awa@ecole.test');
  expect(new URL(sent.url()).searchParams.get('redirect_to')).toBe(new URL('/', baseURL).href);

  await expect(page.getByText(/un e-mail vient de lui être envoyé/)).toBeVisible();
  const { scroll, client } = await horizontalScroll(page);
  expect(scroll).toBeLessThanOrEqual(client);
  expect(unexpected).toEqual([]);
});

test('arrivée par le lien : nouveau mot de passe enregistré, puis entrée dans l’application', async ({ page, context }) => {
  const unexpected = await mockSupabase(context, { role: 'admin', signedIn: false });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto(`/${recoveryLinkHash()}`);
  await expect(page.getByRole('heading', { name: /Nouveau mot de passe/ })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText('admin@ecole.test')).toBeVisible();
  expect(page.url()).not.toContain('access_token'); // le jeton ne reste pas dans l'adresse
  const { scroll, client } = await horizontalScroll(page);
  expect(scroll).toBeLessThanOrEqual(client);

  await page.getByLabel('Nouveau mot de passe').fill('nouveau-secret');
  await page.getByLabel('Confirmer le mot de passe').fill('nouveau-secret');
  const request = page.waitForRequest((r) => r.url().includes('/auth/v1/user') && r.method() === 'PUT');
  await page.getByRole('button', { name: 'Enregistrer le nouveau mot de passe' }).click();
  expect((await request).postDataJSON().password).toBe('nouveau-secret');

  await expect(page.getByText('Nouveau mot de passe enregistré.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tableau de bord' }).first()).toBeVisible();
  expect(errors).toEqual([]);
  expect(unexpected).toEqual([]);
});

test('lien expiré : la page de connexion l’explique, et l’erreur quitte l’adresse', async ({ page, context, baseURL }) => {
  const unexpected = await mockSupabase(context, { signedIn: false });
  await page.goto('/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired&sb=');
  await expect(page.getByText(/Ce lien a expiré ou a déjà servi/)).toBeVisible();
  await expect(page).toHaveURL(new URL('/', baseURL).href);
  expect(unexpected).toEqual([]);
});

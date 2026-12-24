// Import / export Excel dans un vrai navigateur : ce sont les versions « navigateur » de read-excel-file et
// write-excel-file qui servent ici, pas celles des tests unitaires.
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { readSheet } from 'read-excel-file/node';
import { mockSupabase, buildData } from './support/mockSupabase';

async function openImportExport(page, context) {
  const unexpected = await mockSupabase(context, { data: buildData({ subjectCount: 2, studentCount: 3 }) });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/#/importexport');
  await expect(page.getByRole('heading', { name: /Import \/ Export Excel/ })).toBeVisible();
  return { unexpected, errors };
}

const exportBlock = (page) => page.locator('div', { has: page.getByRole('heading', { name: 'Exporter des données' }) }).last();
const importBlock = (page, title) => page.locator('div', { has: page.getByRole('heading', { name: title }) }).last();

test('exporter les notes télécharge un .xlsx lisible, qui se réimporte', async ({ page, context }) => {
  const { errors } = await openImportExport(page, context);
  await exportBlock(page).getByRole('combobox').first().selectOption('1');

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter les notes' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('Notes_6ème A_T1.xlsx');
  const path = await download.path();
  const rows = await readSheet(await readFile(path));
  expect(rows[0]).toEqual(['Nom', 'Prénom', 'Mathématiques', 'Français', 'Moyenne']);
  expect(rows).toHaveLength(4);
  // page ouverte directement : les notes doivent être chargées (elles ne l'étaient pas, le fichier sortait vide)
  expect(rows[1].slice(0, 4)).toEqual(['Nom1', 'Prénom1', 14, 6]);
  expect(Number(rows[1][4])).toBeGreaterThan(0);
  await expect(page.getByText('Fichier Excel exporté !')).toBeVisible();

  // le même fichier, réimporté dans la classe : une requête d'enregistrement de notes part
  await importBlock(page, '📥 Importer des notes').getByRole('combobox').selectOption('1');
  const saved = page.waitForRequest((r) => /rest\/v1\/grades/.test(r.url()) && ['POST', 'PATCH', 'PUT'].includes(r.method()));
  await importBlock(page, '📥 Importer des notes').locator('input[type=file]').setInputFiles(path);
  expect((await saved).postData()).toMatch(/"value":\s*\d/);
  await expect(page.getByText(/note\(s\) importée\(s\)/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('exporter le classement télécharge un .xlsx trié', async ({ page, context }) => {
  await openImportExport(page, context);
  await exportBlock(page).getByRole('combobox').first().selectOption('1');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter le classement' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('Classement_6ème A_T1.xlsx');
  const rows = await readSheet(await readFile(await download.path()));
  expect(rows[0]).toEqual(['Rang', 'Nom', 'Prénom', 'Moyenne', 'Mention']);
  expect(rows.slice(1).map((r) => r[0])).toEqual([1, 2, 3]);
  const averages = rows.slice(1).map((r) => r[3]);
  expect(averages.every((a) => a > 0)).toBe(true);
  expect([...averages].sort((a, b) => b - a)).toEqual(averages);
});

test('importer des élèves depuis un CSV d’Excel en français garde les accents', async ({ page, context }) => {
  await openImportExport(page, context);
  const csv = 'Nom;Prénom;Classe\r\nDossou;Éléonore;6ème A\r\n';
  const posted = page.waitForRequest((r) => /rest\/v1\/students/.test(r.url()) && r.method() === 'POST');
  await importBlock(page, '📥 Importer des élèves').locator('input[type=file]').setInputFiles({
    name: 'eleves.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'latin1'), // Windows-1252
  });
  expect((await posted).postData()).toContain('Éléonore');
});

test('un ancien fichier .xls est refusé avec la marche à suivre', async ({ page, context }) => {
  await openImportExport(page, context);
  await importBlock(page, '📥 Importer des élèves').locator('input[type=file]').setInputFiles({
    name: 'eleves.xls', mimeType: 'application/vnd.ms-excel',
    buffer: Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0, 0, 0]),
  });
  await expect(page.getByText(/format \.xls \(Excel 97-2003\)/)).toBeVisible();
});

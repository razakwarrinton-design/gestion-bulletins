import { describe, it, expect } from 'vitest';
import { parseCsv, rowsToObjects } from './sheetRows';

describe('rowsToObjects', () => {
  it('la première ligne donne les en-têtes, les cellules vides sont omises', () => {
    expect(rowsToObjects([
      ['Nom', 'Prénom', 'Note'],
      ['Mensah', 'Koffi', 12.5],
      ['Dossou', null, ''],
    ])).toEqual([{ Nom: 'Mensah', Prénom: 'Koffi', Note: 12.5 }, { Nom: 'Dossou' }]);
  });

  it('garde les lignes vides pour que le rang suive la numérotation d’Excel', () => {
    const rows = rowsToObjects([['Nom'], ['A'], [], [null], ['B']]);
    expect(rows).toEqual([{ Nom: 'A' }, {}, {}, { Nom: 'B' }]);
  });

  it('saute les lignes vides avant les en-têtes', () => {
    expect(rowsToObjects([[], [null, ''], ['Nom'], ['A']])).toEqual([{ Nom: 'A' }]);
  });

  it('ignore une colonne sans en-tête et numérote un en-tête répété', () => {
    expect(rowsToObjects([
      [' Nom ', null, 'Note', 'Note'],
      ['A', 'perdu', 10, 12],
    ])).toEqual([{ Nom: 'A', Note: 10, Note_1: 12 }]);
  });

  it('un en-tête numérique est un texte comme un autre', () => {
    expect(rowsToObjects([[2024], [5]])).toEqual([{ 2024: 5 }]);
  });

  it('un tableau vide ne donne aucune ligne', () => {
    expect(rowsToObjects([])).toEqual([]);
    expect(rowsToObjects([[null], []])).toEqual([]);
  });
});

describe('parseCsv', () => {
  it('reconnaît le point-virgule d’Excel en français, avec des virgules décimales', () => {
    expect(parseCsv('Nom;Note\r\nMensah;12,5\r\n')).toEqual([['Nom', 'Note'], ['Mensah', '12,5']]);
  });

  it('reconnaît la virgule et la tabulation', () => {
    expect(parseCsv('Nom,Note\nA,12\n')).toEqual([['Nom', 'Note'], ['A', '12']]);
    expect(parseCsv('Nom\tNote\nA\t12')).toEqual([['Nom', 'Note'], ['A', '12']]);
  });

  it('lit les cellules entre guillemets : séparateur, guillemet doublé, retour à la ligne', () => {
    expect(parseCsv('Nom;Remarque\n"N\'Dri; Éléonore";"Elle a dit ""bravo""\net plus"\n')).toEqual([
      ['Nom', 'Remarque'],
      ["N'Dri; Éléonore", 'Elle a dit "bravo"\net plus'],
    ]);
  });

  it('un séparateur entre guillemets dans l’en-tête ne trompe pas la détection', () => {
    expect(parseCsv('"Nom, Prénom";Classe\n"Mensah, Koffi";6ème A')).toEqual([
      ['Nom, Prénom', 'Classe'],
      ['Mensah, Koffi', '6ème A'],
    ]);
  });

  it('garde les lignes vides au milieu et les cellules vides', () => {
    expect(parseCsv('Nom;Note\n\nA;\n')).toEqual([['Nom', 'Note'], [''], ['A', '']]);
  });

  it('un fichier vide ne donne aucune ligne', () => {
    expect(parseCsv('')).toEqual([]);
  });
});

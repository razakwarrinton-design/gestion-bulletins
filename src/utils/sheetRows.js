// Passage d'un tableau de cellules (feuille Excel ou CSV) aux lignes { colonne: valeur } qu'attendent les fonctions
// d'import : fonctions pures, testées sans navigateur.

const isEmptyCell = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

/**
 * Lignes { en-tête: valeur } d'un tableau de cellules. La première ligne non vide donne les en-têtes ; chaque ligne
 * suivante, même vide, donne un objet, pour que le rang d'une ligne garde la numérotation d'Excel (en-tête = ligne 1).
 * Une colonne sans en-tête est ignorée (rien ne dit ce qu'elle contient) ; un en-tête répété devient « Nom_1 »,
 * « Nom_2 »… pour qu'aucune valeur n'en écrase une autre. Les cellules vides sont omises.
 */
export function rowsToObjects(table) {
  const start = table.findIndex((row) => (row ?? []).some((v) => !isEmptyCell(v)));
  if (start === -1) return [];
  const seen = new Map();
  const headers = table[start].map((h) => {
    if (isEmptyCell(h)) return null;
    const name = String(h).trim();
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    return count === 0 ? name : `${name}_${count}`;
  });
  return table.slice(start + 1).map((row) => {
    const object = {};
    headers.forEach((header, i) => {
      const value = row?.[i];
      if (header !== null && !isEmptyCell(value)) object[header] = value;
    });
    return object;
  });
}

/** Séparateur d'un CSV : celui des trois (« ; » d'Excel en français, « , », tabulation) le plus présent en ligne 1. */
function detectDelimiter(text) {
  const counts = { ';': 0, ',': 0, '\t': 0 };
  let quoted = false;
  for (const ch of text) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && (ch === '\n' || ch === '\r')) break;
    else if (!quoted && ch in counts) counts[ch]++;
  }
  return Object.entries(counts).reduce((best, entry) => (entry[1] > best[1] ? entry : best), [';', 0])[0];
}

/**
 * Tableau de cellules d'un texte CSV (RFC 4180) : guillemets doubles, « "" » pour un guillemet, retours à la ligne
 * dans une cellule entre guillemets, fins de ligne Windows ou Unix. Les valeurs restent du texte : la note « 12,5 »
 * est reconnue ensuite par la lecture des notes.
 */
export function parseCsv(text) {
  const delimiter = detectDelimiter(text);
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') {
      quoted = true;
    } else if (ch === delimiter) {
      row.push(cell); cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

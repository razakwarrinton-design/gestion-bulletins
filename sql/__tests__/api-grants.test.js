// Droits de l'API (sql/api-grants.sql) sur un vrai PostgreSQL : un visiteur non connecté reçoit des réponses vides
// sans pouvoir appeler aucune fonction, les comptes connectés gardent ce dont l'application a besoin, et les
// déclencheurs (auteur, journal d'audit, création du profil) fonctionnent toujours.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createDatabase, asUser, readScript } from './harness';
import { INSTALL_SCRIPTS } from '../../scripts/build-baseline.mjs';

const ADMIN = '00000000-0000-0000-0000-00000000000a';
const PARENT = '00000000-0000-0000-0000-0000000000d1';

let db;
const run = (userId, sql) => asUser(db, userId, () => db.query(sql));
const refused = async (userId, sql) => {
  try { await run(userId, sql); return false; } catch (e) { return /permission denied/.test(e.message); }
};

beforeAll(async () => {
  db = await createDatabase(INSTALL_SCRIPTS);
  for (const [id, email] of [[ADMIN, 'admin@ecole.test'], [PARENT, 'p@parents.test']]) {
    await db.exec(`INSERT INTO auth.users (id, email) VALUES ('${id}', '${email}')`);
  }
  await db.exec(`
    UPDATE user_profiles SET role = 'admin', first_name = 'Awa', last_name = 'Kossi' WHERE id = '${ADMIN}';
    UPDATE user_profiles SET role = 'parent' WHERE id = '${PARENT}';
    INSERT INTO classes (id, name) VALUES (1, '6ème A');
    INSERT INTO subjects (id, name, coefficient) VALUES (1, 'Maths', 2);
    INSERT INTO students (id, first_name, last_name, class_id) VALUES (1, 'Koffi', 'Mensah', 1);
    INSERT INTO parent_students (parent_id, student_id) VALUES ('${PARENT}', 1);
    INSERT INTO grades (id, student_id, subject_id, trimester, academic_year, value) VALUES ('g1', 1, 1, '1', '2025-2026', 15);
  `);
}, 120_000);

afterAll(async () => { await db?.close(); });

describe('visiteur non connecté', () => {
  it('lit les tables sans erreur, mais ne reçoit aucune ligne', async () => {
    for (const table of ['classes', 'students', 'subjects', 'grades', 'app_data', 'user_profiles']) {
      expect((await run(null, `SELECT * FROM ${table}`)).rows, table).toEqual([]);
    }
  });

  it('ne peut appeler aucune fonction de la base', async () => {
    const { rows } = await db.query(`
      SELECT p.proname FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.prokind = 'f' AND has_function_privilege('anon', p.oid, 'EXECUTE')`);
    expect(rows.map((r) => r.proname)).toEqual([]);
    expect(await refused(null, `SELECT public.get_user_role()`)).toBe(true);
    expect(await refused(null, `SELECT public.purge_audit_logs(400)`)).toBe(true);
  });

  it('une fonction ajoutée plus tard lui est fermée dès que le script est rejoué', async () => {
    await db.exec(`CREATE FUNCTION public.later_fn() RETURNS int LANGUAGE sql AS 'SELECT 1'`);
    // pas de droit donné d'office au rôle anon ; le droit « tout le monde » de PostgreSQL, lui, existe jusqu'au rejeu
    expect((await db.query(`SELECT has_function_privilege('anon', 'public.later_fn()', 'EXECUTE') AS x`)).rows[0].x).toBe(true);
    await db.exec(readScript('api-grants.sql'));
    expect(await refused(null, `SELECT public.later_fn()`)).toBe(true);
    expect((await run(ADMIN, `SELECT public.later_fn() AS v`)).rows[0].v).toBe(1);
    await db.exec(`DROP FUNCTION public.later_fn()`);
  });

  it('toutes les règles d\'accès sont réservées aux comptes connectés', async () => {
    const { rows } = await db.query(`SELECT tablename, policyname FROM pg_policies
      WHERE schemaname = 'public' AND roles <> ARRAY['authenticated']::name[]`);
    expect(rows).toEqual([]);
  });
});

describe('comptes connectés', () => {
  it('l\'administrateur lit et modifie comme avant', async () => {
    expect((await run(ADMIN, `SELECT public.get_user_role() AS r`)).rows[0].r).toBe('admin');
    expect((await run(ADMIN, `SELECT name FROM classes`)).rows).toEqual([{ name: '6ème A' }]);
  });

  it('le parent lit les notes de son enfant et son rang', async () => {
    expect((await run(PARENT, `SELECT value FROM grades`)).rows.map((r) => Number(r.value))).toEqual([15]);
    const rank = (await run(PARENT, `SELECT * FROM child_class_rank(1, '1', '2025-2026')`)).rows;
    expect(rank[0]).toMatchObject({ rank: 1, total: 1 });
  });

  it('une fonction de déclencheur ne s\'appelle pas directement', async () => {
    expect(await refused(ADMIN, `SELECT public.audit_row_change()`)).toBe(true);
  });
});

describe('les déclencheurs fonctionnent toujours', () => {
  it('auteur d\'une activité et journal d\'audit', async () => {
    const author = (await run(ADMIN, `INSERT INTO activities (action) VALUES ('Essai') RETURNING user_name, user_role`)).rows[0];
    expect(author).toEqual({ user_name: 'Awa Kossi', user_role: 'admin' });
    await run(ADMIN, `UPDATE classes SET name = '6ème B' WHERE id = 1`);
    const log = (await run(ADMIN, `SELECT action, table_name FROM audit_logs WHERE table_name = 'classes' AND action = 'UPDATE'`)).rows;
    expect(log).toHaveLength(1);
  });

  it('une inscription crée toujours le profil', async () => {
    const id = '00000000-0000-0000-0000-0000000000e9';
    await db.exec(`INSERT INTO auth.users (id, email) VALUES ('${id}', 'nouveau@ecole.test')`);
    expect((await db.query(`SELECT count(*)::int AS n FROM user_profiles WHERE id = '${id}'`)).rows[0].n).toBe(1);
  });
});

it('le script se rejoue sans erreur', async () => {
  await db.exec(readScript('api-grants.sql'));
  expect(await refused(null, `SELECT public.is_staff()`)).toBe(true);
});

-- ============================================
-- DROITS DE L'API : avertissements de sécurité de Supabase (Security Advisor)
-- ============================================
-- À exécuter en DERNIER, après tous les autres scripts (il s'applique à toutes les règles et fonctions
-- déjà créées). Rejouable sans effet de bord ; à rejouer après l'ajout d'un nouveau script.
--
--   * Les règles d'accès (RLS) ne concernent que les comptes connectés : un visiteur non connecté (rôle anon)
--     obtient une réponse vide, comme avant, mais n'exécute plus aucune fonction de contrôle des droits.
--   * Aucune fonction de la base n'est appelable sans être connecté.
--   * Les fonctions de déclencheur (triggers) ne sont appelables par personne : elles s'exécutent quand une
--     ligne change, ce qui ne demande pas ce droit.
--   * Les comptes connectés gardent les fonctions dont l'application a besoin ; chacune vérifie elle-même le
--     rôle de l'appelant.
--   * L'interface GraphQL, que l'application n'utilise pas, est retirée : elle listait les tables à tout
--     visiteur. Pour la remettre : Database → Extensions → pg_graphql dans le tableau de bord Supabase.
-- 1. Règles d'accès réservées aux comptes connectés
DO $$
DECLARE p record;
BEGIN
  FOR p IN
    SELECT schemaname, tablename, policyname FROM pg_policies
    WHERE schemaname = 'public' AND roles && ARRAY['public', 'anon']::name[]
  LOOP
    EXECUTE format('ALTER POLICY %I ON %I.%I TO authenticated', p.policyname, p.schemaname, p.tablename);
  END LOOP;
END $$;

-- 2. Aucune fonction appelable sans être connecté. Une fonction créée plus tard reste ouverte à tous (droit par
--    défaut de PostgreSQL) jusqu'à ce que ce script soit rejoué : d'où « à rejouer après l'ajout d'un nouveau script ».
DO $$
DECLARE f record;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prokind = 'f'
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f.sig);
  END LOOP;
END $$;
-- Supabase accorde aussi d'office le droit au rôle anon sur chaque nouvelle fonction : ce droit-là n'est plus donné.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM anon;

-- 3. Fonctions de déclencheur : appelables par personne directement
DO $$
DECLARE f record;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prorettype = 'trigger'::regtype
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM authenticated', f.sig);
  END LOOP;
END $$;

-- 4. Fonctions dont les comptes connectés ont besoin : contrôle des droits dans les règles d'accès, et fonctions
--    appelées par l'application (chacune vérifie elle-même le rôle de l'appelant)
DO $$
DECLARE f record;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname IN (
      'get_user_role', 'is_staff', 'is_member', 'is_parent_of', 'child_class_rank',
      'notify_announcement', 'notify_class_parents', 'purge_audit_logs', 'purge_notifications', 'purge_client_errors')
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', f.sig);
  END LOOP;
END $$;

-- 5. Chemin de recherche figé (une fonction ne doit pas dépendre du search_path de l'appelant)
DO $$
BEGIN
  IF to_regprocedure('public.generate_receipt_number()') IS NOT NULL THEN
    ALTER FUNCTION public.generate_receipt_number() SET search_path = public;
  END IF;
END $$;

-- 6. Interface GraphQL retirée : l'application passe uniquement par l'API REST.
--    Pour la remettre : Database → Extensions → pg_graphql dans le tableau de bord Supabase.
DROP EXTENSION IF EXISTS pg_graphql;

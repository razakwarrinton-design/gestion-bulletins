/**
 * Relit une valeur de la table `app_data`.
 *
 * L'application y écrit du JSON sérialisé en texte (valeur jsonb de type chaîne : voir useSupabaseState). Mais les
 * lignes créées par les scripts d'installation (sql/supabase-schema*.sql) ou à la main y mettent directement un
 * tableau ou un objet jsonb, que PostgREST renvoie déjà décodé : JSON.parse sur un objet lève alors
 * « "[object Object]" is not valid JSON » et la valeur stockée était ignorée au profit de la valeur par défaut.
 *
 * Une chaîne est donc décodée, tout le reste est pris tel quel. Une chaîne qui n'est pas du JSON valide lève
 * toujours une erreur, que l'appelant gère comme avant.
 */
export function parseAppDataValue(value) {
  return typeof value === 'string' ? JSON.parse(value) : value;
}

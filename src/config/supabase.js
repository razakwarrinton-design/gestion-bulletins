import { createClient } from '@supabase/supabase-js';
import { parseAppDataValue } from '../utils/appDataValue';

// Configuration Supabase
// IMPORTANT: À CONFIGURER AVEC VOS DONNÉES SUPABASE
// Une variable collée dans Vercel peut se terminer par un retour à la ligne. Dans un en-tête il est ignoré, mais la
// connexion en temps réel met la clé dans son adresse (« apikey=…%0A ») : le serveur la refusait (« HTTP Authentication
// failed ») et les mises à jour en direct ne marchaient pas.
const clean = (value) => (typeof value === 'string' ? value.trim() : value);
const SUPABASE_URL = clean(import.meta.env.VITE_SUPABASE_URL);
const SUPABASE_ANON_KEY = clean(import.meta.env.VITE_SUPABASE_ANON_KEY);
const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

if (!isSupabaseConfigured) {
  console.warn('Supabase env vars are missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
}

// Créer l'instance Supabase seulement si la configuration est présente
export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;
export const supabaseConfigured = isSupabaseConfigured;

// Fonctions utilitaires pour la gestion des données
export const getAppData = async (key) => {
  try {
    const { data, error } = await supabase
      .from('app_data')
      .select('*')
      .eq('key', key)
      .single();
    
    if (error) throw error;
    return data ? parseAppDataValue(data.value) : null;
  } catch (error) {
    console.error(`Erreur lors de la récupération de ${key}:`, error);
    return null;
  }
};

export const setAppData = async (key, value) => {
  try {
    const { error } = await supabase
      .from('app_data')
      .upsert({ key, value: JSON.stringify(value) });
    
    if (error) throw error;
    return true;
  } catch (error) {
    console.error(`Erreur lors de la sauvegarde de ${key}:`, error);
    return false;
  }
};

// Écouter les changements en temps réel
export const subscribeToAppData = (key, callback) => {
  const subscription = supabase
    .channel(`app_data_${key}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'app_data',
        filter: `key=eq.${key}`
      },
      (payload) => {
        if (payload.new.key === key) {
          callback(parseAppDataValue(payload.new.value));
        }
      }
    )
    .subscribe();

  return subscription;
};

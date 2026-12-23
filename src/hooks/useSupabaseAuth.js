import { useState, useEffect } from 'react';
import { supabase, supabaseConfigured } from '../config/supabase';
import { isRecoveryLink } from '../utils/authRedirect';
import { authErrorMessage } from '../utils/authErrors';

// Adresse d'arrivée, lue au chargement de la page : le client d'authentification en retire le jeton dès qu'il a ouvert
// la session d'un lien « mot de passe oublié ». Doublure de l'événement PASSWORD_RECOVERY, au cas où celui-ci serait
// émis avant que l'application ne l'écoute.
const OPENED_FROM_RECOVERY_LINK = typeof window !== 'undefined' && isRecoveryLink(window.location.hash);

/**
 * Hook personnalisé pour gérer l'authentification Supabase
 * Remplace le système d'authentification localStorage
 */
export function useSupabaseAuth() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  // `loading` : une opération est en cours (connexion, inscription…). `initializing` : la session
  // enregistrée dans le navigateur n'a pas encore été relue, seul moment où l'application affiche
  // un écran de chargement. Sans cette distinction, l'écran de chargement remplaçait la page de
  // connexion pendant chaque tentative, et son message d'erreur disparaissait avec elle.
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState(null);
  // Session ouverte par un lien « mot de passe oublié » : l'application demande le nouveau mot de passe avant d'entrer
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  // Charger le profil utilisateur
  const loadUserProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;
      setProfile(data);
      return { ok: true };
    } catch (err) {
      console.error('Erreur lors du chargement du profil:', err);
      setError(err.message);
      return { ok: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Charger la session au montage du composant
  useEffect(() => {
    if (!supabaseConfigured) {
      setError('Supabase non configuré. Vérifiez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY.');
      setLoading(false);
      setInitializing(false);
      return;
    }

    // Récupérer la session actuelle
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setUser(session?.user ?? null);
      // Le client a utilisé le lien puis retiré le jeton de l'adresse ; s'il y est encore, le lien n'a pas servi
      if (session?.user && OPENED_FROM_RECOVERY_LINK && !isRecoveryLink(window.location.hash)) {
        setPasswordRecovery(true);
      }
      if (session?.user) {
        await loadUserProfile(session.user.id);
      } else {
        setLoading(false);
      }
    }).catch((err) => {
      console.error('Erreur de lecture de la session:', err);
      setLoading(false);
    }).finally(() => setInitializing(false));

    // Écouter les changements d'authentification
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      setUser(session?.user ?? null);
      if (session?.user) {
        loadUserProfile(session.user.id);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Connexion avec email/mot de passe
  // Connexion avec email/mot de passe
  const signIn = async (email, password) => {
    if (!supabaseConfigured) {
      const message = 'Supabase non configuré. Impossible de se connecter.';
      setError(message);
      return { success: false, error: message };
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Charge le profil immédiatement. Un compte de connexion sans profil ne donnerait aucun accès :
      // on le dit, au lieu de laisser la page de connexion sans explication.
      if (data.user) {
        const loaded = await loadUserProfile(data.user.id);
        if (!loaded.ok) {
          await supabase.auth.signOut();
          throw new Error(`Connexion réussie, mais le profil de ce compte est introuvable (${loaded.error}). Contactez l'administrateur.`);
        }
      }

      return { success: true, user: data.user };
    } catch (err) {
      console.error('Erreur de connexion:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Inscription avec email/mot de passe
  // Note sécurité : le rôle n'est jamais choisi ici. Le profil (avec le rôle
  // 'secretaire' forcé côté base) est créé automatiquement par le trigger SQL
  // handle_new_user() — voir sql/supabase-security-rls.sql. Un admin doit ensuite
  // élever le rôle manuellement si nécessaire.
  const signUp = async (email, password, firstName, lastName) => {
    if (!supabaseConfigured) {
      const message = 'Supabase non configuré. Impossible de s\'inscrire.';
      setError(message);
      return { success: false, error: message };
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
          },
        },
      });

      if (error) throw error;

      // Pour ne pas révéler quels e-mails existent, Supabase répond « succès » à une inscription avec
      // une adresse déjà utilisée, mais sans identité ni session : rien ne se passerait à l'écran.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error('Un compte existe déjà avec cette adresse e-mail. Connectez-vous, ou utilisez « Oublié ? » pour réinitialiser le mot de passe.');
      }

      if (data.session && data.user) {
        await loadUserProfile(data.user.id);
      }

      // Sans session, le projet exige la confirmation de l'adresse e-mail avant la première connexion.
      return { success: true, user: data.user, needsEmailConfirmation: !data.session };
    } catch (err) {
      console.error('Erreur d\'inscription:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Déconnexion
  const signOut = async () => {
    if (!supabaseConfigured) {
      const message = 'Supabase non configuré. Impossible de se déconnecter.';
      setError(message);
      return { success: false, error: message };
    }

    try {
      setLoading(true);
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('Erreur de déconnexion:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Mot de passe oublié : Supabase envoie un lien par e-mail. Il ramène à la racine de l'application, la seule adresse
  // servie (l'ancienne adresse /reset-password n'existait pas : erreur 404), où le nouveau mot de passe est demandé.
  // Par discrétion, Supabase répond « envoyé » même quand aucun compte n'a cette adresse.
  const resetPassword = async (email) => {
    if (!supabaseConfigured) {
      const message = 'Supabase non configuré. Impossible de réinitialiser le mot de passe.';
      setError(message);
      return { success: false, error: message };
    }

    try {
      setLoading(true);
      setError(null);

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/`,
      });

      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.error('Erreur de réinitialisation:', err);
      const message = authErrorMessage(err);
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  // Nouveau mot de passe choisi après le lien reçu par e-mail : la session ouverte par le lien suffit
  const updatePassword = async (password) => {
    if (!supabaseConfigured) {
      const message = 'Supabase non configuré. Impossible de changer le mot de passe.';
      setError(message);
      return { success: false, error: message };
    }

    try {
      setLoading(true);
      setError(null);

      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      setPasswordRecovery(false);
      return { success: true };
    } catch (err) {
      console.error('Erreur de changement du mot de passe:', err);
      const message = authErrorMessage(err);
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  // Renoncer au nouveau mot de passe : la session ouverte par le lien est fermée, retour à la page de connexion
  const cancelPasswordRecovery = async () => {
    const result = await signOut();
    if (result.success) setPasswordRecovery(false);
    return result;
  };

  // Mettre à jour le profil
  const updateProfile = async (updates) => {
    if (!supabaseConfigured) {
      const message = 'Supabase non configuré. Impossible de mettre à jour le profil.';
      setError(message);
      return { success: false, error: message };
    }

    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('user_profiles')
        .update(updates)
        .eq('id', user.id)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);
      return { success: true, profile: data };
    } catch (err) {
      console.error('Erreur de mise à jour du profil:', err);
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  // Vérifier les permissions
  const hasPermission = (action) => {
    if (!profile) return false;

    const permissions = {
      admin: ['all'],
      professeur: ['viewGrades', 'editGrades', 'viewStudents', 'viewSubjects', 'editAppreciations'],
      secretaire: ['viewBulletins', 'printBulletins'],
    };

    return (
      permissions[profile.role]?.includes(action) ||
      permissions[profile.role]?.includes('all')
    );
  };

  // Formater l'utilisateur pour compatibilité avec l'ancien système
  const currentUser = profile
    ? {
      id: profile.id,
      email: profile.email,
      firstName: profile.first_name,
      lastName: profile.last_name,
      role: profile.role,
    }
    : null;

  return {
    user,
    profile,
    currentUser, // Format compatible avec l'ancien système
    loading,
    initializing,
    error,
    signIn,
    signUp,
    signOut,
    resetPassword,
    // Vrai tant que le nouveau mot de passe n'est pas choisi (et seulement avec une session ouverte)
    passwordRecovery: passwordRecovery && Boolean(user),
    updatePassword,
    cancelPasswordRecovery,
    updateProfile,
    hasPermission,
    isAuthenticated: !!user,
  };
}

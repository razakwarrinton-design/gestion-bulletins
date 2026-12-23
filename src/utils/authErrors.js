/**
 * Erreurs de Supabase Auth pendant la réinitialisation du mot de passe, en français et avec la marche à suivre.
 * Le serveur répond en anglais (« email rate limit exceeded », « Email address not authorized »…).
 */
export function authErrorMessage(error) {
    if (!error) return '';
    const code = error.code || '';
    const message = error.message || '';

    if (error.status === 429 || code.startsWith('over_') || /rate limit|security purposes/i.test(message)) {
        return 'Trop de demandes en peu de temps. Patientez quelques minutes, puis réessayez.';
    }
    // Envoi d'e-mails par défaut de Supabase : seules les adresses des membres de l'équipe du projet sont servies
    if (code === 'email_address_not_authorized' || /address not authorized/i.test(message)) {
        return "L'e-mail n'a pas pu être envoyé à cette adresse : l'envoi d'e-mails n'est pas encore configuré. Prévenez l'administrateur de l'établissement.";
    }
    if (code === 'same_password') return "Choisissez un mot de passe différent de l'ancien.";
    if (code === 'weak_password') {
        return Array.isArray(error.reasons) && error.reasons.includes('pwned')
            ? 'Ce mot de passe figure dans des fuites de données connues. Choisissez-en un autre.'
            : 'Mot de passe trop faible : choisissez-en un plus long, avec des lettres et des chiffres.';
    }
    if (error.name === 'AuthSessionMissingError' || code === 'session_not_found' || code === 'session_expired') {
        return 'Le lien a expiré. Demandez-en un nouveau avec «\u00a0Oublié\u00a0?\u00a0».';
    }
    if (code === 'email_address_invalid' || code === 'validation_failed') return 'Adresse e-mail invalide.';
    if (error.name === 'AuthRetryableFetchError' || /failed to fetch|networkerror|load failed/i.test(message)) {
        return 'Connexion au serveur impossible. Vérifiez votre connexion Internet, puis réessayez.';
    }
    return message || 'Une erreur est survenue. Réessayez.';
}

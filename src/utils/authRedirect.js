/**
 * Retour des liens envoyés par e-mail par Supabase (mot de passe oublié, confirmation d'inscription). Le résultat
 * arrive dans le fragment de l'adresse, après le « # » :
 *   - lien valable : #access_token=…&refresh_token=…&type=recovery (le client d'authentification ouvre la session
 *     puis efface le fragment) ;
 *   - lien refusé  : #error=access_denied&error_code=otp_expired&error_description=… (le fragment reste).
 * Les écrans de l'application ont des adresses `#/écran` : un tel fragment n'est jamais lu ici.
 */
const fragmentParams = (hash) => {
    if (!hash || hash.startsWith('#/')) return null;
    return new URLSearchParams(hash.replace(/^#/, ''));
};

/** Vrai pour l'adresse d'un lien « mot de passe oublié » (avant que le client n'en retire le jeton). */
export function isRecoveryLink(hash) {
    const params = fragmentParams(hash);
    return Boolean(params && params.get('type') === 'recovery' && params.get('access_token'));
}

/** Message à afficher quand un lien reçu par e-mail n'a pas pu servir (expiré, déjà utilisé…), sinon null. */
export function authLinkError(hash) {
    const params = fragmentParams(hash);
    if (!params || !['error', 'error_code', 'error_description'].some((key) => params.has(key))) return null;
    if (params.get('error_code') === 'otp_expired') {
        // Espaces insécables autour de « Oublié ? » : le guillemet ne reste pas seul en fin de ligne sur téléphone
        return 'Ce lien a expiré ou a déjà servi. Pour un mot de passe oublié, demandez-en un nouveau avec «\u00a0Oublié\u00a0?\u00a0».';
    }
    const detail = params.get('error_description');
    return `Le lien reçu par e-mail n'a pas pu être utilisé${detail ? ` (${detail})` : ''}. Demandez-en un nouveau.`;
}

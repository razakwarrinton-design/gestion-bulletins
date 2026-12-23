// Styles des formulaires des écrans de connexion (page de connexion, choix du nouveau mot de passe)
export const authInputStyle = {
    width: '100%', padding: '12px 16px', borderRadius: 14,
    border: '1.5px solid #E2E8F0', background: '#f6fbf8',
    fontSize: 13.5, fontFamily: 'inherit', color: '#0F172A', outline: 'none',
};

export const authLabelStyle = {
    display: 'block', fontSize: 11, fontWeight: 700, color: '#64748B',
    letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 6,
};

// Contour vert du champ en cours de saisie
export const focusHighlight = {
    onFocus: (e) => { e.target.style.borderColor = '#047857'; e.target.style.background = '#fff'; },
    onBlur: (e) => { e.target.style.borderColor = '#E2E8F0'; e.target.style.background = '#f6fbf8'; },
};

export const authErrorBoxStyle = {
    marginBottom: 16, padding: '10px 14px', background: '#FEF2F2',
    border: '1px solid #FECACA', borderRadius: 10, fontSize: 13, color: '#DC2626',
};

export const authSubmitStyle = (loading) => ({
    width: '100%', background: loading ? '#6ee7b7' : '#047857',
    color: '#fff', border: 'none', borderRadius: 999, padding: '14px 0',
    fontSize: 14, fontWeight: 700, fontFamily: 'inherit',
    cursor: loading ? 'not-allowed' : 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginTop: 18, marginBottom: 14, transition: 'background .15s',
});

// Bouton d'aspect « lien » (Oublié ?, Retour à la connexion…)
export const authLinkButtonStyle = {
    background: 'none', border: 'none', padding: 0, fontFamily: 'inherit',
    color: '#047857', fontWeight: 700, cursor: 'pointer',
};

import { useState } from 'react';
import { Eye, EyeOff, Loader } from 'lucide-react';
import AuthShell from './AuthShell';
import {
    authInputStyle as inp, authLabelStyle as lbl, focusHighlight,
    authErrorBoxStyle, authSubmitStyle, authLinkButtonStyle,
} from './authStyles';

const MIN_LENGTH = 6;

/**
 * Écran ouvert par le lien « mot de passe oublié » reçu par e-mail. Le lien a ouvert une session : on demande le
 * nouveau mot de passe avant d'entrer dans l'application (sans cet écran, le lien connectait directement, et le
 * mot de passe restait inconnu).
 */
export default function ResetPasswordPage({ email, onSubmit, onCancel, loading }) {
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [show, setShow] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (password.length < MIN_LENGTH) {
            setError(`Le mot de passe doit contenir au moins ${MIN_LENGTH} caractères.`);
            return;
        }
        if (password !== confirm) {
            setError('Les deux mots de passe ne correspondent pas.');
            return;
        }
        const res = await onSubmit(password);
        if (!res.success) setError(res.error || "Le mot de passe n'a pas pu être enregistré. Réessayez.");
    };

    const handleCancel = async () => {
        setError('');
        const res = await onCancel();
        if (res && !res.success) setError(res.error || 'La déconnexion a échoué. Réessayez.');
    };

    return (
        <AuthShell>
            <div style={{ marginBottom: 22 }}>
                <h3 style={{ fontSize: 24, fontWeight: 800, color: '#0F172A', margin: '0 0 4px' }}>
                    Nouveau mot de passe
                </h3>
                <p style={{ fontSize: 13, color: '#64748B', margin: 0 }}>
                    {email
                        ? <>Choisissez le nouveau mot de passe du compte <strong style={{ color: '#334155' }}>{email}</strong>.</>
                        : 'Choisissez votre nouveau mot de passe.'}
                </p>
            </div>

            {error && <div role="alert" style={authErrorBoxStyle}>{error}</div>}

            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: 14 }}>
                    <label htmlFor="new-password" style={lbl}>Nouveau mot de passe</label>
                    <div style={{ position: 'relative' }}>
                        <input id="new-password" style={{ ...inp, paddingRight: 42 }}
                            type={show ? 'text' : 'password'} required minLength={MIN_LENGTH}
                            autoComplete="new-password" value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder={`Minimum ${MIN_LENGTH} caractères`} disabled={loading}
                            {...focusHighlight}
                        />
                        <button type="button" onClick={() => setShow(s => !s)}
                            aria-label={show ? 'Masquer les mots de passe' : 'Afficher les mots de passe'}
                            style={{
                                position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                                background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: 0,
                            }}>
                            {show ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                </div>

                <div style={{ marginBottom: 4 }}>
                    <label htmlFor="confirm-password" style={lbl}>Confirmer le mot de passe</label>
                    <input id="confirm-password" style={inp}
                        type={show ? 'text' : 'password'} required minLength={MIN_LENGTH}
                        autoComplete="new-password" value={confirm}
                        onChange={e => setConfirm(e.target.value)}
                        placeholder="Retapez le mot de passe" disabled={loading}
                        {...focusHighlight}
                    />
                </div>

                <button type="submit" disabled={loading} style={authSubmitStyle(loading)}>
                    {loading && <Loader size={15} style={{ animation: 'spin 1s linear infinite' }} />}
                    {loading ? 'Enregistrement...' : 'Enregistrer le nouveau mot de passe'}
                </button>
            </form>

            <p style={{ textAlign: 'center', fontSize: 13, margin: '0 0 6px' }}>
                <button type="button" onClick={handleCancel} disabled={loading}
                    style={{ ...authLinkButtonStyle, fontSize: 13, color: '#64748B', fontWeight: 600 }}>
                    Annuler et revenir à la connexion
                </button>
            </p>
        </AuthShell>
    );
}

import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader, MailCheck } from 'lucide-react';
import AuthShell from './AuthShell';
import {
    authInputStyle as inp, authLabelStyle as lbl, focusHighlight,
    authErrorBoxStyle, authSubmitStyle, authLinkButtonStyle,
} from './authStyles';
import { authLinkError } from '../utils/authRedirect';

export default function LoginPage({ isRegister, setIsRegister, onSignIn, onSignUp, onResetPassword, loading }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [showPass, setShowPass] = useState(false);
    // Un lien reçu par e-mail qui n'a pas pu servir (expiré, déjà utilisé) ramène ici avec #error=… dans l'adresse
    const [error, setError] = useState(() => authLinkError(window.location.hash) || '');
    // « Oublié ? » : seule l'adresse e-mail est demandée, Supabase y envoie un lien pour choisir un nouveau mot de passe
    const [forgot, setForgot] = useState(false);
    const [resetSentTo, setResetSentTo] = useState('');

    // Le message est affiché : l'erreur est retirée de l'adresse, sinon elle reviendrait à chaque rechargement
    useEffect(() => {
        if (authLinkError(window.location.hash)) {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
    }, []);

    const resetForm = () => {
        setEmail(''); setPassword('');
        setFirstName(''); setLastName('');
        setError('');
    };

    const switchMode = (register) => {
        setIsRegister(register);
        resetForm();
    };

    // L'adresse déjà saisie est gardée d'un mode à l'autre
    const openForgot = () => { setForgot(true); setPassword(''); setError(''); setResetSentTo(''); };
    const closeForgot = () => { setForgot(false); setError(''); setResetSentTo(''); };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (forgot) {
            const address = email.trim();
            const res = await onResetPassword(address);
            if (res.success) setResetSentTo(address);
            else setError(res.error || "L'e-mail n'a pas pu être envoyé. Réessayez.");
            return;
        }
        if (isRegister) {
            if (password.length < 6) {
                setError('Le mot de passe doit contenir au moins 6 caractères');
                return;
            }
            const res = await onSignUp(email, password, firstName, lastName);
            if (!res.success) setError(res.error || 'Erreur lors de la création du compte');
        } else {
            const res = await onSignIn(email, password);
            if (!res.success) setError(res.error || 'Email ou mot de passe incorrect');
        }
    };

    const title = forgot ? 'Mot de passe oublié 🔑' : (isRegister ? 'Créer un compte 📝' : 'Bon retour 👋');
    const subtitle = forgot
        ? "Saisissez l'adresse e-mail de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe."
        : (isRegister ? 'Rejoignez EduPulse et gérez votre établissement' : 'Connectez-vous à votre espace EduPulse');

    let submitLabel;
    if (forgot) submitLabel = loading ? 'Envoi en cours...' : (resetSentTo ? 'Renvoyer le lien' : 'Envoyer le lien');
    else if (loading) submitLabel = isRegister ? 'Création en cours...' : 'Connexion...';
    else submitLabel = isRegister ? 'Créer mon compte' : 'Se connecter →';

    return (
        <AuthShell>
                    {/* Tabs */}
                    {!forgot && (
                    <div style={{
                        display: 'flex', gap: 4, background: '#F1F5F9',
                        padding: 4, borderRadius: 999, marginBottom: 24,
                    }}>
                        {[
                            { label: 'Connexion', reg: false },
                            { label: 'Créer un compte', reg: true },
                        ].map(t => (
                            <button key={t.label} onClick={() => switchMode(t.reg)} style={{
                                flex: 1, padding: '9px 0', borderRadius: 999, border: 'none',
                                fontSize: 13, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer',
                                transition: 'all .15s',
                                background: isRegister === t.reg ? '#047857' : 'transparent',
                                color: isRegister === t.reg ? '#fff' : '#475569',
                            }}>
                                {t.label}
                            </button>
                        ))}
                    </div>
                    )}

                    {/* Heading */}
                    <div style={{ marginBottom: 22 }}>
                        <h3 style={{ fontSize: 24, fontWeight: 800, color: '#0F172A', margin: '0 0 4px' }}>
                            {title}
                        </h3>
                        <p style={{ fontSize: 13, color: '#64748B', margin: 0 }}>
                            {subtitle}
                        </p>
                    </div>

                    {/* Error */}
                    {error && (
                        <div role="alert" style={authErrorBoxStyle}>
                            {error}
                        </div>
                    )}

                    {/* Lien de réinitialisation envoyé. Supabase répond de même quand l'adresse n'a pas de compte. */}
                    {forgot && resetSentTo && (
                        <div role="status" style={{
                            marginBottom: 16, padding: '12px 14px', background: '#ECFDF5',
                            border: '1px solid #A7F3D0', borderRadius: 10, fontSize: 13, color: '#065F46',
                            display: 'flex', gap: 10, alignItems: 'flex-start',
                        }}>
                            <MailCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                            <span>
                                Si un compte existe pour <strong>{resetSentTo}</strong>, un e-mail vient de lui être envoyé.
                                Ouvrez le lien qu'il contient pour choisir un nouveau mot de passe. Pensez à regarder dans
                                les courriers indésirables.
                            </span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>

                        {/* Register fields */}
                        {isRegister && !forgot && (
                            <>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                                    <div>
                                        <label style={lbl}>Prénom</label>
                                        <input style={inp} required value={firstName}
                                            onChange={e => setFirstName(e.target.value)}
                                            placeholder="Jean" disabled={loading}
                                            {...focusHighlight}
                                        />
                                    </div>
                                    <div>
                                        <label style={lbl}>Nom</label>
                                        <input style={inp} required value={lastName}
                                            onChange={e => setLastName(e.target.value)}
                                            placeholder="Dupont" disabled={loading}
                                            {...focusHighlight}
                                        />
                                    </div>
                                </div>
                                <p style={{ fontSize: 12, color: '#64748B', background: '#F1F5F9', borderRadius: 8, padding: '8px 10px', marginBottom: 14 }}>
                                    Après l'inscription, votre compte devra être validé par l'administrateur de l'établissement
                                    avant de pouvoir accéder à l'application.
                                </p>
                            </>
                        )}

                        {/* Email */}
                        <div style={{ marginBottom: 14 }}>
                            <label style={lbl}>Email</label>
                            <input style={inp} type="email" required value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="votre@email.com" disabled={loading}
                                {...focusHighlight}
                            />
                        </div>

                        {/* Password */}
                        {!forgot && (
                        <div style={{ marginBottom: 4 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                                <label style={{ ...lbl, margin: 0 }}>Mot de passe</label>
                                {!isRegister && (
                                    <button type="button" onClick={openForgot} disabled={loading}
                                        style={{ ...authLinkButtonStyle, fontSize: 12, fontWeight: 600 }}>
                                        Oublié ?
                                    </button>
                                )}
                            </div>
                            <div style={{ position: 'relative' }}>
                                <input style={{ ...inp, paddingRight: 42 }}
                                    type={showPass ? 'text' : 'password'} required value={password}
                                    onChange={e => setPassword(e.target.value)} minLength={6}
                                    placeholder={isRegister ? 'Minimum 6 caractères' : '••••••••'} disabled={loading}
                                    {...focusHighlight}
                                />
                                <button type="button" onClick={() => setShowPass(!showPass)} style={{
                                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                                    background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: 0,
                                }}>
                                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>
                        )}

                        {/* Submit */}
                        <button type="submit" disabled={loading} style={authSubmitStyle(loading)}>
                            {loading && <Loader size={15} style={{ animation: 'spin 1s linear infinite' }} />}
                            {submitLabel}
                        </button>
                    </form>

                    {/* Toggle */}
                    {forgot ? (
                        <p style={{ textAlign: 'center', fontSize: 13, margin: '0 0 18px' }}>
                            <button type="button" onClick={closeForgot} disabled={loading} style={{
                                ...authLinkButtonStyle, fontSize: 13,
                                display: 'inline-flex', alignItems: 'center', gap: 6,
                            }}>
                                <ArrowLeft size={14} /> Retour à la connexion
                            </button>
                        </p>
                    ) : (
                    <p style={{ textAlign: 'center', fontSize: 13, color: '#94A3B8', margin: '0 0 18px' }}>
                        {isRegister ? 'Déjà un compte ?' : 'Pas encore de compte ?'}{' '}
                        <span onClick={() => switchMode(!isRegister)} style={{
                            color: '#047857', fontWeight: 700, cursor: 'pointer',
                        }}>
                            {isRegister ? 'Se connecter' : 'Créer un compte'}
                        </span>
                    </p>
                    )}
                    <p style={{ textAlign: 'center', fontSize: 12, color: '#94A3B8', margin: '0 0 6px' }}>
                        <a href="#/confidentialite" style={{ color: '#64748B' }}>Confidentialité</a>
                        {' · '}
                        <a href="#/conditions" style={{ color: '#64748B' }}>Conditions d'utilisation</a>
                    </p>
        </AuthShell>
    );
}

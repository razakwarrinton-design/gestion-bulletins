import React, { useState } from 'react';
import { Eye, EyeOff, Loader, BarChart3, FileText, Users, Shield, ChartBar } from 'lucide-react';
import BrandMark from './BrandMark';

const FEATURES = [
    { icon: FileText, label: 'Gestion des bulletins PDF' },
    { icon: Users, label: 'Suivi des élèves et parents' },
    { icon: BarChart3, label: 'Dashboard KPIs en temps réel' },
    { icon: Shield, label: 'Sécurisé avec 2FA' },
];

export default function LoginPage({ isRegister, setIsRegister, onSignIn, onSignUp, loading }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [error, setError] = useState('');

    const resetForm = () => {
        setEmail(''); setPassword('');
        setFirstName(''); setLastName('');
        setError('');
    };

    const switchMode = (register) => {
        setIsRegister(register);
        resetForm();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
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

    /* ── shared input style ── */
    const inp = {
        width: '100%', padding: '12px 16px', borderRadius: 14,
        border: '1.5px solid #E2E8F0', background: '#f6fbf8',
        fontSize: 13.5, fontFamily: 'inherit', color: '#0F172A', outline: 'none',
    };
    const lbl = {
        display: 'block', fontSize: 11, fontWeight: 700, color: '#64748B',
        letterSpacing: '.07em', textTransform: 'uppercase', marginBottom: 6,
    };

    return (
        <div className="login-shell" style={{
            minHeight: '100vh', display: 'flex', background: '#fff',
            fontFamily: "'Outfit', 'Inter', sans-serif",
        }}>
            <div className="login-card" style={{ width: '100%', display: 'flex' }}>

                {/* ── Panneau de la marque ── */}
                <div className="login-brand" style={{
                    width: '44%', maxWidth: 580, flexShrink: 0, padding: '48px 48px 32px', position: 'relative', overflow: 'hidden',
                    background: 'linear-gradient(160deg, #022c22 0%, #064e3b 45%, #047857 100%)',
                    display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                }}>
                    {[
                        { w: 340, h: 340, top: -110, right: -90, color: 'rgba(167,243,208,0.12)' },
                        { w: 260, h: 260, bottom: -90, left: -70, color: 'rgba(167,243,208,0.10)' },
                        { w: 90, h: 90, bottom: '22%', right: 40, color: 'rgba(167,243,208,0.08)' },
                    ].map((c, i) => (
                        <div key={i} aria-hidden="true" style={{
                            position: 'absolute', borderRadius: '50%', width: c.w, height: c.h,
                            top: c.top, left: c.left, bottom: c.bottom, right: c.right,
                            background: c.color, pointerEvents: 'none',
                        }} />
                    ))}
                    <div style={{ position: 'relative' }}>
                        {/* Logo */}
                        <div className="login-logo" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 48 }}>
                            <div style={{
                                width: 48, height: 48, borderRadius: 16,
                                background: '#a7f3d0',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                                <BrandMark size={30} left="#064e3b" right="#047857" check="#a7f3d0" />
                            </div>
                            <div>
                                <div style={{ color: '#fff', fontSize: 20, fontWeight: 800, lineHeight: 1.1 }}>EduPulse</div>
                                <div style={{ color: '#a7f3d0', fontSize: 12 }}>Gestion scolaire</div>
                            </div>
                        </div>

                        {/* Headline */}
                        <h2 className="brand-extra" style={{ color: '#fff', fontSize: 34, fontWeight: 800, lineHeight: 1.15, marginBottom: 14 }}>
                            Gérez votre école{' '}
                            <span style={{ color: '#6ee7b7' }}>avec intelligence.</span>
                        </h2>
                        <p className="brand-extra" style={{ color: 'rgba(255,255,255,0.78)', fontSize: 14, lineHeight: 1.65, marginBottom: 24 }}>
                            EduPulse centralise la gestion des notes, bulletins, paiements et communication parents en une seule plateforme.
                        </p>

                        {/* Feature pills */}
                        <div className="brand-extra" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {FEATURES.map(({ icon: Icon, label }) => (
                                <div key={label} style={{
                                    display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
                                    borderRadius: 999, background: 'rgba(255,255,255,0.08)',
                                }}>
                                    <div style={{
                                        width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                                        background: 'rgba(255,255,255,0.12)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        <Icon size={13} color="#6ee7b7" />
                                    </div>
                                    <span style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12.5, fontWeight: 500 }}>
                                        {label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <p className="brand-extra" style={{ color: 'rgba(255,255,255,0.45)', fontSize: 11, marginTop: 24, position: 'relative' }}>
                        EduPulse © 2026 — Tous droits réservés
                    </p>
                </div>

                {/* ── Right form panel ── */}
                <div className="login-form" style={{ flex: 1, minWidth: 0, padding: '40px 32px', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: '#fff' }}>
                  <div style={{ width: '100%', maxWidth: 400, margin: '0 auto' }}>

                    {/* Tabs */}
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

                    {/* Heading */}
                    <div style={{ marginBottom: 22 }}>
                        <h3 style={{ fontSize: 24, fontWeight: 800, color: '#0F172A', margin: '0 0 4px' }}>
                            {isRegister ? 'Créer un compte 📝' : 'Bon retour 👋'}
                        </h3>
                        <p style={{ fontSize: 13, color: '#64748B', margin: 0 }}>
                            {isRegister
                                ? 'Rejoignez EduPulse et gérez votre établissement'
                                : 'Connectez-vous à votre espace EduPulse'}
                        </p>
                    </div>

                    {/* Error */}
                    {error && (
                        <div style={{
                            marginBottom: 16, padding: '10px 14px', background: '#FEF2F2',
                            border: '1px solid #FECACA', borderRadius: 10, fontSize: 13, color: '#DC2626',
                        }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>

                        {/* Register fields */}
                        {isRegister && (
                            <>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                                    <div>
                                        <label style={lbl}>Prénom</label>
                                        <input style={inp} required value={firstName}
                                            onChange={e => setFirstName(e.target.value)}
                                            placeholder="Jean" disabled={loading}
                                            onFocus={e => { e.target.style.borderColor = '#047857'; e.target.style.background = '#fff'; }}
                                            onBlur={e => { e.target.style.borderColor = '#E2E8F0'; e.target.style.background = '#f6fbf8'; }}
                                        />
                                    </div>
                                    <div>
                                        <label style={lbl}>Nom</label>
                                        <input style={inp} required value={lastName}
                                            onChange={e => setLastName(e.target.value)}
                                            placeholder="Dupont" disabled={loading}
                                            onFocus={e => { e.target.style.borderColor = '#047857'; e.target.style.background = '#fff'; }}
                                            onBlur={e => { e.target.style.borderColor = '#E2E8F0'; e.target.style.background = '#f6fbf8'; }}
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
                                onFocus={e => { e.target.style.borderColor = '#047857'; e.target.style.background = '#fff'; }}
                                onBlur={e => { e.target.style.borderColor = '#E2E8F0'; e.target.style.background = '#f6fbf8'; }}
                            />
                        </div>

                        {/* Password */}
                        <div style={{ marginBottom: 4 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                                <label style={{ ...lbl, margin: 0 }}>Mot de passe</label>
                                {!isRegister && (
                                    <span style={{ fontSize: 12, color: '#047857', fontWeight: 600, cursor: 'pointer' }}>
                                        Oublié ?
                                    </span>
                                )}
                            </div>
                            <div style={{ position: 'relative' }}>
                                <input style={{ ...inp, paddingRight: 42 }}
                                    type={showPass ? 'text' : 'password'} required value={password}
                                    onChange={e => setPassword(e.target.value)} minLength={6}
                                    placeholder={isRegister ? 'Minimum 6 caractères' : '••••••••'} disabled={loading}
                                    onFocus={e => { e.target.style.borderColor = '#047857'; e.target.style.background = '#fff'; }}
                                    onBlur={e => { e.target.style.borderColor = '#E2E8F0'; e.target.style.background = '#f6fbf8'; }}
                                />
                                <button type="button" onClick={() => setShowPass(!showPass)} style={{
                                    position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                                    background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: 0,
                                }}>
                                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        {/* Submit */}
                        <button type="submit" disabled={loading} style={{
                            width: '100%', background: loading ? '#6ee7b7' : '#047857',
                            color: '#fff', border: 'none', borderRadius: 999, padding: '14px 0',
                            fontSize: 14, fontWeight: 700, fontFamily: 'inherit',
                            cursor: loading ? 'not-allowed' : 'pointer',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                            marginTop: 18, marginBottom: 14, transition: 'background .15s',
                        }}>
                            {loading && <Loader size={15} style={{ animation: 'spin 1s linear infinite' }} />}
                            {loading
                                ? (isRegister ? 'Création en cours...' : 'Connexion...')
                                : (isRegister ? 'Créer mon compte' : 'Se connecter →')}
                        </button>
                    </form>

                    {/* Toggle */}
                    <p style={{ textAlign: 'center', fontSize: 13, color: '#94A3B8', margin: '0 0 18px' }}>
                        {isRegister ? 'Déjà un compte ?' : 'Pas encore de compte ?'}{' '}
                        <span onClick={() => switchMode(!isRegister)} style={{
                            color: '#047857', fontWeight: 700, cursor: 'pointer',
                        }}>
                            {isRegister ? 'Se connecter' : 'Créer un compte'}
                        </span>
                    </p>
                    <p style={{ textAlign: 'center', fontSize: 12, color: '#94A3B8', margin: '0 0 6px' }}>
                        <a href="#/confidentialite" style={{ color: '#64748B' }}>Confidentialité</a>
                        {' · '}
                        <a href="#/conditions" style={{ color: '#64748B' }}>Conditions d'utilisation</a>
                    </p>
                  </div>
                </div>
            </div>

            <style>{`
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                /* Téléphone : en-tête vert arrondi réduit au logo, formulaire posé par-dessus */
                @media (max-width: 720px) {
                    .login-shell { background: #f3f9f6 !important; }
                    .login-card { flex-direction: column; }
                    .login-brand { width: auto !important; max-width: none !important; padding: 32px 20px 64px !important; border-radius: 0 0 32px 32px; }
                    .login-brand .brand-extra { display: none !important; }
                    .login-logo { flex-direction: column; text-align: center; margin-bottom: 0 !important; gap: 8px !important; }
                    .login-form { flex: none !important; position: relative; z-index: 1; margin: -36px 14px 20px; border-radius: 24px; padding: 20px 18px !important; box-shadow: 0 12px 40px rgba(2,44,34,0.12); }
                }
            `}</style>
        </div>
    );
}
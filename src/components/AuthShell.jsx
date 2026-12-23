import { BarChart3, FileText, Users, Shield } from 'lucide-react';
import BrandMark from './BrandMark';

const FEATURES = [
    { icon: FileText, label: 'Gestion des bulletins PDF' },
    { icon: Users, label: 'Suivi des élèves et parents' },
    { icon: BarChart3, label: 'Dashboard KPIs en temps réel' },
    { icon: Shield, label: 'Sécurisé avec 2FA' },
];

/**
 * Cadre des écrans de connexion : panneau vert de la marque à gauche (réduit au logo sur téléphone) et formulaire à
 * droite. Le formulaire est passé en enfant.
 */
export default function AuthShell({ children }) {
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
                    {children}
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

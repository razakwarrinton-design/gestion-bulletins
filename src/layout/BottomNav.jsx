import { Menu } from 'lucide-react';

// Téléphone : les écrans les plus utilisés à portée de pouce. Les quatre premiers autorisés pour le rôle, dans cet
// ordre ; tout le reste reste accessible par « Menu ».
const PRIORITY = ['dashboard', 'parents', 'students', 'grades', 'bulletins', 'absences', 'annonces', 'chat'];
const SHORT_LABELS = {
    dashboard: 'Accueil', parents: 'Mon espace', students: 'Élèves', grades: 'Notes',
    bulletins: 'Bulletins', absences: 'Absences', annonces: 'Infos', chat: 'Chat',
};

const itemClass = 'flex-1 min-w-0 flex flex-col items-center gap-0.5 py-1.5 text-[10.5px] font-semibold';

const BottomNav = ({ visibleNavItems, currentView, onNavigate, onOpenMenu }) => {
    const items = PRIORITY
        .map(view => visibleNavItems.find(i => i.view === view))
        .filter(Boolean)
        .slice(0, 4);

    return (
        <nav
            aria-label="Navigation rapide"
            className="md:hidden print:hidden flex-shrink-0 flex items-stretch px-1"
            style={{
                background: 'var(--nav-bg)', borderTop: '1px solid var(--border-color)',
                paddingBottom: 'env(safe-area-inset-bottom)',
            }}
        >
            {items.map(({ view, Icon }) => {
                const active = currentView === view;
                return (
                    <button
                        key={view}
                        type="button"
                        onClick={() => onNavigate(view)}
                        aria-current={active ? 'page' : undefined}
                        className={`${itemClass} ${active ? 'text-brand-600' : 'text-gray-500'}`}
                    >
                        <span className={`px-4 py-1 rounded-full ${active ? 'bg-brand-100' : ''}`}>
                            <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <span className="truncate max-w-full">{SHORT_LABELS[view]}</span>
                    </button>
                );
            })}
            <button type="button" onClick={onOpenMenu} aria-label="Ouvrir le menu" className={`${itemClass} text-gray-500`}>
                <span className="px-4 py-1"><Menu className="w-5 h-5" aria-hidden="true" /></span>
                <span>Menu</span>
            </button>
        </nav>
    );
};

export default BottomNav;

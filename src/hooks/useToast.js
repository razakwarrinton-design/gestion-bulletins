import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Message temporaire (toast). Un nouveau message remplace le précédent ET relance le compte à
 * rebours : avant, le minuteur du premier message masquait le second trop tôt.
 */
export function useToast({ initialMessage = '', initialDuration = 6000 } = {}) {
    const [toast, setToast] = useState({ show: Boolean(initialMessage), message: initialMessage, type: 'success' });
    const timer = useRef(null);

    const hideAfter = useCallback((duration) => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setToast(t => ({ ...t, show: false })), duration);
    }, []);

    // type : 'success' (défaut, vert), 'warning' (orange : saisie à corriger) ou 'error' (rouge : échec).
    // Les messages d'échec restent un peu plus longtemps à l'écran pour avoir le temps d'être lus.
    const notify = useCallback((message, duration, type = 'success') => {
        setToast({ show: true, message, type });
        hideAfter(duration ?? (type === 'success' ? 3000 : 6000));
    }, [hideAfter]);

    useEffect(() => {
        if (initialMessage) hideAfter(initialDuration);
        return () => clearTimeout(timer.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return { showAlert: toast.show, alertMessage: toast.message, alertType: toast.type, notify };
}

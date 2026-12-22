import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

// Un échec ne doit jamais ressembler à un succès : vert = fait, orange = à corriger, rouge = échec.
const STYLES = {
    success: { Icon: CheckCircle, border: 'border-green-200', box: 'bg-green-100', icon: 'text-green-600' },
    warning: { Icon: AlertTriangle, border: 'border-amber-300', box: 'bg-amber-100', icon: 'text-amber-600' },
    error: { Icon: XCircle, border: 'border-red-300', box: 'bg-red-100', icon: 'text-red-600' },
};

const Toast = ({ show, message, type = 'success' }) => {
    if (!show) return null;
    const { Icon, border, box, icon } = STYLES[type] || STYLES.success;
    return (
                <div className="fixed top-4 right-4 z-[100]" role={type === 'success' ? 'status' : 'alert'}>
                    <div className={`bg-white border ${border} rounded-xl px-4 py-3 shadow-lg flex items-center gap-3`}>
                        <div className={`w-7 h-7 ${box} rounded-lg flex items-center justify-center flex-shrink-0`}>
                            <Icon className={`w-4 h-4 ${icon}`} />
                        </div>
                        <p className="text-sm font-medium text-gray-800">{message}</p>
                    </div>
                </div>
    );
};

export default Toast;

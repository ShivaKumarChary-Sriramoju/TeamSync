import { useToastStore } from '../store/toastStore';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';

export default function Toast() {
  const { toasts, removeToast } = useToastStore();
  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto p-3 bg-white border border-border rounded-card shadow-sm flex items-center justify-between gap-3 text-sm transition-all duration-150 ${
            t.type === 'error' ? 'border-danger/40 text-danger' : t.type === 'success' ? 'border-success/40 text-text-main' : 'text-text-main'
          }`}
        >
          <div className="flex items-center gap-2">
            {t.type === 'success' && <CheckCircle2 size={16} className="text-success shrink-0" />}
            {t.type === 'error' && <AlertCircle size={16} className="text-danger shrink-0" />}
            {t.type !== 'success' && t.type !== 'error' && <Info size={16} className="text-text-muted shrink-0" />}
            <span>{t.message}</span>
          </div>
          <button onClick={() => removeToast(t.id)} className="text-text-muted hover:text-text-main shrink-0 p-0.5">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

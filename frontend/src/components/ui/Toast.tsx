import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { EASE_OUT_EXPO } from '../../lib/motion';
import { cn } from '../../lib/cn';

export type ToastTone = 'neutral' | 'lime' | 'purple' | 'red';

export interface ToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastItem extends Required<Pick<ToastInput, 'title' | 'tone' | 'durationMs'>> {
  id: string;
  description?: string;
}

interface ToastContextValue {
  pushToast: (input: ToastInput) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const toneClasses: Record<ToastTone, string> = {
  neutral: 'border-white/16 border-l-white/45 bg-surface-elevated text-ink',
  lime: 'border-white/14 border-l-lime-neon bg-surface-elevated text-ink',
  purple: 'border-white/14 border-l-purple-electric bg-surface-elevated text-ink',
  red: 'border-red-alert/35 border-l-red-alert bg-surface-elevated text-ink',
};

const toneIcon: Record<ToastTone, React.ReactNode> = {
  neutral: <Info className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />,
  lime: <CheckCircle2 className="h-4 w-4 shrink-0 text-lime-neon" aria-hidden="true" />,
  purple: <Info className="h-4 w-4 shrink-0 text-purple-soft" aria-hidden="true" />,
  red: <AlertCircle className="h-4 w-4 shrink-0 text-red-soft" aria-hidden="true" />,
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());
  const counterRef = useRef(0);

  const dismissToast = useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ title, description, tone = 'neutral', durationMs = 3200 }: ToastInput) => {
      counterRef.current += 1;
      const id = `toast-${counterRef.current}`;

      setToasts((prev) => [...prev.slice(-3), { id, title, description, tone, durationMs }]);

      if (durationMs > 0) {
        const timeoutId = window.setTimeout(() => dismissToast(id), durationMs);
        timersRef.current.set(id, timeoutId);
      }
    },
    [dismissToast],
  );

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      activeTimers.forEach((timerId) => window.clearTimeout(timerId));
      activeTimers.clear();
    };
  }, []);

  const contextValue = useMemo(
    () => ({ pushToast, dismissToast }),
    [pushToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:items-end"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => (
            <motion.div
              key={item.id}
              role="status"
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
              className={cn(
                'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[4px] border border-l-2 px-4 py-3 shadow-2xl',
                toneClasses[item.tone],
              )}
            >
              <span className="mt-0.5">{toneIcon[item.tone]}</span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-semibold leading-snug text-ink">
                  {item.title}
                </p>
                {item.description && (
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Dismiss notification"
                className="pressable inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] text-ink-muted hover:bg-white/8 hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider.');
  }
  return ctx;
}

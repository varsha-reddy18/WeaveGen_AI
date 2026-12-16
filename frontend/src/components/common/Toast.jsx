import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)
const STYLES = {
  success: ['border-green-700 text-green-900', CheckCircle2],
  error: ['border-red-700 text-red-900', AlertCircle],
  info: ['border-gold text-burgundy-dark', Info],
}

/** Wrap the app once; call `useToast()` anywhere to show a success / error / info message. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const dismiss = useCallback(id => setToasts(t => t.filter(x => x.id !== id)), [])
  const push = useCallback((type, message, ms = 4000) => {
    const id = Math.random().toString(36).slice(2)
    setToasts(t => [...t, { id, type, message }])
    if (ms) setTimeout(() => dismiss(id), ms)
  }, [dismiss])
  const api = useMemo(() => ({
    success: m => push('success', m), error: m => push('error', m, 6000), info: m => push('info', m),
  }), [push])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
        {toasts.map(t => {
          const [cls, Icon] = STYLES[t.type]
          return (
            <div key={t.id} role={t.type === 'error' ? 'alert' : 'status'}
              className={`flex items-start gap-2 rounded-xl border-l-4 bg-white p-3 text-sm shadow-soft ${cls}`}>
              <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{t.message}</span>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss"><X className="h-4 w-4" /></button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}

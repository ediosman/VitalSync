import { useState, useCallback } from 'react';
export type ToastType = 'success' | 'error' | 'info' | 'whatsapp';
export interface Toast { id: number; message: string; type: ToastType; }
export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Date.now();
    setToasts(p => [...p, { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4500);
  }, []);
  const dismiss = useCallback((id: number) => setToasts(p => p.filter(t => t.id !== id)), []);
  return { toasts, showToast, dismiss };
}

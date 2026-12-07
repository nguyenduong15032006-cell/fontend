'use client';

import React, { createContext, useContext, useState, useRef, useCallback, ReactNode } from 'react';
import { CheckCircleIcon, InformationCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/solid';

type ToastType = 'success' | 'info' | 'error';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, durationMs?: number) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idCounterRef = useRef(0);

  const showToast = useCallback((message: string, type: ToastType = 'success', durationMs = 2800) => {
    const id = ++idCounterRef.current;
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);

    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, durationMs);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* Global Toast Container */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-24 left-1/2 z-[120] flex -translate-x-1/2 flex-col items-center gap-2 px-4"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-xs font-bold shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-3 duration-200 ${
                toast.type === 'success'
                  ? 'border-[#0df580]/50 bg-[#0b1913]/95 text-[#0df580] shadow-[0_8px_30px_rgba(13,245,128,0.28)]'
                  : toast.type === 'error'
                  ? 'border-rose-500/50 bg-[#1a0d12]/95 text-rose-300 shadow-[0_8px_30px_rgba(244,63,94,0.25)]'
                  : 'border-cyan-400/40 bg-[#0d1622]/95 text-cyan-200 shadow-[0_8px_30px_rgba(34,211,238,0.2)]'
              }`}
            >
              {toast.type === 'success' && <CheckCircleIcon className="h-4 w-4 shrink-0 text-[#0df580]" />}
              {toast.type === 'info' && <InformationCircleIcon className="h-4 w-4 shrink-0 text-cyan-400" />}
              {toast.type === 'error' && <ExclamationTriangleIcon className="h-4 w-4 shrink-0 text-rose-400" />}
              <span className="whitespace-nowrap">{toast.message}</span>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

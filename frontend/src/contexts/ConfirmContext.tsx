import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

/**
 * In-page replacement for window.confirm(), which shows the browser's native popup
 * (and looks especially out of place on phones).
 *
 *   const confirm = useConfirm();
 *   if (!(await confirm({ title: 'Delete this address?', confirmText: 'Delete', danger: true }))) return;
 */
export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  /** Style the confirm button as a destructive action. */
  danger?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn>(async () => false);

export const useConfirm = () => useContext(ConfirmContext);

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);

  const confirm = useCallback<ConfirmFn>((opts) => {
    resolver.current?.(false); // a newer dialog replaces any open one
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  }, []);

  useEffect(() => {
    if (!options) return;
    confirmButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [options, close]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-text/40 p-4"
          onClick={() => close(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="card w-full max-w-sm p-6 shadow-soft"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="confirm-title" className="h3 text-lg">{options.title}</h2>
            {options.message && <p className="mt-2 text-sm text-muted">{options.message}</p>}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn btn-secondary" onClick={() => close(false)}>
                {options.cancelText ?? 'Cancel'}
              </button>
              <button
                type="button"
                ref={confirmButton}
                className={`btn ${options.danger ? 'bg-red-600 text-white hover:bg-red-700' : 'btn-primary'}`}
                onClick={() => close(true)}
              >
                {options.confirmText ?? 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
};

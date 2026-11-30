/** Minimal stand-in for the web's `sonner` toasts (rendered by <Toaster /> in the root layout). */
export type Toast = { id: number; kind: "success" | "error" | "message"; title: string; description?: string };
type Listener = (toasts: Toast[]) => void;

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<Listener>();

function emit() { for (const l of listeners) l(toasts); }

function push(kind: Toast["kind"], title: string, description?: string) {
  const toast: Toast = { id: nextId++, kind, title, ...(description ? { description } : {}) };
  toasts = [...toasts, toast].slice(-3);
  emit();
  setTimeout(() => { toasts = toasts.filter((t) => t.id !== toast.id); emit(); }, 4000);
}

export const notify = {
  success: (title: string) => push("success", title),
  error: (title: string) => push("error", title),
  message: (title: string, options?: { description?: string }) => push("message", title, options?.description),
  subscribe(listener: Listener) { listeners.add(listener); listener(toasts); return () => { listeners.delete(listener); }; },
};

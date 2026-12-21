"use client";

import { Check, AlertCircle, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

export function Toast() {
  const { toast, dismissToast, cartOpen } = useStore();
  if (!toast) return null;

  const isError = toast.tone === "error";
  const isSage = toast.tone === "sage";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 z-50 animate-toast-up ${
        cartOpen ? "left-5" : "right-5"
      }`}
    >
      <div className="flex items-center gap-3 rounded-full border border-border bg-white px-4 py-2.5 shadow-[0_8px_28px_rgba(20,20,19,0.12)]">
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0 text-danger" strokeWidth={1.75} />
        ) : isSage ? (
          <Check className="h-4 w-4 shrink-0 text-sage" strokeWidth={2} />
        ) : null}
        <span className="text-sm font-medium text-ink">{toast.message}</span>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="ml-1 rounded-full p-0.5 text-ink-subtle transition-colors hover:text-ink"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

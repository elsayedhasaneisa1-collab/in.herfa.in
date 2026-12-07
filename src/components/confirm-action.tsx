"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons";

export type ConfirmField = { name: string; value: string | number };

/**
 * One professional confirmation pattern for every consequential operation
 * (logout, delete, withdraw, suspend…). Replaces the browser's `confirm()`:
 *  - trigger button → modal with a plain-Arabic title, what will happen, and two clear choices
 *  - Esc / backdrop / cancel close it; the destructive choice is never the focused one
 *  - submits the real server action (progressive enhancement keeps working without JS)
 *  - shows a busy state so nobody double-fires a delete
 *  - focus trap + `aria-modal`, body scroll lock, respects prefers-reduced-motion
 */
export function ConfirmAction({
  action,
  fields = [],
  title,
  description,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  label,
  icon = "close",
  tone = "danger",
  triggerClassName,
  busyLabel = "جاري التنفيذ…",
  children,
}: {
  action: (formData: FormData) => unknown;
  fields?: ConfirmField[];
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  label: string;
  icon?: string;
  tone?: "danger" | "neutral";
  triggerClassName?: string;
  busyLabel?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mounted, setMounted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) setOpen(false);
      if (event.key === "Tab") {
        const nodes = document.querySelectorAll<HTMLElement>('[data-confirm-scope] button:not([disabled])');
        if (nodes.length < 2) return;
        const list = Array.from(nodes);
        const first = list[0];
        const last = list[list.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const focusTimer = window.setTimeout(() => cancelRef.current?.focus({ preventScroll: true }), 40);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
      document.body.style.overflow = overflow;
    };
  }, [open, busy]);

  const close = useCallback(() => {
    if (busy) return;
    setOpen(false);
  }, [busy]);

  const dialog =
    open && mounted ? (
      <div className="fixed inset-0 z-[130] grid place-items-center p-4" data-confirm-scope>
        <button
          type="button"
          aria-label="إغلاق"
          tabIndex={-1}
          onClick={close}
          className="absolute inset-0 cursor-default bg-ink/55 backdrop-blur-[2px]"
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
          className="relative w-full max-w-md overflow-hidden rounded-2xl border border-ink/10 bg-sand shadow-pop"
        >
          <div className="flex items-start gap-3 p-5">
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-xl ${
                tone === "danger" ? "bg-clay/12 text-clay" : "bg-ink/8 text-ink-2"
              }`}
            >
              <Icon name={tone === "danger" ? "alert" : icon} className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 id="confirm-title" className="text-lg font-bold leading-snug">
                {title}
              </h2>
              {description ? (
                <div className="mt-1.5 text-sm leading-7 text-ink-2">{description}</div>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-ink/10 bg-sand-2 px-5 py-3.5">
            <button
              ref={cancelRef}
              type="button"
              onClick={close}
              disabled={busy}
              className="btn btn-ghost px-4 py-2 text-sm"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                formRef.current?.requestSubmit();
              }}
              className={`btn px-4 py-2 text-sm ${
                tone === "danger"
                  ? "bg-clay text-white hover:bg-clay-2"
                  : "btn-primary"
              }`}
            >
              {busy ? (
                <>
                  <Icon name="clock" className="size-4 animate-pulse" />
                  {busyLabel}
                </>
              ) : (
                <>
                  <Icon name={icon} className="size-4" />
                  {confirmLabel}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    ) : null;

  return (
    <>
      {/* the real form: works with JS off, and is what the dialog submits */}
      <form
        ref={formRef}
        action={action as unknown as (formData: FormData) => void | Promise<void>}
        className="contents"
      >
        {fields.map((field) => (
          <input key={field.name} type="hidden" name={field.name} value={field.value} />
        ))}
        <noscript>
          <button type="submit" className={triggerClassName ?? "btn btn-ghost px-3 py-2 text-xs"}>
            {label}
          </button>
        </noscript>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={triggerClassName ?? "btn btn-ghost px-3 py-2 text-xs"}
        >
          <Icon name={icon} className="size-4" />
          {label}
          {children}
        </button>
      </form>
      {dialog && mounted ? createPortal(dialog, document.body) : null}
    </>
  );
}

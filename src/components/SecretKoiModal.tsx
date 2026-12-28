"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

// SHA-256 digest of the private phrase (stored hashed so plaintext never appears in public repo)
const TARGET_HASH =
  "309d7906e7138ddf6c3c45ce5bda81af6bcca22ece7de58b0ac15f37d871e9a0";

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await window.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

interface SecretKoiModalProps {
  open: boolean;
  unlocked: boolean;
  onClose: () => void;
  onUnlock: () => void;
  onReset: () => void;
}

export function SecretKoiModal({
  open,
  unlocked,
  onClose,
  onUnlock,
  onReset,
}: SecretKoiModalProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setValue("");
    setError(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim();
    if (!cleaned) return;

    try {
      const hash = await sha256Hex(cleaned);
      if (hash === TARGET_HASH) {
        onUnlock();
        onClose();
        return;
      }
    } catch {
      // Fallback if Web Crypto is unavailable in insecure context
    }
    setError(true);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Private prompt"
      data-lenis-prevent
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#060a0e]/65 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="frosted-editorial-panel relative w-full max-w-sm rounded-2xl p-6 text-[var(--ink-primary)]"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 font-mono text-[11px] tracking-wider text-[var(--ink-secondary)] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-emerald)]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#38bdf8]" />
            <span>Private</span>
          </span>

          <button
            type="button"
            aria-label="Close prompt"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hairline-all text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {unlocked ? (
          <div className="mt-5">
            <p className="font-display text-lg font-semibold text-[var(--ink-primary)]">
              Swimming together.
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              The companion koi is already gliding alongside yours.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onReset();
                  onClose();
                }}
                className="rounded-full hairline-all px-4 py-2 font-mono text-[11px] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
              >
                Hide again
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[var(--ink-primary)] px-4 py-2 text-xs font-medium text-[var(--bg-paper)]"
              >
                Keep
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5">
            <p className="font-display text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
              The time you saved me under.
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              If you know, you know.
            </p>

            <input
              ref={inputRef}
              type="password"
              inputMode="text"
              autoComplete="off"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(false);
              }}
              placeholder="••:••"
              className="mt-4 w-full rounded-xl bg-[var(--bg-surface)] px-4 py-2.5 font-mono text-sm tracking-widest text-[var(--ink-primary)] hairline-all focus:border-[#38bdf8] focus:outline-none"
            />

            {error && (
              <p className="mt-2 font-mono text-[11px] text-rose-500">
                Not quite — try again.
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-4 py-2 text-xs text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[var(--ink-primary)] px-5 py-2 text-xs font-medium text-[var(--bg-paper)] transition-colors hover:bg-[#0284c7] hover:text-white"
              >
                Unlock
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}

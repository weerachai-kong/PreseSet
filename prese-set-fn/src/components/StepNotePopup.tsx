"use client";

import { Info } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleContext";

type StepNotePopupProps = {
  open: boolean;
  stepTitle: string;
  note: string;
  onClose: () => void;
};

/** Modal to read a step instruction / note during workout. */
export function StepNotePopup({
  open,
  stepTitle,
  note,
  onClose,
}: StepNotePopupProps) {
  const { t } = useLocale();
  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="step-note-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-foreground/40"
        aria-label={t("close")}
        onClick={onClose}
      />
      <div className="relative w-full max-w-sm rounded-t-3xl bg-surface px-5 pb-6 pt-5 shadow-xl sm:rounded-3xl">
        <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
          {t("instruction")}
        </p>
        <h2
          id="step-note-title"
          className="mt-1 text-lg font-bold tracking-tight text-foreground"
        >
          {stepTitle}
        </h2>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
          {note}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-full bg-lime py-3 text-sm font-semibold text-white shadow-sm"
        >
          {t("close")}
        </button>
      </div>
    </div>
  );
}

type StepNoteInfoButtonProps = {
  label: string;
  onClick: () => void;
  active?: boolean;
};

export function StepNoteInfoButton({
  label,
  onClick,
  active = false,
}: StepNoteInfoButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
        active
          ? "bg-lime/20 text-lime"
          : "bg-surface-muted text-muted hover:text-foreground"
      }`}
    >
      <Info className="h-4 w-4" strokeWidth={2.25} />
    </button>
  );
}

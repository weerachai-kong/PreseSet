"use client";

import { useEffect, useState } from "react";
import {
  buildAiProgramPrompt,
  mergeImportedSteps,
  parseAiProgramJson,
  resolveImportedName,
  type AiImportPlacement,
  type AiStepDraft,
  type ParsedAiProgram,
  type PromptContextStep,
} from "@/lib/programs/aiImport";
import { useLocale } from "@/lib/i18n/LocaleContext";

export type AiProgramImportApplyPayload = {
  name: string;
  mode: ParsedAiProgram["mode"];
  steps: AiStepDraft[];
  placement: AiImportPlacement;
};

type AiProgramImportDialogProps = {
  open: boolean;
  programName: string;
  contextSteps: PromptContextStep[];
  onClose: () => void;
  onApply: (payload: AiProgramImportApplyPayload) => void;
};

export function AiProgramImportDialog({
  open,
  programName,
  contextSteps,
  onClose,
  onApply,
}: AiProgramImportDialogProps) {
  const { t, locale } = useLocale();
  const [pasteText, setPasteText] = useState("");
  const [userRequest, setUserRequest] = useState("");
  const [placement, setPlacement] = useState<AiImportPlacement>("replace");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPasteText("");
    setUserRequest("");
    setPlacement("replace");
    setError(null);
    setCopied(false);
  }, [open]);

  if (!open) return null;

  const prompt = buildAiProgramPrompt({
    locale,
    programName,
    steps: contextSteps,
    userRequest,
  });

  const onCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(t("aiImportErrorJson"));
    }
  };

  const onApplyClick = () => {
    setError(null);
    const parsed = parseAiProgramJson(pasteText);
    if (!parsed.ok) {
      const map = {
        empty: t("aiImportErrorEmpty"),
        invalidJson: t("aiImportErrorJson"),
        missingSteps: t("aiImportErrorSteps"),
        invalidStep: t("aiImportErrorStep"),
      } as const;
      setError(map[parsed.error]);
      return;
    }

    const existingDrafts: AiStepDraft[] = contextSteps.map((s) => ({
      order: s.order,
      kind: s.kind,
      title: s.title,
      instruction: s.instruction,
      workSeconds: s.workSeconds,
      restSeconds: s.restSeconds,
      rounds: s.rounds,
      reps: s.reps,
      sets: s.sets,
      restBetweenSetsSeconds: s.restBetweenSetsSeconds,
    }));

    const steps = mergeImportedSteps(
      placement,
      existingDrafts,
      parsed.program.steps,
    );
    const name = resolveImportedName(
      placement,
      programName,
      parsed.program.name,
    );

    onApply({
      name,
      mode: parsed.program.mode,
      steps,
      placement,
    });
    onClose();
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-import-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-foreground/40"
        aria-label={t("aiImportClose")}
        onClick={onClose}
      />
      <div className="relative flex max-h-[90%] w-full max-w-md flex-col rounded-t-3xl bg-surface shadow-xl sm:rounded-3xl">
        <div className="shrink-0 border-b border-border px-5 pb-3 pt-5">
          <h2
            id="ai-import-title"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            {t("aiImportTitle")}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            {t("aiImportHint")}
          </p>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <label className="field-label">{t("aiImportRequestLabel")}</label>
            <textarea
              value={userRequest}
              onChange={(e) => setUserRequest(e.target.value)}
              rows={2}
              placeholder={t("aiImportRequestPlaceholder")}
              className="app-input resize-none py-2.5 text-sm"
            />
          </div>

          <button
            type="button"
            onClick={() => void onCopyPrompt()}
            className="w-full rounded-xl border border-lime/40 bg-lime/10 py-2.5 text-sm font-semibold text-lime"
          >
            {copied ? t("aiImportCopied") : t("aiImportCopyPrompt")}
          </button>

          <div>
            <label className="field-label">{t("aiImportPasteLabel")}</label>
            <textarea
              value={pasteText}
              onChange={(e) => {
                setPasteText(e.target.value);
                setError(null);
              }}
              rows={8}
              placeholder={t("aiImportPastePlaceholder")}
              className="app-input resize-y font-mono text-xs leading-relaxed"
              spellCheck={false}
            />
          </div>

          <div>
            <p className="field-label">{t("aiImportPlacement")}</p>
            <div className="flex overflow-hidden rounded-xl border border-border bg-surface-muted p-1">
              <button
                type="button"
                onClick={() => setPlacement("replace")}
                className={`flex-1 rounded-lg px-2 py-2 text-xs font-bold ${
                  placement === "replace"
                    ? "bg-lime text-white shadow-sm"
                    : "text-foreground/70"
                }`}
              >
                {t("aiImportReplace")}
              </button>
              <button
                type="button"
                onClick={() => setPlacement("append")}
                className={`flex-1 rounded-lg px-2 py-2 text-xs font-bold ${
                  placement === "append"
                    ? "bg-lime text-white shadow-sm"
                    : "text-foreground/70"
                }`}
              >
                {t("aiImportAppend")}
              </button>
            </div>
          </div>

          {error ? <p className="text-xs text-danger">{error}</p> : null}
        </div>

        <div className="flex shrink-0 gap-3 border-t border-border px-5 py-4">
          <button
            type="button"
            onClick={onApplyClick}
            className="flex-1 rounded-full bg-lime py-3 text-sm font-semibold text-white shadow-sm"
          >
            {t("aiImportApply")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full bg-[#b0bec5] py-3 text-sm font-semibold text-white"
          >
            {t("aiImportClose")}
          </button>
        </div>
      </div>
    </div>
  );
}

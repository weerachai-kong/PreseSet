import { deriveProgramMode, inferStepKind } from "@/lib/api/helpers";
import type { ProgramMode, StepKind } from "@/lib/api/types";
import type { Locale } from "@/lib/i18n/dictionaries";

export type AiImportPlacement = "replace" | "append";

export type AiStepDraft = {
  order: number;
  kind: StepKind;
  title: string;
  instruction?: string;
  workSeconds?: number;
  restSeconds?: number;
  rounds?: number;
  reps?: number;
  sets?: number;
  restBetweenSetsSeconds?: number;
};

export type ParsedAiProgram = {
  name: string;
  mode: ProgramMode;
  steps: AiStepDraft[];
};

export type ParseAiProgramResult =
  | { ok: true; program: ParsedAiProgram }
  | { ok: false; error: "empty" | "invalidJson" | "missingSteps" | "invalidStep" };

const PROGRAM_MODES = new Set<ProgramMode>(["INTERVAL", "REPS_SETS", "MIXED"]);

function asOptionalInt(value: unknown): number | undefined {
  if (value == null) return undefined;
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return Math.trunc(n);
  }
  return undefined;
}

function asOptionalString(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (typeof value === "string") {
    const t = value.trim();
    return t.length > 0 ? t : undefined;
  }
  return undefined;
}

/** Strip markdown code fences so pasted ChatGPT/Claude output still parses. */
export function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
  if (fenced) return fenced[1].trim();
  return trimmed;
}

function mapRawStep(raw: unknown, index: number): AiStepDraft | null {
  if (raw == null || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  const title = asOptionalString(s.title);
  if (!title) return null;

  const reps = asOptionalInt(s.reps);
  const sets = asOptionalInt(s.sets);
  const kind = inferStepKind({
    reps: reps ?? null,
    sets: sets ?? null,
  });

  const order = asOptionalInt(s.order) ?? index + 1;
  const instruction = asOptionalString(s.instruction);
  const workSeconds = asOptionalInt(s.workSeconds);
  const restSeconds = asOptionalInt(s.restSeconds);
  const rounds = asOptionalInt(s.rounds);
  const restBetweenSetsSeconds = asOptionalInt(s.restBetweenSetsSeconds);

  if (kind === "REPS_SETS") {
    return {
      order,
      kind,
      title,
      instruction,
      reps: reps ?? 12,
      sets: sets ?? 3,
      workSeconds: workSeconds ?? 45,
      restBetweenSetsSeconds: restBetweenSetsSeconds ?? 30,
    };
  }

  return {
    order,
    kind: "INTERVAL",
    title,
    instruction,
    workSeconds: workSeconds ?? 30,
    restSeconds: restSeconds ?? 30,
    rounds: rounds ?? 1,
  };
}

export function parseAiProgramJson(text: string): ParseAiProgramResult {
  const stripped = stripJsonFences(text);
  if (!stripped) return { ok: false, error: "empty" };

  let data: unknown;
  try {
    data = JSON.parse(stripped);
  } catch {
    return { ok: false, error: "invalidJson" };
  }

  if (data == null || typeof data !== "object") {
    return { ok: false, error: "invalidJson" };
  }

  const obj = data as Record<string, unknown>;
  const rawSteps = obj.steps;
  if (!Array.isArray(rawSteps) || rawSteps.length === 0) {
    return { ok: false, error: "missingSteps" };
  }

  const steps: AiStepDraft[] = [];
  for (let i = 0; i < rawSteps.length; i++) {
    const mapped = mapRawStep(rawSteps[i], i);
    if (!mapped) return { ok: false, error: "invalidStep" };
    steps.push(mapped);
  }

  steps.sort((a, b) => a.order - b.order);
  const renumbered = steps.map((s, i) => ({ ...s, order: i + 1 }));

  const name = asOptionalString(obj.name) ?? "";
  const modeRaw = asOptionalString(obj.mode);
  const mode: ProgramMode =
    modeRaw && PROGRAM_MODES.has(modeRaw as ProgramMode)
      ? (modeRaw as ProgramMode)
      : deriveProgramMode(
          renumbered.map((s) => ({
            reps: s.reps ?? null,
            sets: s.sets ?? null,
          })),
        );

  return { ok: true, program: { name, mode, steps: renumbered } };
}

export type PromptContextStep = {
  order: number;
  title: string;
  kind: StepKind;
  instruction?: string;
  workSeconds?: number;
  restSeconds?: number;
  rounds?: number;
  reps?: number;
  sets?: number;
  restBetweenSetsSeconds?: number;
};

const SCHEMA_EXAMPLE = `{
  "name": "Monday HIIT",
  "mode": "MIXED",
  "steps": [
    {
      "order": 1,
      "title": "Warm-up",
      "instruction": null,
      "workSeconds": 180,
      "restSeconds": 0,
      "rounds": 1,
      "reps": null,
      "sets": null,
      "restBetweenSetsSeconds": null
    },
    {
      "order": 2,
      "title": "Jumping Jacks",
      "instruction": null,
      "workSeconds": 30,
      "restSeconds": 30,
      "rounds": 5,
      "reps": null,
      "sets": null,
      "restBetweenSetsSeconds": null
    },
    {
      "order": 3,
      "title": "High Knees",
      "instruction": null,
      "workSeconds": 30,
      "restSeconds": 30,
      "rounds": 5,
      "reps": null,
      "sets": null,
      "restBetweenSetsSeconds": null
    },
    {
      "order": 4,
      "title": "Rest",
      "instruction": null,
      "workSeconds": 0,
      "restSeconds": 30,
      "rounds": 5,
      "reps": null,
      "sets": null,
      "restBetweenSetsSeconds": null
    },
    {
      "order": 5,
      "title": "Plank",
      "instruction": null,
      "workSeconds": 45,
      "restSeconds": 30,
      "rounds": 3,
      "reps": null,
      "sets": null,
      "restBetweenSetsSeconds": null
    },
    {
      "order": 6,
      "title": "Bent-Knee Heel Raise",
      "instruction": null,
      "workSeconds": null,
      "restSeconds": null,
      "rounds": null,
      "reps": 12,
      "sets": 3,
      "restBetweenSetsSeconds": 30
    }
  ]
}`;

function buildPromptEn(contextBlock: string): string {
  return `You are helping build a PaceSet workout program.

Reply with JSON ONLY (no markdown, no explanation) matching this schema:
- name: string
- mode: "INTERVAL" | "REPS_SETS" | "MIXED"
- steps: array of steps

Each step fields:
- order: number (1-based)
- title: string (required)
- instruction: string | null
- For INTERVAL timer steps: workSeconds, restSeconds, rounds (reps/sets/restBetweenSetsSeconds = null)
- For REPS_SETS steps: reps, sets, restBetweenSetsSeconds; optional workSeconds as hold estimate (rounds = null)

PaceSet HIIT circuit rules (critical):
1. Consecutive INTERVAL steps with the SAME rounds value play as ONE circuit: move A round1 → move B round1 → rest → then round2…
2. Warm-up or one-off moves MUST use rounds: 1 — do NOT set the same rounds as the main circuit or they will repeat every round.
3. Round rest inside a circuit: a separate step with workSeconds: 0, restSeconds = rest length, rounds = circuit rounds.
4. Different rounds, or a REPS_SETS step, starts a new block.
5. REPS_SETS uses reps/sets/restBetweenSetsSeconds — not interval rounds.

Example JSON:
${SCHEMA_EXAMPLE}
${contextBlock}
Output the complete program JSON now.`;
}

function buildPromptTh(contextBlock: string): string {
  return `คุณช่วยสร้างโปรแกรมออกกำลังกายสำหรับแอป PaceSet

ตอบเป็น JSON อย่างเดียวเท่านั้น (ห้าม markdown ห้ามอธิบาย) ตาม schema นี้:
- name: string
- mode: "INTERVAL" | "REPS_SETS" | "MIXED"
- steps: อาเรย์ของท่า

ฟิลด์แต่ละ step:
- order: ตัวเลขเริ่ม 1
- title: string (บังคับ)
- instruction: string | null
- ท่า INTERVAL (จับเวลา): workSeconds, restSeconds, rounds (reps/sets/restBetweenSetsSeconds = null)
- ท่า REPS_SETS: reps, sets, restBetweenSetsSeconds; workSeconds เป็นค่าประมาณได้ (rounds = null)

กฎวงจร HIIT ของ PaceSet (สำคัญมาก):
1. ท่า INTERVAL ที่เรียงติดกันและ rounds เท่ากัน = วงจรเดียว: ท่า A รอบ1 → ท่า B รอบ1 → พัก → แล้วรอบ2…
2. Warm-up หรือท่าที่ทำครั้งเดียว ต้อง rounds: 1 — ห้ามตั้ง rounds เท่าวงจรหลัก ไม่งั้นจะถูกวนทุกๆ รอบ
3. พักท้ายรอบในวงจร: step แยก workSeconds: 0, restSeconds = เวลาพัก, rounds = จำนวนรอบของวงจร
4. rounds คนละค่า หรือเจอท่า REPS_SETS = เริ่มบล็อกใหม่
5. REPS_SETS ใช้ reps/sets/restBetweenSetsSeconds — ไม่ใช้ rounds แบบ interval

ตัวอย่าง JSON:
${SCHEMA_EXAMPLE}
${contextBlock}
ตอบเป็น JSON โปรแกรมทั้งก้อนเลย`;
}

export function buildAiProgramPrompt(options: {
  locale: Locale;
  programName?: string;
  steps?: PromptContextStep[];
  userRequest?: string;
}): string {
  const { locale, programName, steps, userRequest } = options;
  const parts: string[] = [];

  if (userRequest?.trim()) {
    parts.push(
      locale === "th"
        ? `\nคำขอของผู้ใช้:\n${userRequest.trim()}`
        : `\nUser request:\n${userRequest.trim()}`,
    );
  }

  if (programName?.trim() || (steps && steps.length > 0)) {
    const ctx = {
      name: programName?.trim() || null,
      steps: (steps ?? []).map((s) => ({
        order: s.order,
        title: s.title,
        kind: s.kind,
        instruction: s.instruction ?? null,
        workSeconds: s.workSeconds ?? null,
        restSeconds: s.restSeconds ?? null,
        rounds: s.rounds ?? null,
        reps: s.reps ?? null,
        sets: s.sets ?? null,
        restBetweenSetsSeconds: s.restBetweenSetsSeconds ?? null,
      })),
    };
    parts.push(
      locale === "th"
        ? `\nบริบทโปรแกรมปัจจุบัน (อาจแก้หรือสร้างใหม่):\n${JSON.stringify(ctx, null, 2)}`
        : `\nCurrent program context (revise or rebuild as needed):\n${JSON.stringify(ctx, null, 2)}`,
    );
  }

  const contextBlock = parts.join("\n");
  return locale === "th" ? buildPromptTh(contextBlock) : buildPromptEn(contextBlock);
}

/** Merge parsed import into existing form drafts (caller supplies clientIds). */
export function mergeImportedSteps(
  placement: AiImportPlacement,
  existing: AiStepDraft[],
  imported: AiStepDraft[],
): AiStepDraft[] {
  if (placement === "replace") {
    return imported.map((s, i) => ({ ...s, order: i + 1 }));
  }
  const combined = [...existing, ...imported];
  return combined.map((s, i) => ({ ...s, order: i + 1 }));
}

export function resolveImportedName(
  placement: AiImportPlacement,
  currentName: string,
  importedName: string,
): string {
  if (placement === "replace") {
    return importedName.trim() || currentName;
  }
  if (!currentName.trim() && importedName.trim()) return importedName.trim();
  return currentName;
}

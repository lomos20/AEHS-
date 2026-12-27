import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const optionalString = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().optional()
);

const modelSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$/, "Identifiant de modèle invalide");

const secretSchema = z.string().min(8).max(4096);

const voiceSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/, "Identifiant de voix ElevenLabs invalide");

const emailSchema = z.string().trim().max(254).pipe(z.email("Adresse e-mail invalide"));

const knownVariables = [
  "GEMINI_API_KEY",
  "APP_URL",
  "OPENAI_MODEL",
  "DEEPSEEK_MODEL",
  "OPENROUTER_JUDGE_MODEL",
  "OPENROUTER_EVAL_MODEL",
  "OPENROUTER_JURY_MODEL",
  "OPENROUTER_EVAL_BENEVOLENT_MODEL",
  "OPENROUTER_EVAL_STRICT_MODEL",
  "GROQ_MODEL",
  "DEEPINFRA_MODEL",
  "ELEVENLABS_VOICE_ID",
  "CROSSREF_CONTACT_EMAIL",
  "SEMANTIC_SCHOLAR_API_KEY",
  "LAKERA_GUARD_API_KEY",
  "WOLFRAM_APP_ID",
  "OPENAI_API_KEY",
  "DEEPSEEK_API_KEY",
  "OPENROUTER_API_KEY",
  "GROQ_API_KEY",
  "DEEPINFRA_API_KEY",
  "ELEVENLABS_API_KEY",
  "DEEPGRAM_API_KEY",
] as const;

const suspiciousPrefixes = [
  "OPENROUTER_JUI",
  "OPENROUTER_EVAL",
  "DEEPSEEK_MODE",
  "DEEPINFRA_MOD",
  "ELEVENLABS_VOI",
  "CROSSREF_CONT",
  "SEMANTIC_SCHO",
  "LAKERA_GUARD_A",
  "WOLFRAM_APP_I",
] as const;

const knownSet = new Set<string>(knownVariables);

export function inspectEnvFile(filePath: string): string[] {
  if (!fs.existsSync(filePath)) return [];
  const contents = fs.readFileSync(filePath, "utf8");
  const counts = new Map<string, number>();
  const errors: string[] = [];
  const lines = contents.split(/\r?\n/);

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const match = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (!match) {
      errors.push(`Ligne ${index + 1} : syntaxe de déclaration invalide.`);
      return;
    }
    const key = match[1];
    counts.set(key, (counts.get(key) ?? 0) + 1);

    if (
      suspiciousPrefixes.some(
        (prefix) => key === prefix || (key.startsWith(prefix) && !knownSet.has(key))
      )
    ) {
      errors.push(`Ligne ${index + 1} : nom de variable suspect ou tronqué "${key}".`);
    }
  });

  for (const [key, count] of counts.entries()) {
    if (count > 1) {
      errors.push(`Variable en doublon "${key}" détectée ${count} fois.`);
    }
  }
  return errors;
}

const envFile = path.resolve(process.cwd(), ".env");
const fileErrors = inspectEnvFile(envFile);

if (fs.existsSync(envFile)) {
  dotenv.config({ path: envFile, override: false });
}

const envSchema = z.object({
  GEMINI_API_KEY: optionalString.pipe(secretSchema.optional()),
  OPENAI_MODEL: optionalString.pipe(modelSchema.optional()),
  DEEPSEEK_MODEL: optionalString.pipe(modelSchema.optional()),
  OPENROUTER_JUDGE_MODEL: optionalString.pipe(modelSchema.optional()),
  OPENROUTER_EVAL_MODEL: optionalString.pipe(modelSchema.optional()),
  OPENROUTER_JURY_MODEL: optionalString.pipe(modelSchema.optional()),
  OPENROUTER_EVAL_BENEVOLENT_MODEL: optionalString.pipe(modelSchema.optional()),
  OPENROUTER_EVAL_STRICT_MODEL: optionalString.pipe(modelSchema.optional()),
  GROQ_MODEL: optionalString.pipe(modelSchema.optional()),
  DEEPINFRA_MODEL: optionalString.pipe(modelSchema.optional()),
  ELEVENLABS_VOICE_ID: optionalString.pipe(voiceSchema.optional()),
  CROSSREF_CONTACT_EMAIL: optionalString.pipe(emailSchema.optional()),
  SEMANTIC_SCHOLAR_API_KEY: optionalString.pipe(secretSchema.optional()),
  LAKERA_GUARD_API_KEY: optionalString.pipe(secretSchema.optional()),
  WOLFRAM_APP_ID: optionalString.pipe(secretSchema.optional()),
  OPENAI_API_KEY: optionalString.pipe(secretSchema.optional()),
  DEEPSEEK_API_KEY: optionalString.pipe(secretSchema.optional()),
  OPENROUTER_API_KEY: optionalString.pipe(secretSchema.optional()),
  GROQ_API_KEY: optionalString.pipe(secretSchema.optional()),
  DEEPINFRA_API_KEY: optionalString.pipe(secretSchema.optional()),
  ELEVENLABS_API_KEY: optionalString.pipe(secretSchema.optional()),
  DEEPGRAM_API_KEY: optionalString.pipe(secretSchema.optional()),
});

const parsed = envSchema.safeParse(process.env);
const schemaErrors: string[] = [];
const warnings: string[] = [...fileErrors];

if (!parsed.success) {
  for (const issue of parsed.error.issues) {
    const variable = issue.path.join(".") || "ENVIRONMENT";
    schemaErrors.push(`${variable}: ${issue.message}`);
  }
}

const validatedData = parsed.success ? parsed.data : ({} as z.infer<typeof envSchema>);

// Cross-variable checks (warnings by default so missing optional secrets never break preview runtime)
const modelKeyPairs: ReadonlyArray<[keyof z.infer<typeof envSchema>, keyof z.infer<typeof envSchema>]> = [
  ["OPENAI_MODEL", "OPENAI_API_KEY"],
  ["DEEPSEEK_MODEL", "DEEPSEEK_API_KEY"],
  ["OPENROUTER_JUDGE_MODEL", "OPENROUTER_API_KEY"],
  ["OPENROUTER_EVAL_MODEL", "OPENROUTER_API_KEY"],
  ["OPENROUTER_JURY_MODEL", "OPENROUTER_API_KEY"],
  ["OPENROUTER_EVAL_BENEVOLENT_MODEL", "OPENROUTER_API_KEY"],
  ["OPENROUTER_EVAL_STRICT_MODEL", "OPENROUTER_API_KEY"],
  ["GROQ_MODEL", "GROQ_API_KEY"],
  ["DEEPINFRA_MODEL", "DEEPINFRA_API_KEY"],
  ["ELEVENLABS_VOICE_ID", "ELEVENLABS_API_KEY"],
];

for (const [modelVar, keyVar] of modelKeyPairs) {
  if (validatedData[modelVar] && !validatedData[keyVar]) {
    warnings.push(`${keyVar} est requise lorsque ${modelVar} est définie.`);
  }
}

const effectiveJudge = validatedData.OPENROUTER_JUDGE_MODEL || validatedData.OPENROUTER_JURY_MODEL;
const effectiveEval = validatedData.OPENROUTER_EVAL_MODEL || validatedData.OPENROUTER_EVAL_BENEVOLENT_MODEL;
if (effectiveJudge && effectiveEval && effectiveJudge === effectiveEval) {
  warnings.push(
    "OPENROUTER_JUDGE_MODEL et OPENROUTER_EVAL_MODEL pointent vers le même modèle : il est recommandé de les différencier."
  );
}

// Check process.env for truncated/suspicious injected variable names (never reads values)
for (const key of Object.keys(process.env)) {
  if (
    suspiciousPrefixes.some(
      (prefix) => key === prefix || (key.startsWith(prefix) && !knownSet.has(key))
    )
  ) {
    warnings.push(`Variable d'environnement suspecte ou tronquée détectée : "${key}".`);
  }
}

const strictMode = process.env.AEHS_STRICT_ENV === "true";
if (strictMode && (fileErrors.length > 0 || schemaErrors.length > 0)) {
  const details = [...fileErrors, ...schemaErrors].map((m) => `- ${m}`).join("\n");
  throw new Error(`AEHS environment configuration is invalid:\n${details}`);
}

export interface EnvValidationReport {
  ok: boolean;
  strictMode: boolean;
  errors: string[];
  warnings: string[];
  checkedAtIso: string;
}

export const env = Object.freeze(validatedData);

export const envValidationReport: EnvValidationReport = Object.freeze({
  ok: fileErrors.length === 0 && schemaErrors.length === 0,
  strictMode,
  errors: [...fileErrors, ...schemaErrors],
  warnings,
  checkedAtIso: new Date().toISOString(),
});

if (envValidationReport.ok && envValidationReport.warnings.length === 0) {
  console.info("[AEHS] Environment validation successful.");
} else {
  if (envValidationReport.errors.length > 0) {
    console.warn(
      `[AEHS] Environment validation reported ${envValidationReport.errors.length} error(s): ${envValidationReport.errors.join(" | ")}`
    );
  }
  if (envValidationReport.warnings.length > 0) {
    console.warn(
      `[AEHS] Environment validation warnings (${envValidationReport.warnings.length}): ${envValidationReport.warnings.join(" | ")}`
    );
  }
}

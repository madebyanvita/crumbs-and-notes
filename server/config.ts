/**
 * One place for the AI settings. Change the model here (or with the
 * EXTRACT_MODEL environment variable) without touching anything else.
 *
 * All models listed are "Claude 4.7 and later", so they read images at up to
 * 2576 px / 4784 visual tokens. The browser resizes photos to fit that.
 */
export const EXTRACTION_MODELS = ['claude-sonnet-5-5', 'claude-opus-5-5'] as const
export type ExtractionModel = (typeof EXTRACTION_MODELS)[number]

const DEFAULT_MODEL: ExtractionModel = 'claude-sonnet-5-5'

export function extractionModel(): ExtractionModel {
  const fromEnv = process.env.EXTRACT_MODEL
  return (EXTRACTION_MODELS as readonly string[]).includes(fromEnv ?? '') ? (fromEnv as ExtractionModel) : DEFAULT_MODEL
}

export const EXTRACTION = {
  /** Reading handwriting rewards care: keep effort high (Sonnet 5.5's default). */
  effort: 'high' as const,
  maxTokens: 16_000,
  /** Abort the model call well before the function's own time limit. */
  timeoutMs: 110_000,
}

function positiveInt(name: string, fallback: number): number {
  const n = Number(process.env[name])
  return Number.isInteger(n) && n > 0 ? n : fallback
}

/** Usage controls. Every limit is enforced in persistent storage on Vercel. */
export function limits() {
  return {
    perVisitorPerHour: positiveInt('AI_LIMIT_PER_HOUR', 8),
    perVisitorPerDay: positiveInt('AI_LIMIT_PER_DAY', 25),
    /** Across everyone: keeps the monthly bill predictable. */
    globalPerDay: positiveInt('AI_LIMIT_GLOBAL_PER_DAY', 60),
    /** Wrong passcodes allowed per visitor per hour before they must wait. */
    passcodeFailuresPerHour: 6,
  }
}

/** True on any Vercel deployment (production or preview); false on localhost. */
export function isDeployed(): boolean {
  return !!process.env.VERCEL
}

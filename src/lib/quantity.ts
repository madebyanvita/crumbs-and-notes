/**
 * Quantity parsing and display.
 *
 * Plain amounts ("2", "1.5", "1/2", "1 1/2", "1½") become numbers and can be
 * scaled. Anything else ("a pinch", "to taste", "2–3", "1 can") stays as text
 * exactly as written and is never scaled.
 */

const UNICODE_FRACTIONS: Record<string, number> = {
  '¼': 1 / 4,
  '½': 1 / 2,
  '¾': 3 / 4,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅛': 1 / 8,
  '⅜': 3 / 8,
  '⅝': 5 / 8,
  '⅞': 7 / 8,
}

export type ParsedQuantity = { quantity: number | null; quantityText: string | null }

export function parseQuantity(raw: string): ParsedQuantity {
  const text = raw.trim()
  if (text === '') return { quantity: null, quantityText: null }

  const value = parseNumber(text)
  if (value !== null && value > 0 && Number.isFinite(value)) {
    return { quantity: value, quantityText: null }
  }
  return { quantity: null, quantityText: text }
}

function parseNumber(text: string): number | null {
  // "1½" or "½"
  const unicode = text.match(/^(\d+)?\s*([¼½¾⅓⅔⅛⅜⅝⅞])$/)
  if (unicode) {
    return (unicode[1] ? Number(unicode[1]) : 0) + UNICODE_FRACTIONS[unicode[2]]
  }
  // "1 1/2"
  const mixed = text.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (mixed) {
    const den = Number(mixed[3])
    return den === 0 ? null : Number(mixed[1]) + Number(mixed[2]) / den
  }
  // "1/2"
  const fraction = text.match(/^(\d+)\/(\d+)$/)
  if (fraction) {
    const den = Number(fraction[2])
    return den === 0 ? null : Number(fraction[1]) / den
  }
  // "2", "1.5", "0,5"
  if (/^\d+([.,]\d+)?$/.test(text)) return Number(text.replace(',', '.'))
  return null
}

const NICE_FRACTIONS: [number, string][] = [
  [1 / 8, '⅛'],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [1 / 2, '½'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
]

/** Units measured precisely enough that fractions look wrong (use whole numbers). */
const METRIC_UNITS = new Set(['g', 'gram', 'grams', 'kg', 'ml', 'millilitre', 'millilitres', 'milliliter', 'milliliters', 'l', 'litre', 'liter'])

export function isMetricUnit(unit: string | null): boolean {
  return unit !== null && METRIC_UNITS.has(unit.trim().toLowerCase())
}

/**
 * Display a numeric quantity the way a person would write it:
 * 0.5 → "½", 1.333 → "1⅓", 250 → "250". Metric weights/volumes are
 * rounded to sensible whole numbers rather than shown as fractions.
 */
export function formatQuantity(value: number, unit: string | null = null): string {
  if (isMetricUnit(unit)) {
    const u = unit!.trim().toLowerCase()
    if (u === 'kg' || u === 'l' || u === 'litre' || u === 'liter') {
      return trimDecimals(Math.round(value * 100) / 100)
    }
    if (value >= 100) return String(Math.round(value / 5) * 5)
    if (value >= 10) return String(Math.round(value))
    return trimDecimals(Math.round(value * 10) / 10)
  }

  const whole = Math.floor(value)
  const remainder = value - whole
  if (remainder < 0.04) return String(whole === 0 ? trimDecimals(value) : whole)
  if (remainder > 0.96) return String(whole + 1)

  for (const [fraction, glyph] of NICE_FRACTIONS) {
    if (Math.abs(remainder - fraction) < 0.04) {
      return whole === 0 ? glyph : `${whole}${glyph}`
    }
  }
  return trimDecimals(Math.round(value * 100) / 100)
}

function trimDecimals(value: number): string {
  return String(Number(value.toFixed(2)))
}

/** The amount shown in an ingredient row (numeric or as written). */
export function displayAmount(quantity: number | null, quantityText: string | null, unit: string | null): string {
  const amount = quantity !== null ? formatQuantity(quantity, unit) : (quantityText ?? '')
  return [amount, unit ?? ''].filter(Boolean).join(' ')
}

/** Editor round-trip: the text a user sees in the "amount" field. */
export function quantityToInput(quantity: number | null, quantityText: string | null): string {
  if (quantity !== null) return formatQuantity(quantity)
  return quantityText ?? ''
}

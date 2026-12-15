/** Trim; turn empty strings into null. */
export function cleanText(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim()
  return trimmed === '' ? null : trimmed
}

/** Case-insensitive name comparison for categories and tags. */
export function sameName(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()
}

/** "Anvita" → "Anvita’s Recipe Diary"; blank → "My Recipe Diary" */
export function diaryTitle(owner: string): string {
  const name = owner.trim()
  return name ? `${name}’s Recipe Diary` : 'My Recipe Diary'
}

/** Accept only http(s) links so a source can never be a javascript: URL. */
export function safeHttpUrl(value: string | null): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null
  } catch {
    return null
  }
}

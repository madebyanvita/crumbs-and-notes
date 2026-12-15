/** "1 hr 15 min", "45 min" */
export function formatMinutes(minutes: number | null): string | null {
  if (minutes === null) return null
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`
}

export function totalTime(prep: number | null, cook: number | null): number | null {
  if (prep === null && cook === null) return null
  return (prep ?? 0) + (cook ?? 0)
}

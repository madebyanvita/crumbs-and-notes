/** Short random ids. crypto.randomUUID is available in all supported browsers. */
export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
}

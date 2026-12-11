/**
 * Capitalise the first letter of every word as the user types: "bruno tino" → "Bruno Tino".
 * A word starts at the beginning, after a space or after a hyphen ("mary-jane" → "Mary-Jane").
 * The rest of each word is left exactly as typed, so "McDonald" or "DJ" are not changed.
 * Works for any alphabet that has capitals (é → É, ñ → Ñ); scripts without case are unchanged.
 * Same length in and out, so the cursor position is preserved.
 */
export function capitalizeWords(s: string): string {
  return s.replace(/(^|[\s-])(\p{Ll})/gu, (_, sep: string, ch: string) => sep + ch.toUpperCase());
}

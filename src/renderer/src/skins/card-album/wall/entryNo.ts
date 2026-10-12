// Card Album entry numbers: the collector number printed on each achievement card. It is the item's place in the full
// catalog (getDefinitions with the default rules, rest tokens on), found by its stable key, so paging, filtering and
// switching sets never change it. With rest tokens off the REST_WELL number is simply missing, nothing shifts.
import { getDefinitions } from '@shared/achievements'

const NUMBERS: ReadonlyMap<string, number> = new Map(getDefinitions().map((d, i) => [d.key, i + 1]))
const DIGITS = String(NUMBERS.size).length

/** The 1-based catalog number of an achievement key, or null for a key the catalog does not know. */
export function entryNo(key: string): number | null {
  return NUMBERS.get(key) ?? null
}

/** The number as zero-padded figures ("001"); the width follows the size of the catalog. */
export function entryLabel(n: number): string {
  return String(n).padStart(DIGITS, '0')
}

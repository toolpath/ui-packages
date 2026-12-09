import type { RuleColor } from './types.js'

export type { RuleColor } from './types.js'

/**
 * The five ranked colours, worst first. The order is the rank; there is no
 * separate rank field. One palette for every app.
 */
export const RULE_COLORS: readonly RuleColor[] = [
  { id: 'red', name: 'Red', value: '#b91c1c' }, // red-700
  { id: 'orange', name: 'Orange', value: '#ea580c' }, // orange-600
  { id: 'amber', name: 'Amber', value: '#f59e0b' }, // amber-500
  { id: 'yellow', name: 'Yellow', value: '#fde047' }, // yellow-300
  { id: 'brown', name: 'Brown', value: '#854d0e' }, // yellow-800
]

/** The lowest rank: where a new rule starts. */
export const DEFAULT_RULE_COLOR = 'yellow'

/** A face nothing machines: rank 1, the worst there is. */
export const NOT_MACHINED_ID = 'red'
export const NOT_MACHINED_COLOR = RULE_COLORS[0]!.value

/** The two colours the old severity model maps to. */
export const CRITICAL_COLOR_ID = 'red'
export const WARNING_COLOR_ID = 'yellow'

/**
 * Colours of earlier palettes, as palette ids, so rules saved before this one
 * read without losing their rank. Current values are not listed: `readColor`
 * matches those against the palette itself.
 */
export const RETIRED_COLORS: Readonly<Record<string, string>> = {
  // The six-colour palette before the ranked one.
  '#e5484d': 'red',
  '#f76b15': 'orange',
  '#ffd60a': 'yellow',
  '#8e4ec6': 'brown',
  '#30a46c': 'brown',
  '#00a2c7': 'brown',
  // Taken out of that palette.
  '#e93d82': 'red',
  '#99d52a': 'brown',
  // The first palette.
  '#dc2626': 'red',
  '#f97316': 'orange',
  '#eab308': 'yellow',
  '#16a34a': 'brown',
  '#0d9488': 'brown',
  '#2563eb': 'brown',
  '#9333ea': 'brown',
  '#db2777': 'red',
  // The Toolpath tokens.
  '#ba5b4b': 'red',
  '#843e32': 'red',
  '#e07a48': 'orange',
  '#d6632a': 'orange',
  '#cd8e04': 'yellow',
  '#ffe066': 'yellow',
  '#68b688': 'brown',
  '#6bb0b3': 'brown',
}

export const RETIRED_COLOR_KEYS: readonly string[] = Object.keys(RETIRED_COLORS)

const HEX = /^#[0-9a-f]{6}$/i

/**
 * A colour as its palette id: an id it already is, a current palette value, or
 * a retired value. Null for anything else, including an arbitrary hex.
 */
export const readColor = (
  raw: unknown,
  palette: readonly RuleColor[] = RULE_COLORS,
): string | null => {
  if (typeof raw !== 'string') return null
  const text = raw.trim().toLowerCase()
  const byId = palette.find((each) => each.id.toLowerCase() === text)
  if (byId) return byId.id
  if (!HEX.test(text)) return null
  const byValue = palette.find((each) => each.value.toLowerCase() === text)
  if (byValue) return byValue.id
  return RETIRED_COLORS[text] ?? null
}

/** `#rrggbb` as red, green and blue. */
const channels = (hex: string): [number, number, number] => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
]

/**
 * The palette id nearest a `#rrggbb` colour, so a rule saved in a colour of
 * its own keeps roughly its look and rank rather than being lost. Null for
 * anything that is not a hex colour.
 */
export const nearestColor = (
  raw: unknown,
  palette: readonly RuleColor[] = RULE_COLORS,
): string | null => {
  if (typeof raw !== 'string' || !HEX.test(raw.trim())) return null
  const [r, g, b] = channels(raw.trim())
  let best: { id: string; distance: number } | null = null
  for (const each of palette) {
    const [pr, pg, pb] = channels(each.value)
    const distance = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2
    if (!best || distance < best.distance) best = { id: each.id, distance }
  }
  return best?.id ?? null
}

/** A palette id's hex value; the input itself when it is not in the palette. */
export const colorValue = (color: string, palette: readonly RuleColor[] = RULE_COLORS): string => {
  const id = readColor(color, palette)
  return palette.find((each) => each.id === id)?.value ?? color
}

/** Where a colour sits in the palette: 0 is worst, -1 is not ranked. */
export const rankOf = (color: string, palette: readonly RuleColor[] = RULE_COLORS): number => {
  const id = readColor(color, palette)
  return id === null ? -1 : palette.findIndex((each) => each.id === id)
}

/**
 * Which of two colours comes first, worst first. Colours outside the palette
 * come after it, in a deterministic order, so a tie never falls back on the
 * list a rule happened to be in.
 */
export const compareColors = (
  a: string,
  b: string,
  palette: readonly RuleColor[] = RULE_COLORS,
): number => {
  const rank = (color: string): number => {
    const at = rankOf(color, palette)
    return at === -1 ? palette.length : at
  }
  return rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0)
}

import { MM_PER_INCH } from '@toolpath/tool-support'
import type { RuleMetric, RuleQuantity, Units } from './types.js'

const SQUARE_MM_PER_SQUARE_INCH = MM_PER_INCH ** 2
/** Feet in a metre: surface speed is m/min in millimetres and SFM in inches. */
const FEET_PER_METRE = 1000 / (MM_PER_INCH * 12)

/** How many places a measured length is shown to. */
export const LENGTH_PLACES: Record<Units, number> = { mm: 3, inch: 4 }

/** How many places a rule's length field is written to: one more in inches. */
export const FIELD_LENGTH_PLACES: Record<Units, number> = { mm: 3, inch: 4 }

/** A number to at most `places` decimals, trailing zeros dropped. */
export const trim = (value: number, places: number): string => String(Number(value.toFixed(places)))

/** The unit a value is typed in, beside its field. */
export const quantityUnit = (quantity: RuleQuantity, units: Units): string => {
  switch (quantity) {
    case 'length':
      return units === 'inch' ? 'in' : 'mm'
    case 'area':
      return units === 'inch' ? 'in²' : 'mm²'
    case 'angle':
      return '°'
    case 'percent':
      return '%'
    case 'minutes':
      return 'min'
    case 'feed':
      return units === 'inch' ? 'in/min' : 'mm/min'
    case 'rpm':
      return 'RPM'
    case 'surfaceSpeed':
      return units === 'inch' ? 'SFM' : 'm/min'
    default:
      return ''
  }
}

/** A unit after a number: `12 mm`, but `45°` and `75%`. */
const withUnit = (value: string, unit: string): string =>
  unit === '' ? value : unit === '°' || unit === '%' ? `${value}${unit}` : `${value} ${unit}`

/** A canonical value in the reader's units. */
export const toUnits = (quantity: RuleQuantity, value: number, units: Units): number => {
  if (quantity === 'minutes') return value / 60
  if (units !== 'inch') return value
  switch (quantity) {
    case 'length':
    case 'feed':
      return value / MM_PER_INCH
    case 'area':
      return value / SQUARE_MM_PER_SQUARE_INCH
    case 'surfaceSpeed':
      return value * FEET_PER_METRE
    default:
      return value
  }
}

/** A canonical value as its field shows it. */
export const toField = (quantity: RuleQuantity, value: number, units: Units): string => {
  const shown = toUnits(quantity, value, units)
  switch (quantity) {
    case 'length':
      return trim(shown, FIELD_LENGTH_PLACES[units])
    case 'count':
    case 'rpm':
    case 'surfaceSpeed':
      return trim(shown, 0)
    case 'minutes':
    case 'feed':
      return trim(shown, 2)
    case 'percent':
      return trim(shown, 3)
    default:
      return trim(shown, 3)
  }
}

/** How {@link fromField} reads what was typed. */
export interface FieldOptions {
  /**
   * Whether the reader's decimal separator is the comma. In a comma-decimal
   * region a phone's decimal keypad offers only the comma, so without this
   * nothing but a whole number could be typed there. Off, a comma is not part
   * of a number: `1,000` is refused rather than read as 1.
   */
  decimalComma?: boolean
}

/** A decimal comma as a point: `2,5` is `2.5`. Only a lone comma with no point beside it. */
const decimalPoint = (text: string): string =>
  /^[^,.]*,[^,.]*$/.test(text) ? text.replace(',', '.') : text

/**
 * What a field says, back to canonical — or null when it is not a number, is
 * below zero where the measure cannot be, or is a fraction of a count.
 */
export const fromField = (
  metric: Pick<RuleMetric, 'quantity' | 'signed'>,
  text: string,
  units: Units,
  { decimalComma = false }: FieldOptions = {},
): number | null => {
  const typed = text.trim()
  const parsed = Number(decimalComma ? decimalPoint(typed) : typed)
  if (typed === '' || !Number.isFinite(parsed) || (parsed < 0 && !metric.signed)) return null
  if (metric.quantity === 'count' && !Number.isInteger(parsed)) return null
  if (metric.quantity === 'minutes') return parsed * 60
  if (units !== 'inch') return parsed
  switch (metric.quantity) {
    case 'length':
    case 'feed':
      return parsed * MM_PER_INCH
    case 'area':
      return parsed * SQUARE_MM_PER_SQUARE_INCH
    case 'surfaceSpeed':
      return parsed / FEET_PER_METRE
    default:
      return parsed
  }
}

/** A measured value, as a row says it: `7.5`, `1.25"`, `3.2 mm`, `1,200 mm²`. */
export const formatMeasured = (quantity: RuleQuantity, value: number, units: Units): string => {
  const shown = toUnits(quantity, value, units)
  switch (quantity) {
    case 'length':
      return units === 'inch'
        ? `${trim(shown, LENGTH_PLACES.inch)}"`
        : `${trim(shown, LENGTH_PLACES.mm)} mm`
    case 'area':
      return `${Number(shown.toFixed(3)).toLocaleString(undefined, { maximumFractionDigits: 3 })} ${quantityUnit('area', units)}`
    case 'angle':
      return `${trim(shown, 3)}°`
    case 'percent':
      return `${trim(shown, 1)}%`
    case 'count':
      return trim(shown, 0)
    case 'minutes': {
      const minutes = value / 60
      if (Math.round(minutes) >= 60) {
        const whole = Math.round(minutes)
        const hours = Math.floor(whole / 60)
        const rest = whole % 60
        return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
      }
      return `${trim(minutes, 1)}m`
    }
    case 'feed':
      return withUnit(trim(shown, 1), quantityUnit('feed', units))
    case 'rpm':
      return `${Math.round(shown).toLocaleString()} RPM`
    case 'surfaceSpeed':
      return withUnit(trim(shown, 0), quantityUnit('surfaceSpeed', units))
    case 'flag':
    case 'presence':
      return ''
    default:
      return trim(shown, 3)
  }
}

/** Whether a rule on this measure compares a number: not a yes/no, nor "any size". */
export const takesNumber = (metric: Pick<RuleMetric, 'quantity'>): boolean =>
  metric.quantity !== 'flag' && metric.quantity !== 'presence'

/*
  The threads a hole can be given: ISO metric threads at class 6H and Unified (inch) threads at
  class 2B, coarse and fine, each with the limits its hole is cut to. The rows are written in the
  units of their class tables (millimetres for ISO, inches for Unified) so they can be checked
  against those tables; every thread is given out in millimetres.
*/

import { MM_PER_INCH } from '@toolpath/tool-support'

/** Which system a thread belongs to: ISO metric, or Unified (inch). */
export type ThreadFamily = 'metric' | 'unified'

/** A hole's thread as Toolpath cuts it: its class's limits on the inside. Millimetres. */
export interface ThreadDimensions {
  /** Nominal major diameter. */
  readonly basicDiameter: number
  /** Distance between crests. */
  readonly threadPitch: number
  readonly minMinorDiameter: number
  readonly maxMinorDiameter: number
  readonly minMajorDiameter: number
}

/** One thread of the catalog. */
export interface CatalogThread {
  /** Its full name, unique in the catalog: `ISO M6x1 6H Coarse`, `ANSI 1/4-20 (UNC 2B)`. */
  readonly name: string
  /** What a machinist calls it: `M6×1`, `1/4-20 UNC`, `#10-32 UNF` for a number size. */
  readonly label: string
  readonly family: ThreadFamily
  /** `Coarse` or `Fine` for metric; `UNC`, `UNF`, `UNS` or `UN` (a constant-pitch series) for Unified. */
  readonly series: string
  readonly dimensions: ThreadDimensions
}

/** A length to four places of a millimetre, so converted inch figures read cleanly. */
const roundMm = (mm: number): number => Math.round(mm * 10_000) / 10_000

const thread = (
  name: string,
  label: string,
  family: ThreadFamily,
  series: string,
  dimensions: ThreadDimensions,
): CatalogThread =>
  Object.freeze({ name, label, family, series, dimensions: Object.freeze(dimensions) })

/** An ISO metric 6H thread, from its class table in millimetres. */
const iso = (
  name: string,
  label: string,
  series: 'Coarse' | 'Fine',
  basicDiameter: number,
  threadPitch: number,
  minMinorDiameter: number,
  maxMinorDiameter: number,
): CatalogThread =>
  thread(name, label, 'metric', series, {
    basicDiameter,
    threadPitch,
    minMinorDiameter,
    maxMinorDiameter,
    minMajorDiameter: basicDiameter,
  })

/** A Unified 2B thread, from its class table in inches and its threads per inch. */
const unified = (
  name: string,
  label: string,
  series: 'UNC' | 'UNF' | 'UNS' | 'UN',
  basicInches: number,
  threadsPerInch: number,
  minMinorInches: number,
  maxMinorInches: number,
): CatalogThread =>
  thread(name, label, 'unified', series, {
    basicDiameter: roundMm(basicInches * MM_PER_INCH),
    threadPitch: roundMm(MM_PER_INCH / threadsPerInch),
    minMinorDiameter: roundMm(minMinorInches * MM_PER_INCH),
    maxMinorDiameter: roundMm(maxMinorInches * MM_PER_INCH),
    minMajorDiameter: roundMm(basicInches * MM_PER_INCH),
  })

/**
 * Every thread a hole can be given: Unified, then metric, each smallest first, coarsest first.
 * Taken from the legacy Toolpath app's thread table, with M1.4×0.3's minor diameter corrected to
 * ISO 965 (that table repeated M1.4×0.2's).
 */
export const THREAD_CATALOG: ReadonlyArray<CatalogThread> = Object.freeze([
  unified('ANSI 0-80 (UNF 2B)', '#0-80 UNF', 'UNF', 0.06, 80, 0.0465, 0.0514),
  unified('ANSI 1-64 (UNC 2B)', '#1-64 UNC', 'UNC', 0.073, 64, 0.0561, 0.0623),
  unified('ANSI 1-72 (UNF 2B)', '#1-72 UNF', 'UNF', 0.073, 72, 0.058, 0.0635),
  unified('ANSI 2-56 (UNC 2B)', '#2-56 UNC', 'UNC', 0.086, 56, 0.0667, 0.0737),
  unified('ANSI 2-64 (UNF 2B)', '#2-64 UNF', 'UNF', 0.086, 64, 0.0691, 0.0753),
  unified('ANSI 3-48 (UNC 2B)', '#3-48 UNC', 'UNC', 0.099, 48, 0.0764, 0.0845),
  unified('ANSI 3-56 (UNF 2B)', '#3-56 UNF', 'UNF', 0.099, 56, 0.0797, 0.0865),
  unified('ANSI 4-40 (UNC 2B)', '#4-40 UNC', 'UNC', 0.112, 40, 0.0849, 0.0939),
  unified('ANSI 4-48 (UNF 2B)', '#4-48 UNF', 'UNF', 0.112, 48, 0.0894, 0.0968),
  unified('ANSI 5-40 (UNC 2B)', '#5-40 UNC', 'UNC', 0.125, 40, 0.0979, 0.1062),
  unified('ANSI 5-44 (UNF 2B)', '#5-44 UNF', 'UNF', 0.125, 44, 0.1004, 0.1079),
  unified('ANSI 6-32 (UNC 2B)', '#6-32 UNC', 'UNC', 0.138, 32, 0.104, 0.114),
  unified('ANSI 6-40 (UNF 2B)', '#6-40 UNF', 'UNF', 0.138, 40, 0.111, 0.119),
  unified('ANSI 8-32 (UNC 2B)', '#8-32 UNC', 'UNC', 0.164, 32, 0.13, 0.139),
  unified('ANSI 8-36 (UNF 2B)', '#8-36 UNF', 'UNF', 0.164, 36, 0.134, 0.142),
  unified('ANSI 10-24 (UNC 2B)', '#10-24 UNC', 'UNC', 0.19, 24, 0.145, 0.156),
  unified('ANSI 10-32 (UNF 2B)', '#10-32 UNF', 'UNF', 0.19, 32, 0.156, 0.164),
  unified('ANSI 12-24 (UNC 2B)', '#12-24 UNC', 'UNC', 0.216, 24, 0.171, 0.183),
  unified('ANSI 12-28 (UNF 2B)', '#12-28 UNF', 'UNF', 0.216, 28, 0.177, 0.188),
  unified('ANSI 1/4-20 (UNC 2B)', '1/4-20 UNC', 'UNC', 0.25, 20, 0.196, 0.207),
  unified('ANSI 1/4-28 (UNF 2B)', '1/4-28 UNF', 'UNF', 0.25, 28, 0.211, 0.22),
  unified('ANSI 5/16-18 (UNC 2B)', '5/16-18 UNC', 'UNC', 0.3125, 18, 0.252, 0.265),
  unified('ANSI 5/16-24 (UNF 2B)', '5/16-24 UNF', 'UNF', 0.3125, 24, 0.267, 0.277),
  unified('ANSI 3/8-16 (UNC 2B)', '3/8-16 UNC', 'UNC', 0.375, 16, 0.307, 0.321),
  unified('ANSI 3/8-24 (UNF 2B)', '3/8-24 UNF', 'UNF', 0.375, 24, 0.33, 0.34),
  unified('ANSI 7/16-14 (UNC 2B)', '7/16-14 UNC', 'UNC', 0.4375, 14, 0.36, 0.376),
  unified('ANSI 7/16-20 (UNF 2B)', '7/16-20 UNF', 'UNF', 0.4375, 20, 0.383, 0.395),
  unified('ANSI 1/2-13 (UNC 2B)', '1/2-13 UNC', 'UNC', 0.5, 13, 0.417, 0.434),
  unified('ANSI 1/2-20 (UNF 2B)', '1/2-20 UNF', 'UNF', 0.5, 20, 0.446, 0.457),
  unified('ANSI 9/16-12 (UNC 2B)', '9/16-12 UNC', 'UNC', 0.5625, 12, 0.472, 0.49),
  unified('ANSI 9/16-16 (UNS 2B)', '9/16-16 UNS', 'UNS', 0.5625, 16, 0.495, 0.509),
  unified('ANSI 9/16-18 (UNF 2B)', '9/16-18 UNF', 'UNF', 0.5625, 18, 0.502, 0.515),
  unified('ANSI 9/16-20 (UNS 2B)', '9/16-20 UNS', 'UNS', 0.5625, 20, 0.508, 0.52),
  unified('ANSI 9/16-32 (UNS 2B)', '9/16-32 UNS', 'UNS', 0.5625, 32, 0.529, 0.536),
  unified('ANSI 5/8-11 (UNC 2B)', '5/8-11 UNC', 'UNC', 0.625, 11, 0.527, 0.546),
  unified('ANSI 5/8-18 (UNF 2B)', '5/8-18 UNF', 'UNF', 0.625, 18, 0.565, 0.578),
  unified('ANSI 3/4-10 (UNC 2B)', '3/4-10 UNC', 'UNC', 0.75, 10, 0.642, 0.663),
  unified('ANSI 3/4-16 (UNF 2B)', '3/4-16 UNF', 'UNF', 0.75, 16, 0.682, 0.696),
  unified('ANSI 7/8 - 9 (UNC 2B)', '7/8-9 UNC', 'UNC', 0.875, 9, 0.755, 0.778),
  unified('ANSI 7/8 - 14 (UNF 2B)', '7/8-14 UNF', 'UNF', 0.875, 14, 0.798, 0.814),
  unified('ANSI 1 - 8 (UNC 2B)', '1-8 UNC', 'UNC', 1, 8, 0.865, 0.89),
  unified('ANSI 1 - 12 (UNF 2B)', '1-12 UNF', 'UNF', 1, 12, 0.91, 0.928),
  unified('ANSI 1 1/8 - 7 (UNC 2B)', '1 1/8-7 UNC', 'UNC', 1.125, 7, 0.97, 0.998),
  unified('ANSI 1 1/8 - 12 (UNF 2B)', '1 1/8-12 UNF', 'UNF', 1.125, 12, 1.035, 1.053),
  unified('ANSI 1 1/4 - 7 (UNC 2B)', '1 1/4-7 UNC', 'UNC', 1.25, 7, 1.095, 1.123),
  unified('ANSI 1 1/4 - 12 (UNF 2B)', '1 1/4-12 UNF', 'UNF', 1.25, 12, 1.16, 1.178),
  unified('ANSI 1 3/8 - 6 (UNC 2B)', '1 3/8-6 UNC', 'UNC', 1.375, 6, 1.195, 1.225),
  unified('ANSI 1 3/8 - 12 (UNF 2B)', '1 3/8-12 UNF', 'UNF', 1.375, 12, 1.285, 1.303),
  unified('ANSI 1 1/2 - 6 (UNC 2B)', '1 1/2-6 UNC', 'UNC', 1.5, 6, 1.32, 1.35),
  unified('ANSI 1 1/2 - 12 (UNF 2B)', '1 1/2-12 UNF', 'UNF', 1.5, 12, 1.41, 1.428),
  unified('ANSI 1 3/4 - 5 (UNC 2B)', '1 3/4-5 UNC', 'UNC', 1.75, 5, 1.534, 1.568),
  unified('ANSI 2 - 6 (UN 2B)', '2-6 UN', 'UN', 2, 6, 1.82, 1.85),
  iso('ISO M1x0.25 6H Coarse', 'M1×0.25', 'Coarse', 1, 0.25, 0.729, 0.809),
  iso('ISO M1x0.2 6H Fine', 'M1×0.2', 'Fine', 1, 0.2, 0.783, 0.858),
  iso('ISO M1.1x0.25 6H Coarse', 'M1.1×0.25', 'Coarse', 1.1, 0.25, 0.829, 0.909),
  iso('ISO M1.1x0.2 6H Fine', 'M1.1×0.2', 'Fine', 1.1, 0.2, 0.883, 0.958),
  iso('ISO M1.2x0.25 6H Coarse', 'M1.2×0.25', 'Coarse', 1.2, 0.25, 0.929, 1.009),
  iso('ISO M1.2x0.2 6H Fine', 'M1.2×0.2', 'Fine', 1.2, 0.2, 0.983, 1.058),
  iso('ISO M1.4x0.3 6H Coarse', 'M1.4×0.3', 'Coarse', 1.4, 0.3, 1.075, 1.16),
  iso('ISO M1.4x0.2 6H Fine', 'M1.4×0.2', 'Fine', 1.4, 0.2, 1.183, 1.258),
  iso('ISO M1.6x0.35 6H Coarse', 'M1.6×0.35', 'Coarse', 1.6, 0.35, 1.221, 1.321),
  iso('ISO M1.6x0.2 6H Fine', 'M1.6×0.2', 'Fine', 1.6, 0.2, 1.383, 1.458),
  iso('ISO M1.8x0.35 6H Coarse', 'M1.8×0.35', 'Coarse', 1.8, 0.35, 1.421, 1.521),
  iso('ISO M1.8x0.2 6H Fine', 'M1.8×0.2', 'Fine', 1.8, 0.2, 1.583, 1.658),
  iso('ISO M2x0.4 6H Coarse', 'M2×0.4', 'Coarse', 2, 0.4, 1.567, 1.679),
  iso('ISO M2x0.25 6H Fine', 'M2×0.25', 'Fine', 2, 0.25, 1.729, 1.809),
  iso('ISO M2.2x0.45 6H Coarse', 'M2.2×0.45', 'Coarse', 2.2, 0.45, 1.713, 1.838),
  iso('ISO M2.2x0.25 6H Fine', 'M2.2×0.25', 'Fine', 2.2, 0.25, 1.929, 2.009),
  iso('ISO M2.5x0.45 6H Coarse', 'M2.5×0.45', 'Coarse', 2.5, 0.45, 2.013, 2.138),
  iso('ISO M2.5x0.35 6H Fine', 'M2.5×0.35', 'Fine', 2.5, 0.35, 2.121, 2.221),
  iso('ISO M3x0.5 6H Coarse', 'M3×0.5', 'Coarse', 3, 0.5, 2.459, 2.599),
  iso('ISO M3x0.35 6H Fine', 'M3×0.35', 'Fine', 3, 0.35, 2.621, 2.721),
  iso('ISO M3.5x0.6 6H Coarse', 'M3.5×0.6', 'Coarse', 3.5, 0.6, 2.85, 3.01),
  iso('ISO M3.5x0.35 6H Fine', 'M3.5×0.35', 'Fine', 3.5, 0.35, 3.121, 3.221),
  iso('ISO M4x0.7 6H Coarse', 'M4×0.7', 'Coarse', 4, 0.7, 3.242, 3.422),
  iso('ISO M4x0.5 6H Fine', 'M4×0.5', 'Fine', 4, 0.5, 3.459, 3.599),
  iso('ISO M4.5x0.75 6H Coarse', 'M4.5×0.75', 'Coarse', 4.5, 0.75, 3.688, 3.878),
  iso('ISO M4.5x0.5 6H Fine', 'M4.5×0.5', 'Fine', 4.5, 0.5, 3.959, 4.099),
  iso('ISO M5x0.8 6H Coarse', 'M5×0.8', 'Coarse', 5, 0.8, 4.134, 4.334),
  iso('ISO M5x0.5 6H Fine', 'M5×0.5', 'Fine', 5, 0.5, 4.459, 4.599),
  iso('ISO M5.5x0.5 6H Fine', 'M5.5×0.5', 'Fine', 5.5, 0.5, 4.959, 5.099),
  iso('ISO M6x1 6H Coarse', 'M6×1', 'Coarse', 6, 1, 4.917, 5.153),
  iso('ISO M6x0.75 6H Fine', 'M6×0.75', 'Fine', 6, 0.75, 5.188, 5.378),
  iso('ISO M7x1 6H Coarse', 'M7×1', 'Coarse', 7, 1, 5.917, 6.153),
  iso('ISO M7x0.75 6H Fine', 'M7×0.75', 'Fine', 7, 0.75, 6.188, 6.378),
  iso('ISO M8x1.25 6H Coarse', 'M8×1.25', 'Coarse', 8, 1.25, 6.647, 6.912),
  iso('ISO M8x1 6H Fine', 'M8×1', 'Fine', 8, 1, 6.917, 7.153),
  iso('ISO M8x0.75 6H Fine', 'M8×0.75', 'Fine', 8, 0.75, 7.188, 7.378),
  iso('ISO M9x1.25 6H Coarse', 'M9×1.25', 'Coarse', 9, 1.25, 7.647, 7.912),
  iso('ISO M9x1 6H Fine', 'M9×1', 'Fine', 9, 1, 7.917, 8.153),
  iso('ISO M9x0.75 6H Fine', 'M9×0.75', 'Fine', 9, 0.75, 8.188, 8.378),
  iso('ISO M10x1.5 6H Coarse', 'M10×1.5', 'Coarse', 10, 1.5, 8.376, 8.676),
  iso('ISO M10x1.25 6H Fine', 'M10×1.25', 'Fine', 10, 1.25, 8.647, 8.912),
  iso('ISO M10x1 6H Fine', 'M10×1', 'Fine', 10, 1, 8.917, 9.153),
  iso('ISO M11x1.5 6H Coarse', 'M11×1.5', 'Coarse', 11, 1.5, 9.376, 9.676),
  iso('ISO M11x1 6H Fine', 'M11×1', 'Fine', 11, 1, 9.917, 10.153),
  iso('ISO M11x0.75 6H Fine', 'M11×0.75', 'Fine', 11, 0.75, 10.188, 10.378),
  iso('ISO M12x1.75 6H Coarse', 'M12×1.75', 'Coarse', 12, 1.75, 10.106, 10.441),
  iso('ISO M12x1.5 6H Fine', 'M12×1.5', 'Fine', 12, 1.5, 10.376, 10.676),
  iso('ISO M12x1.25 6H Fine', 'M12×1.25', 'Fine', 12, 1.25, 10.647, 10.912),
  iso('ISO M12x1 6H Fine', 'M12×1', 'Fine', 12, 1, 10.917, 11.153),
  iso('ISO M14x2 6H Coarse', 'M14×2', 'Coarse', 14, 2, 11.835, 12.21),
  iso('ISO M14x1.5 6H Fine', 'M14×1.5', 'Fine', 14, 1.5, 12.376, 12.676),
  iso('ISO M14x1.25 6H Fine', 'M14×1.25', 'Fine', 14, 1.25, 12.647, 12.912),
  iso('ISO M14x1 6H Fine', 'M14×1', 'Fine', 14, 1, 12.917, 13.153),
  iso('ISO M15x1.5 6H Fine', 'M15×1.5', 'Fine', 15, 1.5, 13.376, 13.676),
  iso('ISO M15x1 6H Fine', 'M15×1', 'Fine', 15, 1, 13.917, 14.153),
  iso('ISO M16x2 6H Coarse', 'M16×2', 'Coarse', 16, 2, 13.835, 14.21),
  iso('ISO M16x1.5 6H Fine', 'M16×1.5', 'Fine', 16, 1.5, 14.376, 14.676),
  iso('ISO M16x1 6H Fine', 'M16×1', 'Fine', 16, 1, 14.917, 15.153),
  iso('ISO M17x1.5 6H Fine', 'M17×1.5', 'Fine', 17, 1.5, 15.376, 15.676),
  iso('ISO M17x1 6H Fine', 'M17×1', 'Fine', 17, 1, 15.917, 16.153),
  iso('ISO M18x2.5 6H Coarse', 'M18×2.5', 'Coarse', 18, 2.5, 15.294, 15.744),
  iso('ISO M18x2 6H Fine', 'M18×2', 'Fine', 18, 2, 15.835, 16.21),
  iso('ISO M18x1.5 6H Fine', 'M18×1.5', 'Fine', 18, 1.5, 16.376, 16.676),
  iso('ISO M18x1 6H Fine', 'M18×1', 'Fine', 18, 1, 16.917, 17.153),
  iso('ISO M20x2.5 6H Coarse', 'M20×2.5', 'Coarse', 20, 2.5, 17.294, 17.744),
  iso('ISO M20x2 6H Fine', 'M20×2', 'Fine', 20, 2, 17.835, 18.21),
  iso('ISO M20x1.5 6H Fine', 'M20×1.5', 'Fine', 20, 1.5, 18.376, 18.676),
  iso('ISO M20x1 6H Fine', 'M20×1', 'Fine', 20, 1, 18.917, 19.153),
  iso('ISO M22x2.5 6H Coarse', 'M22×2.5', 'Coarse', 22, 2.5, 19.294, 19.744),
  iso('ISO M22x2 6H Fine', 'M22×2', 'Fine', 22, 2, 19.835, 20.21),
  iso('ISO M22x1.5 6H Fine', 'M22×1.5', 'Fine', 22, 1.5, 20.376, 20.676),
  iso('ISO M22x1 6H Fine', 'M22×1', 'Fine', 22, 1, 20.917, 21.153),
  iso('ISO M24x3 6H Coarse', 'M24×3', 'Coarse', 24, 3, 20.752, 21.252),
  iso('ISO M24x1.5 6H Fine', 'M24×1.5', 'Fine', 24, 1.5, 22.376, 22.676),
  iso('ISO M24x1 6H Fine', 'M24×1', 'Fine', 24, 1, 22.917, 23.153),
])

const byName = new Map(THREAD_CATALOG.map((entry) => [entry.name, entry]))

/** A catalog thread by its full name; undefined for none. */
export const catalogThread = (name: string): CatalogThread | undefined => byName.get(name)

/** Within this, mm, a modeled diameter is a catalog thread's: the Unified rows are converted. */
const DIAMETER_TOLERANCE_MM = 0.01
/** Within this, mm, a modeled pitch is a catalog thread's. */
const PITCH_TOLERANCE_MM = 0.001

/** The catalog thread a model's thread is, by its major diameter and pitch; undefined for none. */
export const catalogThreadOf = (
  basicDiameter: number,
  threadPitch: number,
): CatalogThread | undefined =>
  THREAD_CATALOG.find(
    ({ dimensions }) =>
      Math.abs(dimensions.basicDiameter - basicDiameter) < DIAMETER_TOLERANCE_MM &&
      Math.abs(dimensions.threadPitch - threadPitch) < PITCH_TOLERANCE_MM,
  )

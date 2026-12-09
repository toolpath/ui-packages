import { describe, expect, it } from 'vitest'
import {
  NOT_MACHINED_COLOR,
  RETIRED_COLOR_KEYS,
  RULE_COLORS,
  colorValue,
  compareColors,
  nearestColor,
  rankOf,
  readColor,
} from '../src/index.js'

const rad = Math.PI / 180

const lab = (hex: string): [number, number, number] => {
  const n = Number.parseInt(hex.slice(1), 16)
  const lin = (c: number): number => {
    const v = c / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  const [r, g, b] = [lin((n >> 16) & 255), lin((n >> 8) & 255), lin(n & 255)]
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883
  const f = (t: number): number => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116)
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]
}

const ciede2000 = (one: string, two: string): number => {
  const [L1, a1, b1] = lab(one)
  const [L2, a2, b2] = lab(two)
  const Cbar = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2
  const G = 0.5 * (1 - Math.sqrt(Cbar ** 7 / (Cbar ** 7 + 25 ** 7)))
  const [a1p, a2p] = [(1 + G) * a1, (1 + G) * a2]
  const [C1p, C2p] = [Math.hypot(a1p, b1), Math.hypot(a2p, b2)]
  const hue = (b: number, a: number): number =>
    b === 0 && a === 0 ? 0 : (Math.atan2(b, a) / rad + 360) % 360
  const [h1p, h2p] = [hue(b1, a1p), hue(b2, a2p)]
  let dh = 0
  if (C1p * C2p !== 0) {
    dh = h2p - h1p
    if (dh > 180) dh -= 360
    else if (dh < -180) dh += 360
  }
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin((dh * rad) / 2)
  const Lbar = (L1 + L2) / 2
  const Cbarp = (C1p + C2p) / 2
  let hbar = h1p + h2p
  if (C1p * C2p !== 0) {
    hbar =
      Math.abs(h1p - h2p) > 180 ? (h1p + h2p + (h1p + h2p < 360 ? 360 : -360)) / 2 : (h1p + h2p) / 2
  }
  const T =
    1 -
    0.17 * Math.cos((hbar - 30) * rad) +
    0.24 * Math.cos(2 * hbar * rad) +
    0.32 * Math.cos((3 * hbar + 6) * rad) -
    0.2 * Math.cos((4 * hbar - 63) * rad)
  const dTheta = 30 * Math.exp(-(((hbar - 275) / 25) ** 2))
  const RC = 2 * Math.sqrt(Cbarp ** 7 / (Cbarp ** 7 + 25 ** 7))
  const SL = 1 + (0.015 * (Lbar - 50) ** 2) / Math.sqrt(20 + (Lbar - 50) ** 2)
  const SC = 1 + 0.045 * Cbarp
  const SH = 1 + 0.015 * Cbarp * T
  const RT = -Math.sin(2 * dTheta * rad) * RC
  const [dL, dC] = [L2 - L1, C2p - C1p]
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH))
}

const DIRECTION_COLORS = [
  '#3b82f6',
  '#a3e635',
  '#db2777',
  '#047857',
  '#2dd4bf',
  '#4338ca',
  '#e879f9',
  '#0e7490',
  '#16a34a',
  '#c026d3',
  '#4d7c0f',
  '#4ade80',
  '#0ea5e9',
  '#0d9488',
  '#f472b6',
  '#8b5cf6',
  '#65a30d',
  '#2563eb',
]

const marks = RULE_COLORS.map((each) => each.value)

describe('RULE_COLORS', () => {
  it('has five ranks, red first and brown last', () => {
    expect(RULE_COLORS.map((each) => each.id)).toEqual([
      'red',
      'orange',
      'amber',
      'yellow',
      'brown',
    ])
    expect(RULE_COLORS.at(-1)?.value).toBe('#854d0e')
  })

  it('shows not machined in rank 1', () => {
    expect(NOT_MACHINED_COLOR).toBe(RULE_COLORS[0]!.value)
  })

  it('keeps every rank apart from each other', () => {
    for (const [i, a] of marks.entries()) {
      for (const b of marks.slice(i + 1)) {
        expect(ciede2000(a, b), `${a} against ${b}`).toBeGreaterThan(19)
      }
    }
  })

  it('keeps every rank apart from every direction colour and the part', () => {
    for (const color of marks) {
      for (const other of [...DIRECTION_COLORS, '#ffffff']) {
        expect(ciede2000(color, other), `${color} against ${other}`).toBeGreaterThan(19)
      }
    }
  })

  it('reuses no colour it has retired', () => {
    for (const color of marks) expect(RETIRED_COLOR_KEYS).not.toContain(color)
  })
})

describe('colour ids', () => {
  it('reads ids, current values and retired values', () => {
    expect(readColor('red')).toBe('red')
    expect(readColor('#B91C1C')).toBe('red')
    expect(readColor('#e5484d')).toBe('red')
    expect(readColor('#8e4ec6')).toBe('brown')
    expect(readColor('#854d0e')).toBe('brown')
    expect(readColor('#123456')).toBeNull()
  })

  it('D-10: reads the old CAD viewer’s warm colours as their rank, purple, green and cyan as brown', () => {
    expect(
      ['#e5484d', '#f76b15', '#ffd60a', '#8e4ec6', '#30a46c', '#00a2c7'].map((hex) =>
        readColor(hex),
      ),
    ).toEqual(['red', 'orange', 'yellow', 'brown', 'brown', 'brown'])
  })

  it('finds the palette colour nearest a hex of its own', () => {
    expect(nearestColor('#c81e1e')).toBe('red')
    expect(nearestColor('#FDE040')).toBe('yellow')
    expect(nearestColor('#123456')).toBe('brown')
    expect(nearestColor('red')).toBeNull()
    expect(nearestColor(undefined)).toBeNull()
  })

  it('returns the hex for a palette id', () => {
    expect(colorValue('brown')).toBe('#854d0e')
  })

  it('ranks by palette order, unknown colours after', () => {
    expect(rankOf('red')).toBe(0)
    expect(rankOf('brown')).toBe(4)
    expect(compareColors('orange', 'yellow')).toBeLessThan(0)
    expect(compareColors('#123456', 'brown')).toBeGreaterThan(0)
  })
})

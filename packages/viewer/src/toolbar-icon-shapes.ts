/**
 * The toolbar's icons as plain drawing data, for any renderer: `ToolbarIcon`
 * draws them as DOM SVG, and a React Native app can draw the same with
 * `react-native-svg`. An outline icon is stroked in the text colour, 1.5 wide
 * with round caps and joins, its `dashed` paths 1.5 on and 2 off; a filled one
 * is filled with it.
 */
export interface ToolbarIconShape {
  viewBox: string
  filled: boolean
  /** SVG path data drawn dashed, in order, before `paths`. */
  dashed?: ReadonlyArray<string>
  /** SVG path data, drawn in order. */
  paths: ReadonlyArray<string>
  /** Circles drawn after the paths. */
  circles?: ReadonlyArray<{ cx: number; cy: number; r: number }>
}

export type ToolbarIconName =
  | 'fit'
  | 'reset'
  | 'top'
  | 'stock'
  | 'assembly'
  | 'axes'
  | 'grid'
  | 'banana'
  | 'tools'
  | 'directions'
  | 'dfm'
  | 'sharpCorners'
  | 'threads'
  | 'hover'
  | 'focus'
  | 'wireframe'
  | 'explode'
  | 'section'
  | 'measure'

const outline = (...paths: Array<string>): ToolbarIconShape => ({
  viewBox: '0 0 24 24',
  filled: false,
  paths,
})

export const TOOLBAR_ICONS: Readonly<Record<ToolbarIconName, ToolbarIconShape>> = {
  fit: outline('M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M8 8h8v8H8z'),
  reset: outline('M3 10a9 9 0 1 1 2 8M3 4v6h6'),
  top: outline('M4 7l8-4 8 4-8 4zM4 7v10l8 4 8-4V7M12 11v10'),
  stock: outline('M3 6l9-4 9 4v12l-9 4-9-4zM3 6l9 4 9-4M12 10v12M7 8v8l5 2 5-2V8'),
  // A solid cube in front of a dashed one: the part, and the assembly round it.
  assembly: {
    ...outline('M3 11l6-3 6 3v7l-6 3-6-3zM3 11l6 3 6-3M9 14v7'),
    dashed: ['M9 8V5l6-3 6 3v7l-6 3M9 5l6 3 6-3M15 8v3'],
  },
  axes: outline('M5 19V3m0 16h16M5 19l10-10M2 6l3-3 3 3m10 10 3 3-3 3M11 9h4v4'),
  grid: outline('M3 8l9-5 9 5-9 5zM3 8v8l9 5 9-5V8M12 13v8M7.5 5.5v8M16.5 5.5v8'),
  banana: {
    viewBox: '0 0 576 512',
    filled: true,
    paths: [
      'M284.2 245.6c12.99 6.929 25.35 15.14 36.08 25.8L334.5 285.6l65.75-23.47c14.75-5.265 30.18-7.849 45.81-8.389c1.154-10.73 1.764-21.38 1.764-31.87c0-118.5-81.33-221.9-119.7-221.9c-21.01 0-40.91 17.04-40.91 39.25c0 16.18 16.74 41.9 16.74 103C303.1 170.1 300.6 203.1 284.2 245.6zM575.1 389.6c0-3.687-.8637-7.429-2.687-10.93l-15.12-29.11c-21.05-40.53-63.08-64.51-106.9-64.51c-13.43 0-27.02 2.252-40.22 6.969l-84.84 30.27l-28.59-28.41C274.4 270.9 243.7 258.1 212.8 258.1c-23.72 0-47.57 6.97-68.29 21.2L106.3 306.4c-6.732 4.631-10.35 12.07-10.35 19.63c0 14.93 12.7 23.87 24.04 23.87c4.695 0 9.443-1.376 13.61-4.26l38.13-26.23c12.43-8.525 26.71-12.69 40.91-12.69c10.64 0 21.24 2.339 30.97 6.934c-50.62 62.23-128.3 99.85-211.4 99.85C14.42 413.5 0 427.8 0 445.5v31.38c0 17.68 14.66 32.02 32.46 32.02l28.98.0009c14.15 0 34.69 1.098 59.07 1.098c93.51 0 243.4-16.15 304.8-172.4c9.021-3.22 17.95-4.712 26.53-4.712c27.65 0 51.7 15.49 63.7 38.55l15.12 29.11c3.484 6.723 11.74 12.98 21.41 12.98C564.1 413.6 575.1 403.8 575.1 389.6z',
    ],
  },
  // An end mill, flutes down: a tool standing on the part.
  tools: outline('M9 2h6v7H9zM9.5 9v9.5l2.5 3.5 2.5-3.5V9M9.5 12l5 2.5M9.5 15.5l5 2.5'),
  directions: outline('M7 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4'),
  // A warning octagon: what breaks a design-for-manufacturing rule.
  dfm: outline('M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3zM12 7.5v5.5m0 3.5v.01'),
  // A wall meeting a floor square, and a round cutter that cannot reach into it.
  sharpCorners: { ...outline('M4 3v17h17'), circles: [{ cx: 9, cy: 15, r: 4 }] },
  // A bolt's shank, its thread crossing it on the slant.
  threads: outline('M8 3h8v18H8zM8 8l8-2M8 12l8-2M8 16l8-2M8 20l8-2'),
  hover: outline('M4 4h16v12H9l-5 4zm4 5h8m-8 3h5'),
  focus: outline('M4 4h16v16H4zM8 8h8v8H8zM2 12h4m12 0h4M12 2v4m0 12v4'),
  wireframe: outline('M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10M4 17l8-4 8 4M12 3v10'),
  section: outline('M3 6h9v12H3zM12 3v18M16 6h2m3 3v2m0 3v2m-5 3h-2'),
  measure: outline('M3 16L16 3l5 5L8 21zM8 11l3 3m1-7 3 3m-11 5 3 3'),
  // Pieces flying out from a centre.
  explode: outline(
    'm12 2 1.8 5.2 4.7-2.7-.8 5.4 5.3 1.1-4.6 3 3 4.5-5.4-.8-1.1 5.3-3-4.6-4.5 3 .8-5.4L1 14.9l4.6-3-3-4.5 5.4.8L9.1 3l2.9 4.6',
  ),
}

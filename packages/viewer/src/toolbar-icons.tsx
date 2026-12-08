import { TOOLBAR_ICONS, type ToolbarIconName } from './toolbar-icon-shapes.js'

export type { ToolbarIconName }

export const ToolbarIcon = ({ name }: { name: ToolbarIconName }) => {
  const { viewBox, filled, dashed = [], paths, circles = [] } = TOOLBAR_ICONS[name]
  return (
    <svg
      className="viewer-toolbar-icon"
      data-viewer-toolbar-icon="true"
      viewBox={viewBox}
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {dashed.map((d) => (
        <path key={d} d={d} strokeDasharray="1.5 2" />
      ))}
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
      {circles.map(({ cx, cy, r }) => (
        <circle key={`${cx},${cy},${r}`} cx={cx} cy={cy} r={r} />
      ))}
    </svg>
  )
}

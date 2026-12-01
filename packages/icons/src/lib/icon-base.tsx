import { use, type ReactNode } from 'react'
import { IconContext } from './context'
import type { Icon, IconProps } from './types'

/** Every icon is drawn on a 16 × 16 grid. */
const VIEW_BOX = '0 0 16 16'

/** The `<svg>` every icon renders: its props over the context's defaults, then its drawing. */
const render = (
  { alt, color, size, mirrored, children, ...rest }: IconProps,
  defaults: Omit<IconProps, 'ref'>,
  drawing: ReactNode,
  ref: IconProps['ref'],
) => {
  const {
    color: defaultColor = 'currentColor',
    size: defaultSize = '1em',
    mirrored: defaultMirrored = false,
    ...defaultRest
  } = defaults
  const width = size ?? defaultSize
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={width}
      fill={color ?? defaultColor}
      viewBox={VIEW_BOX}
      transform={(mirrored ?? defaultMirrored) ? 'scale(-1, 1)' : undefined}
      {...defaultRest}
      {...rest}
    >
      {alt ? <title>{alt}</title> : null}
      {children}
      {drawing}
    </svg>
  )
}

/** An icon that reads its defaults from `IconContext`. */
export const createIcon = (name: string, drawing: ReactNode): Icon => {
  const Icon = ({ ref, ...props }: IconProps) => render(props, use(IconContext), drawing, ref)
  Icon.displayName = name
  return Icon
}

/** An icon that reads no context, for React Server Components (`@toolpath/icons/ssr`). */
export const createSsrIcon = (name: string, drawing: ReactNode): Icon => {
  const Icon = ({ ref, ...props }: IconProps) => render(props, {}, drawing, ref)
  Icon.displayName = name
  return Icon
}

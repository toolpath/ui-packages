import { createContext } from 'react'
import type { IconProps } from './types'

/**
 * Defaults for every icon below a provider. An icon's own props win.
 *
 * ```tsx
 * <IconContext value={{ size: 24, color: 'slateblue' }}>…</IconContext>
 * ```
 */
export const IconContext = createContext<Omit<IconProps, 'ref'>>({
  color: 'currentColor',
  size: '1em',
  mirrored: false,
})

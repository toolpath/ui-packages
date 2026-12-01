import type { ComponentProps, ReactElement } from 'react'

/**
 * An icon's props, and any other prop an `<svg>` takes, passed through to it.
 */
export interface IconProps extends ComponentProps<'svg'> {
  /** Accessible text, rendered as the icon's `<title>`. */
  alt?: string
  /** Any CSS colour. Default `currentColor`, so the icon takes the text colour around it. */
  color?: string
  /** Width and height: a number of pixels or any CSS length. Default `1em`. */
  size?: string | number
  /** Flip the icon horizontally. */
  mirrored?: boolean
}

/** One icon component. `ref` reaches its `<svg>`. */
export interface Icon {
  (props: IconProps): ReactElement
  displayName: string
}

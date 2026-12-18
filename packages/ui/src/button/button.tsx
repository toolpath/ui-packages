import React, {
  Dispatch,
  HTMLAttributes,
  MouseEvent,
  ReactNode,
  Ref,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { Tooltip as BaseTooltip } from '@base-ui/react'
import { cn } from '../common'
import { tooltipSurface } from '../common/popup'
import { Link } from '../link'
import { AnimatedEllipsis } from './animated-ellipsis'

/** How long a reason opened by a tap stays, where no pointer leaving or focus moving closes it. */
const REASON_MS = 4000

export type ButtonProps = HTMLAttributes<HTMLButtonElement | HTMLAnchorElement> & {
  children: ReactNode
  variant?: 'default' | 'primary' | 'secondary' | 'info' | 'muted' | 'danger' | 'success'
  size?: 'sm' | 'md' | 'lg'
  shape?: 'default' | 'pill'
  disabled?: boolean
  /**
   * Why the button does nothing now. It looks disabled but stays focusable: it is `aria-disabled`,
   * described by the reason, and shows the reason as a tooltip on hover, focus and tap instead of
   * calling `onClick`. Over `disabled`, which takes it out of the tab order and says nothing.
   */
  disabledReason?: string
  isLoading?: boolean
  onClick?: Dispatch<MouseEvent>
  type?: 'button' | 'submit' | 'reset'
  className?: string
  asLink?: boolean
  href?: string
  form?: string
  target?: string
  full?: boolean
  ref?: Ref<HTMLButtonElement | HTMLAnchorElement>
}

export const Button = ({
  variant = 'default',
  size = 'md',
  shape = 'default',
  type = 'button',
  className,
  isLoading = false,
  children,
  onClick,
  asLink = false,
  href,
  form,
  full = false,
  disabled: disabledProp,
  disabledReason,
  ref,
  'aria-describedby': describedBy,
  onPointerDown,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: ButtonProps) => {
  const reason = disabledReason || undefined
  // Drawn disabled either way; only `disabled` without a reason disables the element itself.
  const disabled = Boolean(disabledProp) || reason !== undefined
  const reasonId = useId()
  // Open for the words it was opened on: a reason that changes does not open by itself.
  const [openFor, setOpenFor] = useState<string | null>(null)
  const anchor = useRef<HTMLElement | null>(null)
  /*
    A reason opened by a tap: on touch no pointer leaves and focus may not move, so it closes at a
    press elsewhere or after a moment. Counted, so a second tap starts the moment again.
  */
  const [tapped, setTapped] = useState(0)
  const touch = useRef(false)
  useEffect(() => {
    if (tapped === 0) {
      return
    }
    const close = () => {
      setOpenFor(null)
      setTapped(0)
    }
    const pressed = (event: PointerEvent) => {
      if (!(event.target instanceof Node && anchor.current?.contains(event.target))) {
        close()
      }
    }
    const timer = setTimeout(close, REASON_MS)
    document.addEventListener('pointerdown', pressed, true)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('pointerdown', pressed, true)
    }
  }, [tapped])

  const showReason = (event: React.SyntheticEvent<HTMLElement>) => {
    if (reason !== undefined) {
      anchor.current = event.currentTarget
      setOpenFor(reason)
    }
  }
  const hideReason = () => {
    setOpenFor(null)
    setTapped(0)
  }
  // The tooltip's own handlers, beside the caller's: on the element itself, so the button is never
  // wrapped, and keeps its place in the layout and its focus as a reason comes and goes.
  const reasonProps = {
    'aria-describedby':
      [describedBy, reason === undefined ? undefined : reasonId].filter(Boolean).join(' ') ||
      undefined,
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement & HTMLAnchorElement>) => {
      touch.current = event.pointerType === 'touch'
      onPointerDown?.(event)
    },
    onPointerEnter: (event: React.PointerEvent<HTMLButtonElement & HTMLAnchorElement>) => {
      if (event.pointerType === 'mouse') {
        showReason(event)
      }
      onPointerEnter?.(event)
    },
    onPointerLeave: (event: React.PointerEvent<HTMLButtonElement & HTMLAnchorElement>) => {
      if (event.pointerType === 'mouse') {
        hideReason()
      }
      onPointerLeave?.(event)
    },
    onFocus: (event: React.FocusEvent<HTMLButtonElement & HTMLAnchorElement>) => {
      showReason(event)
      onFocus?.(event)
    },
    onBlur: (event: React.FocusEvent<HTMLButtonElement & HTMLAnchorElement>) => {
      hideReason()
      onBlur?.(event)
    },
  }

  const isMuted = variant === 'muted' && !disabled
  const isPrimary = variant === 'primary' && !disabled
  const isSuccess = variant === 'success' && !disabled
  const isSecondary = variant === 'secondary' && !disabled
  const isInfo = variant === 'info' && !disabled
  const isDanger = variant === 'danger' && !disabled
  const isColoredVariant =
    variant === 'primary' || variant === 'success' || variant === 'info' || variant === 'danger'

  const isPill = shape === 'pill'

  const buttonClasses = cn(
    'flex flex-col items-center group rounded outline-none font-semibold',
    'cursor-pointer select-none transition duration-200 ease-in-out',
    'focus-visible:ring-2 focus-visible:ring-info/75',
    'text-gray dark:text-zinc-50 focus-visible:bg-gray-100 dark:focus-visible:bg-zinc-800',
    {
      'text-white focus-visible:bg-success': isSuccess,
      'text-white focus-visible:bg-primary': isPrimary,
      'text-white focus-visible:bg-info': isInfo,
      'focus-visible:bg-gray-50': isMuted,
      'text-white focus-visible:bg-danger': isDanger,
      'text-gray-400 dark:text-zinc-200 focus-visible:bg-white dark:focus-visible:bg-zinc-800 focus-visible:rounded-md':
        isSecondary,
      'text-gray-300 dark:text-zinc-400 cursor-not-allowed': disabled && !isColoredVariant,
      'text-white/90 dark:text-zinc-100 cursor-not-allowed': disabled && isColoredVariant,
      'text-gray-200 dark:text-zinc-500': variant === 'muted' && disabled,
      'block text-center': asLink,
      'rounded-lg': size === 'lg' && !isPill,
      'rounded-full focus-visible:rounded-full': isPill,
      'w-full': full,
    },
  )

  const clickHandler = (event: React.MouseEvent<HTMLElement>): void => {
    // A press on a button with a reason only shows the reason: no submit, link or `onClick`.
    if (reason !== undefined) {
      event.preventDefault()
      showReason(event)
      if (touch.current) {
        setTapped((count) => count + 1)
      }
      return
    }
    if (typeof onClick === 'function') {
      if (!asLink) {
        event.preventDefault()
      }

      onClick(event)
    }
  }

  /*
   * The inner surface, as an element rather than a component.
   *
   * It used to be `const ContentWrapper = ({children}) => ...` declared here,
   * inside `Button` — which makes it a **new component type on every render**,
   * so React unmounts the whole content subtree and mounts a fresh one each
   * time. That is a real defect and not only a wasted render: a `click` is only
   * dispatched when `mousedown` and `mouseup` land on the same element, and the
   * `<div>` the pointer is actually over was being replaced between the two.
   * Any render occurring mid-press — a hover handler on an ancestor is enough —
   * silently swallowed the click, while the button stayed in the tree, matched
   * by role and name, and reported enabled.
   *
   * It cost two long debugging sessions in the part viewer before the cause was
   * found (F61, F67). Nothing in the types or the tests says so.
   */
  const wrap = (inner: ReactNode) => (
    <div
      className={cn(
        'whitespace-nowrap rounded px-3 py-1 font-body text-xs font-semibold tracking-normal',
        'bg-gray-100 group-hover:bg-gray-200/75 dark:bg-zinc-800 dark:group-hover:bg-zinc-900',
        'transition duration-200 ease-in-out',
        {
          'bg-primary group-hover:bg-primary-darken group-active:bg-primary-darken dark:bg-primary dark:group-hover:bg-primary-darken dark:group-active:bg-primary-darken':
            isPrimary,
          'bg-success group-hover:bg-success-darken group-active:bg-success-darken dark:bg-success dark:group-hover:bg-success-darken dark:group-active:bg-success-darken':
            isSuccess,
          'bg-info group-hover:bg-info group-active:bg-info dark:bg-info dark:group-hover:bg-info dark:group-active:bg-info':
            isInfo,
          'bg-gray-50 group-hover:bg-gray-100 group-active:bg-gray-100 dark:bg-zinc-800 dark:group-hover:bg-zinc-900 dark:group-active:bg-zinc-900':
            isMuted,
          'bg-danger group-hover:bg-danger-darken group-active:bg-danger-darken dark:bg-danger dark:group-hover:bg-danger-darken dark:group-active:bg-danger-darken':
            isDanger,
          'border border-gray-100 bg-white dark:bg-zinc-900 dark:border-zinc-800 group-hover:bg-gray-50 dark:group-hover:bg-zinc-800 group-active:bg-gray-50 dark:group-active:bg-zinc-800 dark:group-hover:border-zinc-800':
            isSecondary,
          'bg-primary/50 dark:bg-primary/45': disabled && variant === 'primary',
          'bg-success/50 dark:bg-success/45': disabled && variant === 'success',
          'bg-info/50 dark:bg-info/45': disabled && variant === 'info',
          'bg-danger/50 dark:bg-danger/45': disabled && variant === 'danger',
          'dark:bg-zinc-900 group-hover:bg-gray-100 dark:group-hover:bg-zinc-900 dark:group-active:bg-zinc-900':
            disabled && !isColoredVariant,
          'group-active:scale-95': !disabled,
          'px-1.5 py-px text-2xs': size === 'sm',
          'px-4 py-2 text-base': size === 'lg',
          'rounded-lg': size === 'lg' && !isPill,
          'rounded-full': isPill,
          'px-8': isPill && size === 'lg',
          'w-full': full,
        },
        className,
      )}
    >
      {inner}
    </div>
  )

  const content = !isLoading
    ? wrap(children)
    : wrap(
        <AnimatedEllipsis
          className={cn({
            'h-2 w-1': size === 'sm',
            'h-2 w-1.5': size === 'md',
            'h-3 w-2': size === 'lg',
          })}
        />,
      )

  const element = asLink ? (
    <Link
      ref={ref as Ref<HTMLAnchorElement>}
      href={disabled ? '#' : href}
      aria-disabled={disabled}
      onClick={clickHandler}
      className={cn('text-inherit no-underline hover:no-underline', buttonClasses)}
      {...props}
      {...reasonProps}
    >
      {content}
    </Link>
  ) : (
    <button
      ref={ref as Ref<HTMLButtonElement>}
      aria-label={isLoading ? 'Loading...' : ''}
      type={type}
      form={type === 'submit' ? form : undefined}
      onClick={clickHandler}
      className={buttonClasses}
      {...props}
      {...reasonProps}
      aria-disabled={reason === undefined ? props['aria-disabled'] : true}
      disabled={reason === undefined ? disabledProp : undefined}
    >
      {content}
    </button>
  )

  // Always the element first, so it is the same node, with its focus, whether or not it has a reason.
  return (
    <>
      {element}
      {reason === undefined ? null : (
        <>
          <span id={reasonId} className="sr-only">
            {reason}
          </span>
          <BaseTooltip.Root
            open={openFor !== null && openFor === reason}
            onOpenChange={(open) => {
              if (!open) {
                hideReason()
              }
            }}
          >
            <BaseTooltip.Portal>
              <BaseTooltip.Positioner
                anchor={anchor}
                sideOffset={8}
                className="pointer-events-none z-50"
              >
                <BaseTooltip.Popup className={cn(...tooltipSurface)}>{reason}</BaseTooltip.Popup>
              </BaseTooltip.Positioner>
            </BaseTooltip.Portal>
          </BaseTooltip.Root>
        </>
      )}
    </>
  )
}

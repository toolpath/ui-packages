import React, { ReactElement, memo, useCallback, useMemo, useState } from 'react'
import {
  Tooltip as BaseTooltip,
  TooltipPositionerProps,
  TooltipProviderProps,
  TooltipRootChangeEventDetails,
  TooltipRootProps,
} from '@base-ui/react'
import { cn } from '../common'
import { tooltipSurface } from '../common/popup'

export type TooltipProps = TooltipProviderProps &
  TooltipRootProps &
  Omit<TooltipPositionerProps, 'className'> & {
    children: ReactElement
    tip: ReactElement | string | null
    disableFocusTrigger?: boolean
    hoverable?: boolean
    className?: string
  }

// Memoized trigger span to avoid recreating on every render
const TriggerSpan = <span />

export const Tooltip = memo(
  ({
    children,
    tip,
    delay = 0,
    closeDelay,
    timeout,
    defaultOpen,
    open: controlledOpen,
    onOpenChange,
    onOpenChangeComplete,
    trackCursorAxis,
    disableFocusTrigger = false,
    hoverable = false,
    disabled,
    sideOffset = 8,
    className,
    ...positionerProps
  }: TooltipProps) => {
    const [internalOpen, setInternalOpen] = useState(defaultOpen ?? false)
    // Without a tip it keeps the same trigger, closed and disabled, so a child that gains or
    // loses its tip is not mounted again and keeps focus.
    const hasTip = Boolean(tip)
    const open = hasTip && (controlledOpen ?? internalOpen)

    const providerProps = useMemo<TooltipProviderProps>(
      () => ({ delay, closeDelay, timeout }),
      [delay, closeDelay, timeout],
    )

    const rootProps = useMemo<
      Pick<
        TooltipRootProps,
        'defaultOpen' | 'trackCursorAxis' | 'onOpenChangeComplete' | 'disabled'
      >
    >(
      () => ({
        defaultOpen,
        trackCursorAxis,
        onOpenChangeComplete,
        disabled: disabled || !hasTip,
      }),
      [defaultOpen, trackCursorAxis, onOpenChangeComplete, disabled, hasTip],
    )

    const handleOpenChange = useCallback(
      (nextOpen: boolean, eventDetails: TooltipRootChangeEventDetails) => {
        if (disableFocusTrigger && eventDetails.reason === 'trigger-focus') {
          return
        }
        setInternalOpen(nextOpen)
        onOpenChange?.(nextOpen, eventDetails)
      },
      [disableFocusTrigger, onOpenChange],
    )

    const positionerClassName = useMemo(
      () => cn('z-50', { 'pointer-events-none': !hoverable }, className),
      [hoverable, className],
    )

    return (
      <BaseTooltip.Provider {...providerProps}>
        <BaseTooltip.Root open={open} onOpenChange={handleOpenChange} {...rootProps}>
          <BaseTooltip.Trigger
            data-trigger
            delay={delay}
            closeDelay={closeDelay}
            render={TriggerSpan}
          >
            {children}
          </BaseTooltip.Trigger>
          {hasTip ? (
            <BaseTooltip.Portal>
              <BaseTooltip.Positioner
                className={positionerClassName}
                sideOffset={sideOffset}
                {...(positionerProps as TooltipPositionerProps)}
              >
                <BaseTooltip.Popup className={cn(...tooltipSurface)}>{tip}</BaseTooltip.Popup>
              </BaseTooltip.Positioner>
            </BaseTooltip.Portal>
          ) : null}
        </BaseTooltip.Root>
      </BaseTooltip.Provider>
    )
  },
)

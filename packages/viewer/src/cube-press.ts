import { type ThreeEvent, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { readPointer } from './render/pointer.js'
import { endOnRelease } from './render/section-drag.js'
import { TAP_SLOP, type TapPoint, movedFar } from './render/tap.js'
import { useCubeCamera } from './viewer.js'

/** What a drag that starts on the cube does. */
export interface CubeDrag {
  /** The pointer's travel since the last move, CSS pixels. */
  move: (dx: number, dy: number) => void
  /** The drag is let go. */
  end: () => void
}

/** How far a finger or a pen may wobble and still be a tap, CSS pixels; a mouse, `TAP_SLOP`. */
const TOUCH_SLOP = 10

interface Press {
  pointerId: number
  /** What took the capture, which only it can release. */
  target: Element
  from: TapPoint
  last: TapPoint
  slop: number
  dragged: boolean
  letGo: () => void
  onTap: () => void
}

const pointerAt = (event: ThreeEvent<PointerEvent>): TapPoint => readPointer(event.nativeEvent)

/**
 * A press on the cube is the cube's, and no gesture of the camera's. Returns the
 * handlers that hold the camera still from the press to the release and, given a
 * `drag`, run it once the pointer travels past a click's slop. A tap selects
 * the panel it started on, even if the cube rotates under the pointer.
 *
 * Stopping the event is not enough: the camera controls listen on the canvas
 * itself and have already heard the press.
 */
export const useCubePress = (drag?: CubeDrag) => {
  const camera = useCubeCamera()
  const domElement = useThree((state) => state.gl.domElement)
  const held = useRef<Press | null>(null)
  const latest = useRef(drag)
  latest.current = drag

  const end = useRef(() => {
    const press = held.current
    held.current = null
    press?.letGo()
    if (press?.dragged) latest.current?.end()
  }).current
  // Unmounted mid-press, the camera is given back and nothing more.
  useEffect(() => () => held.current?.letGo(), [])

  return {
    handlers: {
      onPointerDown: (event: ThreeEvent<PointerEvent>, onTap: () => void) => {
        event.stopPropagation()
        // The other buttons pan, on the cube as off it. A touch has no button.
        if ((event.button ?? 0) !== 0 || held.current) return
        const { pointerId } = event
        const target = event.target as unknown as Element
        target.setPointerCapture(pointerId)
        const letGo = camera.hold()
        // For a release the cube never hears of, such as the system taking the pointer.
        const stop = endOnRelease(domElement, pointerId, end)
        const from = pointerAt(event)
        held.current = {
          pointerId,
          target,
          from,
          last: from,
          // React Native names no pointer type, and its pointers are fingers.
          slop: event.pointerType === 'mouse' ? TAP_SLOP : TOUCH_SLOP,
          dragged: false,
          onTap,
          letGo: () => {
            stop()
            letGo()
          },
        }
      },
      onPointerMove: (event: ThreeEvent<PointerEvent>) => {
        const press = held.current
        if (!press || press.pointerId !== event.pointerId) return
        event.stopPropagation()
        if (!latest.current) return
        const at = pointerAt(event)
        // A raycast refresh can replay the last pointer move while the cube turns.
        if (at.clientX === press.last.clientX && at.clientY === press.last.clientY) return
        if (!press.dragged && !movedFar(press.from, at, press.slop)) return
        press.dragged = true
        latest.current.move(at.clientX - press.last.clientX, at.clientY - press.last.clientY)
        press.last = at
      },
      onPointerUp: (event: ThreeEvent<PointerEvent>) => {
        const press = held.current
        if (press?.pointerId !== event.pointerId) return
        event.stopPropagation()
        const tap = !press.dragged && !movedFar(press.from, pointerAt(event), press.slop)
        // Released here rather than by the browser: fiber takes a capture it still
        // holds being lost as the pointer leaving everything, and drops the hover.
        // Through what captured it: the lift is often over another panel, the
        // cube having turned under the pointer.
        press.target.releasePointerCapture(event.pointerId)
        end()
        if (tap) press.onTap()
      },
    },
  }
}

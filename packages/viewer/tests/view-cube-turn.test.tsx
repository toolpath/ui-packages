import { advance, createRoot, extend, useThree } from '@react-three/fiber'
import { act, type ReactNode } from 'react'
import * as THREE from 'three'
import { Vector3 } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ViewerCamera } from '../src/render/camera.js'
import type { ExtendedCameraControls } from '../src/render/controls.js'

/*
 * The scene in fiber's own reconciler, stepped a frame at a time. The frame
 * around it is the platform's, so the scene is rendered in its place.
 */
vi.mock('../src/viewer-frame.js', () => ({
  ViewerFrame: ({ children }: { children: ReactNode }) => children,
}))

extend(THREE as never)

const { Viewer, useCubeCamera } = await import('../src/viewer.js')

/** A renderer that draws nothing: what is under test is where the camera goes. */
const renderer = (canvas: object) => ({
  domElement: canvas,
  render: () => {},
  setSize: () => {},
  setPixelRatio: () => {},
  dispose: () => {},
  xr: {
    enabled: false,
    isPresenting: false,
    setAnimationLoop: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  },
  shadowMap: { enabled: false },
})

const mount = async (freeOrbit = true) => {
  let cube!: ReturnType<typeof useCubeCamera>
  let read!: () => { camera: ViewerCamera; controls: ExtendedCameraControls }
  const Probe = () => {
    cube = useCubeCamera()
    const get = useThree((state) => state.get)
    read = () => get() as unknown as ReturnType<typeof read>
    return (
      <mesh>
        <boxGeometry args={[10, 10, 10]} />
      </mesh>
    )
  }

  // An element with no layout, as React Native's canvas is: the controls listen to nothing.
  const canvas = { addEventListener: () => {}, removeEventListener: () => {} }
  const root = createRoot(canvas as never)
  await root.configure({
    gl: renderer(canvas) as never,
    size: { width: 100, height: 100, top: 0, left: 0 },
    dpr: 1,
    orthographic: true,
    camera: { up: [0, 0, 1], position: [1, -1, 1] },
    frameloop: 'never',
  })
  await act(async () => {
    root.render(
      <Viewer freeOrbit={freeOrbit}>
        <Probe />
      </Viewer>,
    )
  })

  let time = 0
  /** Steps `frames` frames of a sixtieth of a second. */
  const step = async (frames: number) => {
    for (let frame = 0; frame < frames; frame += 1) {
      time += 1 / 60
      await act(async () => advance(time))
    }
  }
  /** The direction from the orbit target to the camera. */
  const facing = () => {
    const { camera, controls } = read()
    return camera.position.clone().sub(controls.getTarget(new Vector3())).normalize()
  }
  await step(3)

  return { cube: () => cube, read, step, facing, unmount: () => act(async () => root.unmount()) }
}

const close = (a: Vector3, b: Vector3) => expect(a.distanceTo(b)).toBeLessThan(1e-6)

beforeEach(() => {
  // camera-controls makes one, even with no element to measure.
  vi.stubGlobal('DOMRect', class {})
  ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('a view cube turn', () => {
  const front = new Vector3(0, -1, 0)

  it('eases there, and says so once it has arrived', async () => {
    const view = await mount()
    const start = view.facing()
    const landed = vi.fn()

    await act(async () => view.cube().turn({ direction: front, fit: true, onLand: landed }))
    await view.step(10)

    const midway = view.facing()
    expect(midway.angleTo(start)).toBeGreaterThan(0.01)
    expect(midway.angleTo(front)).toBeGreaterThan(0.01)
    expect(landed).not.toHaveBeenCalled()

    await view.step(40)

    close(view.facing(), front)
    close(view.read().camera.up, new Vector3(0, 0, 1))
    expect(view.read().camera.zoom).toBeCloseTo(1, 6)
    expect(landed).toHaveBeenCalledTimes(1)
    await view.unmount()
  })

  it('holds the camera still for a press, and gives it back', async () => {
    const view = await mount()
    const { controls } = view.read()

    const letGo = view.cube().hold()
    expect(controls.enabled).toBe(false)
    // A second press finds it held, and its release gives nothing back.
    view.cube().hold()()
    expect(controls.enabled).toBe(false)

    letGo()
    expect(controls.enabled).toBe(true)
    await view.unmount()
  })

  it('keeps moving and lands once when the same view is clicked every frame', async () => {
    const view = await mount()
    const first = vi.fn()
    const last = vi.fn()
    await act(async () => view.cube().turn({ direction: front, fit: true, onLand: first }))
    await view.step(2)
    for (let frame = 0; frame < 36; frame += 1) {
      const before = view.facing().angleTo(front)
      await act(async () => view.cube().turn({ direction: front, fit: true, onLand: last }))
      await view.step(1)
      const after = view.facing().angleTo(front)
      expect(after).toBeLessThan(before)
      if (after < 1e-6) break
    }
    close(view.facing(), front)
    expect(first).not.toHaveBeenCalled()
    expect(last).toHaveBeenCalledTimes(1)
    await view.unmount()
  })

  it('steers toward a different view on the very next frame after a click', async () => {
    const view = await mount(false)
    const first = vi.fn()
    const last = vi.fn()
    const top = new Vector3(0, 0, 1)
    await act(async () => view.cube().turn({ direction: front, fit: true, onLand: first }))
    await view.step(8)
    const before = view.facing()

    await act(async () => view.cube().turn({ direction: top, fit: true, onLand: last }))
    close(view.facing(), before)
    await view.step(1)
    expect(view.facing().angleTo(top)).toBeLessThan(before.angleTo(top) - 0.01)
    await view.step(40)

    close(view.facing(), top)
    expect(first).not.toHaveBeenCalled()
    expect(last).toHaveBeenCalledTimes(1)
    await view.unmount()
  })

  it('keeps the zoom and the target when it does not fit', async () => {
    const view = await mount()
    const { controls } = view.read()
    await act(async () => {
      void controls.zoomTo(2, false)
      void controls.moveTo(1, 2, 3, false)
    })
    await view.step(2)

    await act(async () => view.cube().turn({ direction: front, fit: false }))
    await view.step(50)

    close(view.facing(), front)
    expect(view.read().camera.zoom).toBeCloseTo(2, 6)
    close(view.read().controls.getTarget(new Vector3()), new Vector3(1, 2, 3))
    await view.unmount()
  })

  it('lets go where it is when something else takes the camera', async () => {
    const view = await mount()
    const landed = vi.fn()
    await act(async () => view.cube().turn({ direction: front, fit: true, onLand: landed }))
    await view.step(10)

    await act(async () => view.read().controls.orbitBy(40, 0, 100))
    await view.step(1)
    const taken = view.facing()
    await view.step(40)

    close(view.facing(), taken)
    expect(landed).not.toHaveBeenCalled()
    await view.unmount()
  })

  it('gives a constrained orbit its axis back when it is given up part way', async () => {
    const view = await mount(false)
    const axis = view.read().camera.up.clone()
    await act(async () => view.cube().turn({ direction: front, fit: true }))
    await view.step(15)
    expect(view.read().camera.up.distanceTo(axis)).toBeGreaterThan(0.01)

    await act(async () => view.read().controls.orbitBy(5, 0, 100))
    await view.step(2)

    close(view.read().camera.up, axis)
    await view.unmount()
  })

  it('lands at once for somebody who asks for less motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const view = await mount()
    const landed = vi.fn()

    await act(async () => view.cube().turn({ direction: front, fit: true, onLand: landed }))

    close(view.facing(), front)
    expect(landed).toHaveBeenCalledTimes(1)
    await view.unmount()
  })
})

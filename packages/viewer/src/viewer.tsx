import { useFrame, useThree } from '@react-three/fiber'
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react'
import type { PropsWithChildren, ReactNode } from 'react'
import { Box3, Group, Quaternion, Vector3 } from 'three'
import { CadCameraControls } from './camera.js'
import { ease, prefersReducedMotion } from './model/explode-motion.js'
import { readPointer } from './render/pointer.js'
import { retargetPose } from './render/retarget.js'
import { type SectionStore, createSectionStore } from './render/section-store.js'
import { trackDoubleTaps } from './render/tap.js'
import { ViewerTapProvider, useTapGuard } from './tap.js'
import {
  CAD_CAMERA_UP,
  type CameraPose,
  DEFAULT_FIT_MARGIN,
  PERSPECTIVE_FOV,
  type Projection,
  type SceneBounds,
  type ViewerCamera,
  applyProjection,
  boundsAtLeast,
  boundsFromBox,
  cadViewDirections,
  cameraLimits,
  cameraPose,
  contentBounds,
  currentViewDirection,
  defaultBounds,
  fitDistance,
  poseBetween,
  startPosition,
  targetBoundary,
} from './render/camera.js'
import { type ControlScheme, type ExtendedCameraControls, placeCamera } from './render/controls.js'
import { type ViewerTheme, resolveTheme } from './render/theme.js'
import { TargetMarker } from './target-marker.js'
import type { CanvasSettings } from './frame-settings.js'
import { ViewerFrame, type ViewerFrameProps } from './viewer-frame.js'
import { squaredUp } from './render/view-cube.js'
import type {
  FrameBoxOptions,
  VectorLike,
  ViewerControls,
  ViewerHandle,
  ViewerView,
} from './types.js'

const ViewerControlsContext = createContext<ViewerControls | null>(null)

export const useViewerControls = (): ViewerControls => {
  const controls = useContext(ViewerControlsContext)
  if (!controls) throw new Error('useViewerControls must be used inside <Viewer>')
  return controls
}

const SectionStoreContext = createContext<SectionStore | null>(null)

/**
 * The cut this viewer holds for itself. See `render/section-store.ts` for why
 * it is a store: `<SectionTool>` writes it and `<PartMesh>` reads it, and the
 * two are siblings.
 */
export const useSectionStore = (): SectionStore => {
  const store = useContext(SectionStoreContext)
  if (!store) throw new Error('useSectionStore must be used inside <Viewer>')
  return store
}

/** The viewer's cut, or `null` in a canvas of the caller's own. */
export const useOptionalSectionStore = (): SectionStore | null => useContext(SectionStoreContext)

/** Re-aims the orbit, or `null` when this viewer has the gesture turned off. */
export type Retarget = ((point: VectorLike) => void) | null

const ViewerRetargetContext = createContext<Retarget>(null)

/**
 * How the part reports "orbit about this from now on".
 *
 * Split this way because the two halves belong to different places: only the
 * part knows *where* the pointer landed, and it knows it from the raycast the
 * selection already ran, so nothing here casts a second ray. Only the viewer
 * knows whether the gesture is wanted, because `retargetOnDoubleClick` is its
 * prop. `null` is that answer, and it turns the pairing off at the source
 * rather than making the part detect a gesture nobody will act on.
 */
export const useRetarget = (): Retarget => useContext(ViewerRetargetContext)

/** One move the view cube asks for. */
export interface CubeTurn {
  /** From the target toward the camera. */
  readonly direction: VectorLike
  /** The up it ends with; the square roll nearest the camera's unless given. */
  readonly up?: VectorLike
  /**
   * Frames the whole part, as `setViewDirection` does. Otherwise it turns about
   * the orbit target and keeps the distance and zoom.
   */
  readonly fit: boolean
  /** Called when the move arrives, not when something else takes the camera first. */
  readonly onLand?: (() => void) | undefined
}

/** How the view cube moves the camera: its own, and no part of {@link ViewerControls}. */
export interface CubeCamera {
  /** Eases there, or lands at once for somebody who asks for less motion. */
  turn(turn: CubeTurn): void
  /** Stops the camera hearing gestures until the returned function is called. */
  hold(): () => void
  /** Orbits by a pointer's travel, in pixels, as a drag on the part does. */
  orbit(dx: number, dy: number): void
}

const CubeCameraContext = createContext<CubeCamera | null>(null)

export const useCubeCamera = (): CubeCamera => {
  const camera = useContext(CubeCameraContext)
  if (!camera) throw new Error('<ViewCube> must be used inside <Viewer>')
  return camera
}

/** How long an eased `frameBox` or view cube turn takes, in seconds. */
const FRAME_MOVE_SECONDS = 0.6

/** Fraction of the remaining error after one full cube turn, before snapping to the exact pose. */
const CUBE_TURN_REMAINDER = 0.005

/**
 * How far the controls may drift from where a step of an eased `frameBox` left
 * them before the move counts them as taken, relative to the scene for
 * distances and to the zoom for the zoom. Free orbit re-expresses the pose on
 * every update, which moves it by rounding and nothing more.
 */
const MOVE_TOLERANCE = 1e-6

interface CubeDestination {
  readonly direction: Vector3
  readonly up: Vector3 | null
  readonly fit: boolean
  /** The original axis to restore if a gesture interrupts the turn. */
  readonly axis: Vector3
  onLand: CubeTurn['onLand']
}

/** An eased `frameBox` or view cube turn under way. */
interface FrameMove {
  readonly from: CameraPose
  readonly to: CameraPose
  /** What it frames, for the wheel's band once it lands; see `framedRef`. */
  readonly framed: SceneBounds | null
  /** Puts the camera where the move ends, and lands it. */
  readonly arrive: (move: FrameMove) => void
  /** Tidies up after a move given up part way. */
  readonly abandon?: () => void
  readonly cube?: CubeDestination
  /** Seconds in. */
  elapsed: number
  /** Whether a frame has stepped it yet. */
  started: boolean
  /** Where the last step left the controls, to tell when something else has moved them. */
  readonly left: { readonly position: Vector3; readonly target: Vector3; zoom: number }
}

interface SceneProps extends PropsWithChildren {
  setControls: (controls: ViewerControls) => void
  projection: Projection
  scheme: ControlScheme
  freeOrbit: boolean
  zoomTo: 'cursor' | 'centre'
  recentreOnDoubleClick: boolean
  retargetOnDoubleClick: boolean
  showOrbitTarget: boolean
  theme: ViewerTheme
}

const ViewerScene = ({
  children,
  setControls,
  projection,
  scheme,
  freeOrbit,
  zoomTo,
  recentreOnDoubleClick,
  retargetOnDoubleClick,
  showOrbitTarget,
  theme,
}: SceneProps) => {
  const camera = useThree((state) => state.camera) as ViewerCamera
  const size = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)
  const domElement = useThree((state) => state.gl.domElement)
  const isTap = useTapGuard()
  const controlsRef = useRef<ExtendedCameraControls | null>(null)
  const contentRef = useRef<Group>(null)
  const lightsRef = useRef<Group>(null)
  const initialFrameComplete = useRef(false)
  const boundsRef = useRef<SceneBounds>(defaultBounds())
  /*
   * The bounds the view was last framed on, when they were smaller than the
   * scene's — `null` whenever the framing is the whole part.
   *
   * The limits are derived from it as well as from the scene (see
   * {@link applyLimits}), and they are re-derived on every resize. Without
   * somewhere to keep this, that re-derivation narrowed the band back to the
   * scene's and undid the framing's widening: the next wheel notch snapped an
   * orthographic zoom back to 10× and dollied a perspective camera outward,
   * against the gesture. A resize is a window drag, a panel opening, a sidebar
   * toggle — not something the consumer connects to the view jumping.
   */
  const framedRef = useRef<SceneBounds | null>(null)
  /** An eased move under way; see {@link frameEased} and {@link turn}. */
  const moveRef = useRef<FrameMove | null>(null)
  const scratchPose = useMemo<CameraPose>(
    () => ({ target: new Vector3(), orientation: new Quaternion(), distance: 1, zoom: 1 }),
    [],
  )
  const scratchBox = useMemo(() => new Box3(), [])
  const scratchBoundary = useMemo(() => new Box3(), [])
  const scratchDirection = useMemo(() => new Vector3(), [])
  const scratchView = useMemo(() => new Vector3(), [])
  const scratchTarget = useMemo(() => new Vector3(), [])
  const scratchPosition = useMemo(() => new Vector3(), [])

  /**
   * How far the wheel may travel, for the bounds the scene currently has.
   *
   * Applied here rather than once at mount because the limits are derived from
   * the part: a viewer that loads a second part, or is resized under a
   * perspective camera, would otherwise keep the first framing's idea of far.
   *
   * `framed` widens the band to take in a view framed on something smaller than
   * the scene; see {@link cameraLimits}. The target boundary stays on the
   * scene's bounds either way — what the wheel may reach is a question about the
   * framing, but where the part is remains a question about the part, and
   * confining the target to a box around a framed feature would strand somebody
   * who framed one and then tried to pan off it.
   */
  const applyLimits = useCallback(
    (bounds: SceneBounds, framed?: SceneBounds) => {
      controlsRef.current?.applyLimits(
        cameraLimits(projection, size, bounds, DEFAULT_FIT_MARGIN, framed),
        targetBoundary(bounds, scratchBoundary, DEFAULT_FIT_MARGIN),
      )
    },
    [projection, scratchBoundary, size],
  )

  /**
   * The bounds of whatever the consumer put in the scene, grid and axes aside.
   *
   * A measurement and nothing else. It used to apply the limits too, which put
   * a `setBoundary` — and so a `CameraControls` update — at the top of `frame`,
   * *before* the look-at that frame exists to perform. Every update re-derives
   * the up vector under free orbit, so that one ran against the pose the frame
   * was about to replace and rolled the camera off `CAD_CAMERA_UP` for good.
   * The limits now go on after the pose is set; see {@link frame}.
   */
  const measure = useCallback((): SceneBounds => {
    const content = contentRef.current
    boundsRef.current = content ? contentBounds(content, scratchBox) : defaultBounds()
    return boundsRef.current
  }, [scratchBox])

  /** Gives up an eased move where it is, for something else taking the camera. */
  const drop = useCallback(() => {
    const move = moveRef.current
    moveRef.current = null
    move?.abandon?.()
  }, [])

  /**
   * Frames the content from `direction`, sizing the frustum to it first.
   *
   * The frustum is derived from the bounds rather than from the camera's
   * distance, so orbiting and dollying afterwards never need it recomputed.
   *
   * `up` squares the view: a named view or a cube panel is a request for a
   * standard orientation, and free orbit re-derives the up vector from the
   * pose it is leaving, so without one the roll built up by dragging survives
   * the jump and the part arrives at the right angle but tilted. Which of the
   * four square rolls to use is the caller's to choose — see `squaredUp`. Fit
   * and Zoom to omit it on purpose: they keep the orientation they were given.
   */
  const frame = useCallback(
    (direction: Vector3, transition = false, up?: VectorLike): boolean => {
      const controls = controlsRef.current
      if (!controls) return false

      // Another framing ends an eased one where it is.
      drop()
      const bounds = measure()
      applyProjection(camera, size, bounds, DEFAULT_FIT_MARGIN)

      const distance = fitDistance(projection, size, bounds, DEFAULT_FIT_MARGIN)
      const position = scratchDirection.copy(direction).normalize().multiplyScalar(distance)
      position.add(bounds.center)

      if (up) {
        // Before the look-at, so its basis is built from the squared up rather
        // than corrected afterwards by a second camera move.
        camera.up.set(up.x, up.y, up.z)
        controls.updateCameraUp()
      }

      void controls.setLookAt(
        position.x,
        position.y,
        position.z,
        bounds.center.x,
        bounds.center.y,
        bounds.center.z,
        transition,
      )
      // The orthographic frustum is already sized to the bounds, so anything
      // the wheel did to zoom would otherwise survive a Fit.
      if (projection === 'orthographic') void controls.zoomTo(1, transition)

      // This framing is the whole scene, so there is no widening left to carry
      // across a resize.
      framedRef.current = null

      // Last, because applying them moves the controls: `setBoundary` marks
      // them for update, and an update under free orbit re-derives the up
      // vector from whatever the camera is looking at *now*. Ahead of the
      // look-at that is the outgoing pose, and the roll it leaves behind
      // survives into this frame.
      applyLimits(bounds)

      invalidate()
      return true
    },
    [applyLimits, camera, drop, invalidate, measure, projection, scratchDirection, size],
  )

  /**
   * Frames bounds other than the whole part's, from where the camera already
   * is. The frustum still comes from the *scene's* bounds rather than these, so
   * a feature framed up close does not clip the part around it.
   *
   * The limits are re-derived about this framing before the zoom that reaches
   * it, because otherwise they refuse it. `zoomTo` clamps to `maxZoom`, so
   * framing a 3 mm hole in a 100 mm plate asked for about 37× and silently got
   * the wheel's 10× — a quarter of the size requested, reported as success. The
   * perspective half failed the other way round: `setLookAt` writes the distance
   * without consulting `minDistance` while the wheel's own dolly clamps to it,
   * so a close framing stood until the first notch and then jumped *outward*,
   * away from the direction of the gesture.
   */
  const frameBounds = useCallback(
    (bounds: SceneBounds): boolean => {
      const controls = controlsRef.current
      if (!controls) return false

      drop()
      const target = controls.getTarget(new Vector3())
      const direction = currentViewDirection(camera, target, new Vector3())
      const distance = fitDistance(projection, size, bounds, DEFAULT_FIT_MARGIN)
      const position = direction.multiplyScalar(distance).add(bounds.center)

      void controls.setLookAt(
        position.x,
        position.y,
        position.z,
        bounds.center.x,
        bounds.center.y,
        bounds.center.z,
        true,
      )

      // After the look-at, for the reason `frame` applies its own limits last —
      // applying them updates the controls, and an update under free orbit
      // re-derives the up vector from the pose the camera is looking at now.
      // Before the `zoomTo`, because that is the call being clamped. Kept, so
      // a later resize re-derives the same widened band rather than the
      // scene's; see {@link framedRef}.
      framedRef.current = bounds
      applyLimits(boundsRef.current, bounds)

      if (projection === 'orthographic') {
        void controls.zoomTo(boundsRef.current.radius / bounds.radius, true)
      }

      invalidate()
      return true
    },
    [applyLimits, camera, drop, invalidate, projection, size],
  )

  /** Ends an eased move, settling the wheel's band on what it framed. */
  const land = useCallback(
    (move: FrameMove) => {
      moveRef.current = null
      applyLimits(boundsRef.current, move.framed ?? undefined)
      invalidate()
    },
    [applyLimits, invalidate],
  )

  /** Starts an eased move from where the controls are. */
  const begin = useCallback(
    (controls: ExtendedCameraControls, move: Omit<FrameMove, 'elapsed' | 'started' | 'left'>) => {
      const started: FrameMove = {
        ...move,
        elapsed: 0,
        started: moveRef.current?.started ?? false,
        left: {
          position: controls.getPosition(new Vector3()),
          target: controls.getTarget(new Vector3()),
          zoom: camera.zoom,
        },
      }
      if (prefersReducedMotion()) {
        started.arrive(started)
        return
      }
      moveRef.current = started
      invalidate()
    },
    [camera, invalidate],
  )

  /**
   * `frameBox` with options: frames `box` from `direction`, if one is given,
   * easing there in one move rather than turning first and framing after.
   *
   * It lands where {@link frameBounds} would frame from that direction — the
   * same distance and zoom, the frustum still the scene's — with the roll
   * `setViewDirection` squares to. A direction it is not given is the one being
   * looked from, and the roll is left as it is, as Fit leaves it.
   *
   * The move is stepped here, a pose a frame through `placeCamera`, rather than
   * left to a `camera-controls` transition. At these controls' damping a
   * transition arrives inside one frame, under free orbit the next update
   * collapses it to its end, and it turns the view without the roll, which
   * would then have to snap.
   */
  const frameEased = useCallback(
    (box: Box3, { direction, minShare = 0 }: FrameBoxOptions): boolean => {
      const controls = controlsRef.current
      if (!controls) return false

      drop()
      const scene = boundsRef.current
      const framed = boundsAtLeast(boundsFromBox(box), scene, minShare)

      // The controls' end values: where the camera is going, if anything moves it.
      const target = controls.getTarget(new Vector3())
      const from = cameraPose(controls.getPosition(new Vector3()), target, camera.up, camera.zoom)

      const turned = direction ? new Vector3(direction.x, direction.y, direction.z) : null
      const turns = turned !== null && turned.lengthSq() > 0
      const facing = turns
        ? turned.normalize()
        : currentViewDirection(camera, target, new Vector3())
      const up = turns ? squaredUp(facing, camera.up) : camera.up

      const distance = fitDistance(projection, size, framed, DEFAULT_FIT_MARGIN)
      const to = cameraPose(
        facing.clone().multiplyScalar(distance).add(framed.center),
        framed.center,
        new Vector3(up.x, up.y, up.z),
        projection === 'orthographic' ? scene.radius / framed.radius : camera.zoom,
      )

      // The band `frameBounds` gives this framing, kept for a resize, and
      // stretched to the zoom it leaves from until it lands: `zoomTo` clamps,
      // and a view already closer in than this band would jump to its edge on
      // the first step.
      framedRef.current = framed
      applyLimits(scene, framed)
      controls.minZoom = Math.min(controls.minZoom, from.zoom)
      controls.maxZoom = Math.max(controls.maxZoom, from.zoom)

      begin(controls, {
        from,
        to,
        framed,
        arrive: (move) => {
          placeCamera(controls, to)
          land(move)
        },
      })
      return true
    },
    [applyLimits, begin, camera, drop, land, projection, size],
  )

  /**
   * A view cube turn lands exactly where {@link frame} would have put the
   * camera, the up it was given included — under
   * a constrained orbit that up is the axis the next drag turns about.
   */
  const turn = useCallback(
    ({ direction, up, fit, onLand }: CubeTurn) => {
      const controls = controlsRef.current
      if (!controls) return

      const previous = moveRef.current
      const facing = new Vector3(direction.x, direction.y, direction.z).normalize()
      const requestedUp = up ? new Vector3(up.x, up.y, up.z) : null
      const sameUp = requestedUp
        ? previous?.cube?.up?.equals(requestedUp)
        : previous?.cube?.up === null
      if (
        previous?.cube &&
        previous.cube.fit === fit &&
        previous.cube.direction.equals(facing) &&
        sameUp
      ) {
        previous.cube.onLand = onLand
        return
      }

      // A new cube destination starts from the pose on screen. Keep the original
      // orbit axis for an interruption, and keep stepping on the very next frame.
      if (!previous?.cube) drop()
      const cube: CubeDestination = {
        direction: facing,
        up: requestedUp,
        fit,
        axis: previous?.cube?.axis ?? camera.up.clone(),
        onLand,
      }
      const held = controls.getTarget(new Vector3())
      const from = cameraPose(controls.getPosition(new Vector3()), held, camera.up, camera.zoom)

      const roll = requestedUp ?? squaredUp(facing, camera.up)
      const upright = new Vector3(roll.x, roll.y, roll.z)

      let target = held
      let distance = from.distance
      let zoom = camera.zoom
      if (fit) {
        const bounds = measure()
        applyProjection(camera, size, bounds, DEFAULT_FIT_MARGIN)
        target = bounds.center.clone()
        distance = fitDistance(projection, size, bounds, DEFAULT_FIT_MARGIN)
        if (projection === 'orthographic') zoom = 1
        framedRef.current = null
      }
      const position = facing.clone().multiplyScalar(distance).add(target)
      const to = cameraPose(position, target, upright, zoom)

      // Stretched to the zoom it leaves from until it lands, as `frameEased` does.
      const framed = framedRef.current
      applyLimits(boundsRef.current, framed ?? undefined)
      controls.minZoom = Math.min(controls.minZoom, from.zoom)
      controls.maxZoom = Math.max(controls.maxZoom, from.zoom)

      begin(controls, {
        from,
        to,
        framed,
        cube,
        arrive: (move) => {
          camera.up.copy(upright)
          controls.updateCameraUp()
          void controls.setLookAt(
            position.x,
            position.y,
            position.z,
            target.x,
            target.y,
            target.z,
            false,
          )
          if (projection === 'orthographic') void controls.zoomTo(zoom, false)
          controls.update(0)
          land(move)
          cube.onLand?.()
        },
        // Each step set the up to the picture's, which mid-turn is no axis to
        // orbit about under a constrained orbit.
        abandon: () => {
          if (controls.freeOrbit) return
          const at = controls.getPosition(new Vector3())
          const view = at.clone().sub(controls.getTarget(new Vector3())).normalize()
          camera.up.copy(Math.abs(view.dot(cube.axis)) < 0.99 ? cube.axis : upright)
          controls.updateCameraUp()
          void controls.setPosition(at.x, at.y, at.z, false)
          controls.update(0)
        },
      })
    },
    [applyLimits, begin, camera, drop, land, measure, projection, size],
  )

  /**
   * Steps an eased move, a pose a frame, until it lands.
   *
   * Each step leaves the controls exactly where it put them, so finding them
   * anywhere else means something else has the camera — a drag, the wheel, a
   * touch, a double click — and the move lets it go where it is rather than
   * pulling it back.
   */
  useFrame((_, delta) => {
    const move = moveRef.current
    const controls = controlsRef.current
    if (!move || !controls) return

    const tolerance = boundsRef.current.radius * MOVE_TOLERANCE
    if (
      controls.getPosition(scratchPosition).distanceTo(move.left.position) > tolerance ||
      controls.getTarget(scratchTarget).distanceTo(move.left.target) > tolerance ||
      Math.abs(camera.zoom - move.left.zoom) > move.left.zoom * MOVE_TOLERANCE
    ) {
      move.abandon?.()
      land(move)
      return
    }

    // Demand rendering reports the whole idle period before it in the first
    // frame's delta, so that frame counts none.
    move.elapsed += move.started ? delta : 0
    move.started = true
    const progress = Math.min(1, move.elapsed / FRAME_MOVE_SECONDS)
    if (progress === 1) {
      move.arrive(move)
      return
    }

    // A cube turn moves a fraction of the remaining distance each frame.
    // A new destination can steer it right away, without easing up from zero again.
    const blend = move.cube ? 1 - CUBE_TURN_REMAINDER ** progress : ease(progress)
    placeCamera(controls, poseBetween(move.from, move.to, blend, scratchPose))
    controls.getPosition(move.left.position)
    controls.getTarget(move.left.target)
    move.left.zoom = camera.zoom
    invalidate()
  })

  const fitContent = useCallback(() => {
    const controls = controlsRef.current
    if (!controls) return false
    const target = controls.getTarget(new Vector3())
    return frame(currentViewDirection(camera, target, new Vector3()), true)
  }, [camera, frame])

  /**
   * The opening pose, and the way back to it.
   *
   * It squares the up vector, which Fit deliberately does not: Fit keeps the
   * orientation it was given, and a reset is a request for the standard one.
   * `CAD_CAMERA_UP` rather than {@link squaredUp} because a start direction is
   * a three-quarter view rather than an axis, so there is no square roll to
   * pick — Z-up is the orientation the part data is authored in, and the
   * frame's own look-at is what turns it into a roll.
   *
   * Without this a roll had no way back. The up vector is re-derived from the
   * view on every controls update, which makes it path-dependent, so any pose
   * the camera passed through on the way here is still in it. Reset is where
   * that history is meant to end, and the legacy viewer squares it here for
   * the same reason (`three-object.tsx` `resetCameraPose`).
   */
  const resetContent = useCallback(() => {
    const bounds = measure()
    const start = startPosition(projection, size, bounds).sub(bounds.center)
    return frame(start, true, CAD_CAMERA_UP)
  }, [frame, measure, projection, size])

  /**
   * Orbit about this from now on.
   *
   * Called with a point on the part, from the raycast the pick already ran.
   * `retargetPose` decides where the camera and the target go.
   *
   * The transition flag is passed, but the move arrives immediately: these
   * controls run at `DEFAULT_SMOOTH_TIME` (0.001), which settles a transition
   * inside a single frame at any frame rate this renders at. The flag is kept
   * because it is what the call means and because it would ease if the damping
   * were ever raised — not because anything eases today. `showOrbitTarget` is
   * what makes the pivot moving visible; a move this fast cannot say it itself.
   *
   * It does not re-frame and it does not square the roll. Somebody asking to
   * orbit about a corner is not asking to be shown the whole part again, and
   * Fit is one gesture away on the middle button if they were.
   */
  const retarget = useCallback(
    (point: VectorLike) => {
      const controls = controlsRef.current
      if (!controls) return

      drop()
      /*
       * `getPosition`, not `camera.position`. Both accessors return the
       * controls' *end* value, so the pair describes one pose; `camera.position`
       * is where the camera has got to so far, and pairing that with an end
       * target subtracts two halves of different poses. In any frame where an
       * earlier `setLookAt` has not finished settling, the offset
       * `retargetPose` is asked to preserve is wrong by whatever is left of
       * that move, and the view shifts instead of holding the angle and
       * distance it had. At `DEFAULT_SMOOTH_TIME` that is a one-frame window
       * rather than the length of an animation, which makes it rare and not
       * less wrong.
       */
      const pose = retargetPose(
        controls.getPosition(scratchPosition),
        controls.getTarget(scratchTarget),
        point,
      )
      void controls.setLookAt(
        pose.position.x,
        pose.position.y,
        pose.position.z,
        pose.target.x,
        pose.target.y,
        pose.target.z,
        true,
      )
      invalidate()
    },
    [drop, invalidate, scratchPosition, scratchTarget],
  )

  const cubeCamera = useMemo<CubeCamera>(
    () => ({
      turn,
      orbit: (dx, dy) => {
        drop()
        controlsRef.current?.orbitBy(dx, dy, Math.min(size.width, size.height))
        invalidate()
      },
      hold: () => {
        const controls = controlsRef.current
        // Off already is somebody else's, and theirs to turn back on.
        if (!controls?.enabled) return () => {}
        controls.enabled = false
        return () => {
          controls.enabled = true
        }
      },
    }),
    [drop, invalidate, size, turn],
  )

  /*
   * `null` rather than a function that does nothing, so the part can tell the
   * gesture is off and skip the work of moving the camera. The tap pairing runs
   * either way and the pick always fires — a paired click just arrives marked
   * `doubled` and re-aims nothing.
   */
  const retargetOn = useMemo(
    () => (retargetOnDoubleClick ? retarget : null),
    [retarget, retargetOnDoubleClick],
  )

  /**
   * Double **middle** click puts the part back in the middle.
   *
   * The way out of having zoomed into a corner and lost the rest of it — which
   * zooming to the cursor makes easy to do, so the two belong together. It
   * keeps the view direction and only re-frames, because it is "show me all of
   * this", not "start again".
   *
   * On the middle button, because the left one is spoken for: double left click
   * is "orbit about this from now on", which is where a viewer usually puts it
   * and where `retargetOnDoubleClick` now does. Assembled from `auxclick` by
   * hand, because `dblclick` fires for the primary button only, so there is no
   * middle-button double-click event to listen to.
   *
   * On the canvas rather than on the mesh: the gesture has to work on empty
   * space too, which is exactly where somebody reaches for it.
   */
  useEffect(() => {
    if (!recentreOnDoubleClick) return undefined

    const doubles = trackDoubleTaps()
    const recentre = (event: MouseEvent) => {
      if (readPointer(event).button !== 1) return

      // The end of a pan is not a request to re-frame. The middle button is
      // TRUCK, so *every* pan ends in an `auxclick` here — and two quick pans
      // that happen to be released within the slop of each other, panning out
      // and back being the obvious one, read as a double and threw away the
      // pan just made. The same guard the left button gets on the mesh.
      if (!isTap(event)) return

      if (doubles.isDouble(event)) fitContent()
    }

    domElement.addEventListener('auxclick', recentre)
    return () => domElement.removeEventListener('auxclick', recentre)
  }, [domElement, fitContent, isTap, recentreOnDoubleClick])

  useEffect(() => {
    setControls({
      // Answered by the outer proxy, which owns the store; see `Viewer`.
      setSection: () => {},
      fit: () => {
        fitContent()
      },
      reset: () => {
        resetContent()
      },
      setView: (view) => {
        frame(cadViewDirections[view], true, squaredUp(cadViewDirections[view], camera.up))
      },
      setViewDirection: (direction) => {
        frame(
          scratchView.set(direction.x, direction.y, direction.z),
          true,
          squaredUp(direction, camera.up),
        )
      },
      frameBox: (box, options) => {
        if (options?.direction !== undefined || options?.minShare !== undefined) {
          frameEased(box, options)
        } else {
          frameBounds(boundsFromBox(box))
        }
      },
    })
  }, [camera, fitContent, frame, frameBounds, frameEased, resetContent, scratchView, setControls])

  /*
   * Reframe when the projection changes: a perspective distance and an
   * orthographic frustum are not interchangeable.
   *
   * This resets the *view direction* too, back to that projection's
   * `START_DIRECTION`, and that is on purpose rather than an oversight — the
   * two start directions differ because the two cameras read a part
   * differently. Worth knowing: `Canvas key={projection}` rebuilds the whole
   * context, so a switch would arrive at the start position even if this effect
   * did nothing. Preserving the pose across the switch means carrying it out
   * through the teardown, which is a change worth making deliberately rather
   * than by making this effect cleverer.
   */
  useEffect(() => {
    if (initialFrameComplete.current) resetContent()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projection])

  /*
   * Keep the frustum matched to the viewport without moving the camera. The
   * limits go with it: under a perspective camera `fitDistance` depends on the
   * aspect, so a resize changes how far "all of it" is.
   *
   * The limits wait for the opening frame. Before it, `boundsRef` is
   * `defaultBounds()` — a unit sphere at the origin — and this effect runs on
   * mount, so a part sitting anywhere else was given a target boundary a few
   * millimetres wide around a point it does not contain. That moves the
   * controls, and a controls update re-derives the up vector, so the camera was
   * rolled before it had ever been framed. The frustum still tracks the
   * viewport throughout, which is what stops a degenerate aspect.
   */
  useEffect(() => {
    applyProjection(camera, size, boundsRef.current, DEFAULT_FIT_MARGIN)
    if (initialFrameComplete.current) applyLimits(boundsRef.current, framedRef.current ?? undefined)
    invalidate()
  }, [applyLimits, camera, invalidate, size])

  /**
   * The light rig turns with the camera, so a part is lit the same way from
   * every angle.
   *
   * Fixed to the world, the lighting is physically honest and practically
   * useless: a face that starts in shadow stays in shadow however the view is
   * orbited, so the only way to see it is to guess which way to turn the part
   * that is not turning.
   */
  useFrame(() => {
    const lights = lightsRef.current
    if (lights && !lights.quaternion.equals(camera.quaternion)) {
      lights.quaternion.copy(camera.quaternion)
      invalidate()
    }
  })

  // A Suspense-loaded mesh does not exist during the first effect, so the
  // opening frame waits for something to actually be in the scene.
  useFrame(() => {
    if (!initialFrameComplete.current && contentRef.current?.children.length) {
      initialFrameComplete.current = resetContent()
    }
  })

  return (
    <ViewerTapProvider value={isTap}>
      <ViewerRetargetContext.Provider value={retargetOn}>
        <group ref={lightsRef}>
          <ambientLight color={theme.ambient} intensity={theme.ambientIntensity} />
          <hemisphereLight
            args={[theme.hemisphereSky, theme.hemisphereGround, theme.hemisphereIntensity]}
          />
        </group>
        <CubeCameraContext.Provider value={cubeCamera}>
          <group ref={contentRef}>{children}</group>
        </CubeCameraContext.Provider>
        <CadCameraControls
          controlsRef={controlsRef}
          scheme={scheme}
          freeOrbit={freeOrbit}
          zoomTo={zoomTo}
        />
        {/* After the controls, so its effect finds `controlsRef` filled. */}
        {showOrbitTarget ? <TargetMarker controlsRef={controlsRef} /> : null}
      </ViewerRetargetContext.Provider>
    </ViewerTapProvider>
  )
}

/**
 * `<Viewer>`'s props. The frame's — `className`, `style` and `webglUnavailable`
 * on the web; `style`, `accessibilityLabel` and `accessibilityHint` on React
 * Native — are each platform's own.
 */
export interface ViewerProps extends ViewerFrameProps {
  children?: ReactNode
  /**
   * **Orthographic by default.** It is what a machinist reads a part in:
   * parallel edges stay parallel, so a wall that looks square is square, and
   * two features the same size measure the same size wherever they sit.
   *
   * Perspective is the better answer for reading a deep pocket *as* depth, and
   * is one prop away.
   */
  projection?: Projection
  /**
   * `toolpath` — left-drag orbits, right-drag pans. `fusion` — middle-drag and
   * two-finger scroll pan, shift makes them orbit, pinch zooms; it matches
   * Fusion 360, which is what most users have open in the other window.
   */
  controls?: ControlScheme
  /** Orbit past the poles instead of stopping there. On by default. */
  freeOrbit?: boolean
  /**
   * What the wheel zooms toward: the pointer, or the middle of the view.
   *
   * `cursor` by default, which is what Fusion does and what most people reach
   * for. It is a preference rather than a right answer — on a trackpad it can
   * walk the model off screen.
   */
  zoomTo?: 'cursor' | 'centre'
  /**
   * Whether a double **middle** click re-frames the part. On by default — it is
   * the way back from having zoomed into a corner, which zooming to the cursor
   * makes easy to do.
   */
  recentreOnDoubleClick?: boolean
  /**
   * Whether a double **left** click on the part orbits about what was clicked
   * from then on. On by default.
   *
   * The clicked point moves to the middle of the view at the same size and
   * angle, and stays the pivot until something else moves it. It is how you get
   * from "the whole part" to "this corner" without losing the ability to turn
   * what you are looking at — and under an orthographic camera it is the only
   * gesture that re-aims the pivot at all, because the wheel there scales a
   * frustum rather than travelling toward anything.
   *
   * The move is immediate rather than eased: the damping these controls ship
   * with settles a transition inside one frame. Turn on {@link showOrbitTarget}
   * if the pivot moving needs to be visible.
   *
   * The click is still a click. Its pick arrives with `doubled: true` on it, so
   * an app that wants a double click to mean something of its own can say so,
   * and one that would rather a double click left the selection alone can
   * ignore it. What the viewport claims is the *view*, not the pick.
   */
  retargetOnDoubleClick?: boolean
  /**
   * Whether to show two small circles at the orbit target — the point the view
   * turns and zooms about. **Off by default.**
   *
   * They are up while a gesture is running and flash when the pivot moves on
   * its own: a cursor zoom walking it, a double click re-aiming it, a Fit
   * putting it back. Then they fade. It answers "why did the part swing that
   * way", which nothing else on screen does, and it is what makes a wheel that
   * has carried the pivot off the part legible while it is happening rather
   * than after.
   *
   * Off by default because it is an aid rather than furniture: a viewer that
   * grew a dot in the middle of every screenshot would be a surprise to anybody
   * already rendering with this.
   */
  showOrbitTarget?: boolean
  /** Lighting and background. The part's own colours are tuned against this rig. */
  theme?: Partial<ViewerTheme>
  /**
   * A click that hit nothing in the scene — not the part, not an arrow, not a
   * section handle. The usual meaning is "put the selection down".
   */
  onPointerMissed?: () => void
}

export const Viewer = forwardRef<ViewerHandle, ViewerProps>(function Viewer(
  {
    children,
    projection = 'orthographic',
    controls = 'toolpath',
    freeOrbit = true,
    zoomTo = 'cursor',
    recentreOnDoubleClick = true,
    retargetOnDoubleClick = true,
    showOrbitTarget = false,
    theme,
    onPointerMissed,
    ...frame
  },
  ref,
) {
  const actionsRef = useRef<ViewerControls | null>(null)
  const resolved = useMemo(() => resolveTheme(theme), [theme])
  const sectionStore = useMemo(() => createSectionStore(), [])
  const proxy = useMemo<ViewerControls>(
    () => ({
      fit: () => actionsRef.current?.fit(),
      reset: () => actionsRef.current?.reset(),
      setView: (view: ViewerView) => actionsRef.current?.setView(view),
      setViewDirection: (direction) => actionsRef.current?.setViewDirection(direction),
      frameBox: (box, options) => actionsRef.current?.frameBox(box, options),
      // Straight to the store rather than through the scene: the store lives
      // here, so this works before the scene has mounted and after it is gone.
      setSection: (options) => sectionStore.set(options),
    }),
    [sectionStore],
  )
  useImperativeHandle(ref, () => proxy, [proxy])
  const setControls = useCallback((next: ViewerControls) => {
    actionsRef.current = next
  }, [])

  return (
    <ViewerControlsContext.Provider value={proxy}>
      <SectionStoreContext.Provider value={sectionStore}>
        <ViewerFrame
          {...frame}
          canvas={canvasSettings(projection)}
          labels={resolved.labels}
          onPointerMissed={onPointerMissed}
        >
          <ViewerScene
            setControls={setControls}
            projection={projection}
            scheme={controls}
            freeOrbit={freeOrbit}
            zoomTo={zoomTo}
            recentreOnDoubleClick={recentreOnDoubleClick}
            retargetOnDoubleClick={retargetOnDoubleClick}
            showOrbitTarget={showOrbitTarget}
            theme={resolved}
          >
            {children}
          </ViewerScene>
        </ViewerFrame>
      </SectionStoreContext.Provider>
    </ViewerControlsContext.Provider>
  )
})

/**
 * What every `<Viewer>` asks of its canvas, for whichever frame draws it.
 *
 * `stencil` is off by default in three, and the section cap is a stencil
 * trick — without it the cut still happens and the part just looks hollow.
 * WebGL and expo-gl contexts both have a stencil buffer, so the cap is drawn
 * on every platform.
 * `localClippingEnabled` is what lets a material carry its own clipping plane
 * rather than the whole scene sharing one.
 */
const canvasSettings = (projection: Projection): CanvasSettings => ({
  projection,
  camera: { fov: PERSPECTIVE_FOV, up: [0, 0, 1], position: [1, -1, 1] },
  gl: { antialias: true, alpha: true, stencil: true, localClippingEnabled: true },
  frameloop: 'demand',
})

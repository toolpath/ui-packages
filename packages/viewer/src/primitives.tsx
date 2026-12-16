// drei's modules one by one, not its root: on React Native the root loads every module drei has.
import { GizmoHelper } from '@react-three/drei/core/GizmoHelper.js'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BoxGeometry, type Camera, EdgesGeometry, type Group, Quaternion, Vector3 } from 'three'
import { useContentBox } from './content-box.js'
import { CubeLabel } from './cube-label.js'
import { useCubePress } from './cube-press.js'
import { EXCLUDE_FROM_FRAME } from './render/camera.js'
import { gridFor } from './render/grid.js'
import { type ViewerTheme, resolveTheme } from './render/theme.js'
import {
  VIEW_CUBE_HALF_PX,
  VIEW_CUBE_MARGIN,
  VIEW_NAMES,
  type ViewName,
  cubeZones,
  nearestView,
  regionGeometry,
  sameRoll,
  squaredUp,
  viewVector,
} from './render/view-cube.js'
import { useCubeCamera } from './viewer.js'

const FURNITURE = { [EXCLUDE_FROM_FRAME]: true }

export interface GridProps {
  /** Cell size in millimetres. Sized from the scene when omitted. */
  step?: number
  extent?: number
  color?: string | number
  opacity?: number
}

/**
 * A ground grid on the part's base plane, sized to the part.
 *
 * Measured from whatever else is in the scene rather than given a fixed size:
 * the Engine emits millimetres but says nothing about scale, and a grid of
 * fixed cells is either invisible on a 900 mm plate or a solid wash under a
 * 12 mm insert.
 */
export const Grid = ({ step, extent, color, opacity = 0.35 }: GridProps) => {
  const theme = resolveTheme()
  // Live: the part may turn under it, and the grid stays on its base plane.
  const box = useContentBox({ live: true })

  // `null` until the scene has been measured: `useContentBox` hands back an
  // empty box on the first frame, and a grid sized from one is built at
  // infinity — three.js logs "Computed radius is NaN" for it.
  const geometry = useMemo(() => gridFor(box, { step, extent }), [box, extent, step])

  useEffect(() => () => geometry?.dispose(), [geometry])

  if (!geometry) return null

  return (
    <lineSegments geometry={geometry} renderOrder={-1} raycast={() => null} userData={FURNITURE}>
      <lineBasicMaterial color={color ?? theme.cubeEdge} transparent opacity={opacity} />
    </lineSegments>
  )
}

export interface AxesProps {
  size?: number
}

export const Axes = ({ size = 25 }: AxesProps) => (
  <axesHelper args={[size]} userData={FURNITURE} raycast={() => null} />
)

export interface ViewCubeProps {
  alignment?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  margin?: [number, number]
  /** The cube's size, as a share of its default: `0.6` for a small viewer. */
  scale?: number
  theme?: Partial<ViewerTheme>
  /**
   * Called with the view the cube was clicked for, once the camera gets there;
   * not if something else takes the camera on the way.
   */
  onViewChange?: (view: ViewName) => void
  /**
   * A drag on the cube orbits the part, and one let go near a standard view
   * squares onto it. On by default.
   */
  dragToOrbit?: boolean
}

/** How near a standard view a drag on the cube must be let go to square onto it, degrees. */
const SNAP_DEGREES = 12

/** How strong the cube's twelve edges are drawn. */
const EDGE_OPACITY = 0.6

/**
 * The orientation cube, in the corner of the viewport.
 *
 * Twenty-six views rather than six: the strips along a face's sides and the
 * squares at its corners are the edge and corner views, which is how you reach
 * an isometric without dragging for it. A drei `GizmoViewport` gives three
 * labelled axes and no views at all.
 */
export const ViewCube = ({
  alignment = 'top-right',
  margin = VIEW_CUBE_MARGIN,
  scale = 1,
  theme,
  onViewChange,
  dragToOrbit = true,
}: ViewCubeProps) => {
  const resolved = useMemo(() => resolveTheme(theme), [theme])
  // The part's camera: inside the gizmo, fiber's own camera is the gizmo's.
  const camera = useThree((state) => state.camera)

  return (
    <GizmoHelper alignment={alignment} margin={margin}>
      <Cube
        scale={scale}
        theme={resolved}
        camera={camera}
        dragToOrbit={dragToOrbit}
        onViewChange={onViewChange}
      />
    </GizmoHelper>
  )
}

const Cube = ({
  scale,
  theme,
  camera,
  dragToOrbit,
  onViewChange,
}: {
  scale: number
  theme: ViewerTheme
  camera: Camera
  dragToOrbit: boolean
  onViewChange?: ((view: ViewName) => void) | undefined
}) => {
  const cubeCamera = useCubeCamera()
  const invalidate = useThree((state) => state.invalidate)
  const events = useThree((state) => state.events)
  const domElement = useThree((state) => state.gl.domElement)
  const group = useRef<Group>(null)
  const pointerInside = useRef(false)
  const orientation = useMemo(() => new Quaternion(), [])
  const [hovered, setHovered] = useState<ViewName | null>(null)
  useEffect(() => {
    const leave = () => {
      pointerInside.current = false
    }
    domElement.addEventListener('pointerleave', leave)
    return () => domElement.removeEventListener('pointerleave', leave)
  }, [domElement])
  useFrame(() => {
    if (orientation.equals(camera.quaternion)) return
    orientation.copy(camera.quaternion)
    if (!pointerInside.current) return
    // GizmoHelper has just synchronized the cube to the camera. Raycast its
    // new world transform against the last pointer position, even if it stayed still.
    group.current?.updateWorldMatrix(true, true)
    events.update?.()
  })
  const press = useCubePress(
    dragToOrbit
      ? {
          move: (dx, dy) => cubeCamera.orbit(dx, dy),
          // Let go near a standard view, it squares onto it, keeping the zoom.
          end: () => {
            // The drag may end anywhere, with no move to say the pointer has left.
            setHovered(null)
            const direction = new Vector3(0, 0, 1).applyQuaternion(camera.quaternion)
            const view = nearestView(direction, SNAP_DEGREES)
            if (!view) return
            const up = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
            const to = viewVector(view)
            // The camera's own up where it draws the same picture: under a
            // constrained orbit it is the axis the next drag turns about.
            cubeCamera.turn({
              direction: to,
              up: sameRoll(to, squaredUp(to, up), camera.up),
              fit: false,
            })
          },
        }
      : undefined,
  )

  const regions = useMemo(
    () => VIEW_NAMES.map((name) => ({ name, geometry: regionGeometry(name) })),
    [],
  )
  // A face's name is set across the whole face, as a cube with no chamfer has it.
  const faces = useMemo(() => cubeZones(1).filter((zone) => zone.kind === 'face'), [])
  const outline = useMemo(() => {
    const box = new BoxGeometry(2, 2, 2)
    const edges = new EdgesGeometry(box)
    box.dispose()
    return edges
  }, [])

  useEffect(
    () => () => {
      for (const region of regions) region.geometry.dispose()
      outline.dispose()
    },
    [outline, regions],
  )

  // A demand canvas draws nothing it is not asked to.
  useEffect(() => invalidate(), [hovered, invalidate])

  const choose = (view: ViewName) =>
    cubeCamera.turn({
      direction: viewVector(view),
      fit: true,
      onLand: () => onViewChange?.(view),
    })

  return (
    <group
      ref={group}
      scale={VIEW_CUBE_HALF_PX * scale}
      onClick={(event) => event.stopPropagation()}
    >
      {regions.map(({ name, geometry }) => (
        <mesh
          key={name}
          name={name}
          geometry={geometry}
          {...press.handlers}
          onPointerDown={(event) => press.handlers.onPointerDown(event, () => choose(name))}
          onPointerMove={(event) => {
            event.stopPropagation()
            pointerInside.current = true
            press.handlers.onPointerMove(event)
            setHovered(name)
          }}
          onPointerOut={() => setHovered((current) => (current === name ? null : current))}
        >
          <meshLambertMaterial
            color={hovered === name ? theme.cubeHover : theme.cube}
            polygonOffset
            polygonOffsetFactor={1}
            polygonOffsetUnits={1}
          />
        </mesh>
      ))}
      {faces.map((zone) => (
        <CubeLabel key={`${zone.name}-label`} zone={zone} theme={theme} />
      ))}
      <lineSegments geometry={outline} raycast={() => null}>
        <lineBasicMaterial color={theme.cubeEdge} transparent opacity={EDGE_OPACITY} />
      </lineSegments>
      <ambientLight intensity={2.4} />
      <directionalLight position={[viewVector('top-front-right').x, 1, 2]} intensity={0.9} />
    </group>
  )
}

import { Matrix4, ShapeGeometry, Vector3 } from 'three'
import { type Font, type FontData, FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { CUBE_LABEL_LIFT, CUBE_LABEL_WIDTH, type CubeZone } from './view-cube.js'
import glyphs from './view-cube-glyphs.json'

let font: Font | null = null
let widestName = 1

/** The cube's font, parsed once, and the width of its widest name, which every name is set by. */
const viewCubeFont = (): { font: Font; widestName: number } => {
  if (!font) {
    font = new FontLoader().parse(glyphs as unknown as FontData)
    const widest = new ShapeGeometry(font.generateShapes('BOTTOM', 1))
    widest.computeBoundingBox()
    const box = widest.boundingBox
    widestName = box ? Math.max(1e-6, box.max.x - box.min.x) : 1
    widest.dispose()
  }
  return { font, widestName }
}

/**
 * A face's name as flat glyph geometry lying on the face, for a renderer with
 * no 2D canvas to draw a texture with: React Native's.
 *
 * Laid in the face's own basis — the same one `labelGeometry` maps the web
 * texture onto — so it reads the right way up for the camera pose a click on
 * that face chooses.
 */
export const glyphLabelGeometry = (zone: CubeZone): ShapeGeometry => {
  const { font: face, widestName: widest } = viewCubeFont()
  const shape = new ShapeGeometry(face.generateShapes(zone.name.toUpperCase(), 1))
  shape.center()

  const [first, second, , fourth] = zone.polygon
  const normal = new Vector3(zone.direction.x, zone.direction.y, zone.direction.z)
  if (first && second && fourth) {
    const origin = new Vector3(first.x, first.y, first.z)
    const right = new Vector3(second.x, second.y, second.z).sub(origin)
    const size = (CUBE_LABEL_WIDTH * right.length()) / widest
    shape.scale(size, size, 1)
    right.normalize()
    const up = new Vector3(fourth.x, fourth.y, fourth.z).sub(origin).normalize()
    // A face's polygon is centred on its outward normal at the cube's surface.
    const centre = normal.clone().multiplyScalar(1 + CUBE_LABEL_LIFT)
    shape.applyMatrix4(new Matrix4().makeBasis(right, up, normal).setPosition(centre))
  }
  return shape
}

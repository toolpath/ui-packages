import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import * as icons from '../src'
import { DrillIcon, IconContext, TapIcon } from '../src'
import * as ssr from '../src/ssr'

const iconNames = (entry: object) => Object.keys(entry).filter((key) => /^[A-Z]\w*Icon$/.test(key))
const NAMES = iconNames(icons).sort()

describe('the icons', () => {
  it('are the same set from both entries', () => {
    expect(NAMES).toHaveLength(28)
    expect(iconNames(ssr).sort()).toEqual(NAMES)
  })

  it.each(NAMES)('%s draws a 1em icon in the text colour', (name) => {
    const Icon = icons[name as keyof typeof icons] as icons.Icon
    const svg = renderToStaticMarkup(<Icon />)
    expect(svg).toMatch(
      /^<svg [^>]*width="1em" height="1em" fill="currentColor" viewBox="0 0 16 16"/,
    )
    expect(svg).toMatch(/<path /)
    expect(svg).not.toMatch(/<(circle|g|line|rect)[ >]|stroke/)
    expect(Icon.displayName).toBe(name)
  })

  it('takes size, colour, mirroring, alt text and any svg prop', () => {
    const svg = renderToStaticMarkup(
      <DrillIcon size={24} color="red" mirrored alt="Drill" className="tool" data-kind="drill" />,
    )
    expect(svg).toContain('width="24" height="24" fill="red"')
    expect(svg).toContain('transform="scale(-1, 1)"')
    expect(svg).toContain('<title>Drill</title>')
    expect(svg).toContain('class="tool"')
    expect(svg).toContain('data-kind="drill"')
  })

  it('reads its defaults from IconContext, and its own props win', () => {
    const svg = renderToStaticMarkup(
      <IconContext value={{ size: 32, color: 'blue', mirrored: true }}>
        <TapIcon />
        <TapIcon color="green" />
      </IconContext>,
    )
    expect(svg.match(/width="32"/g)).toHaveLength(2)
    expect(svg).toContain('fill="blue"')
    expect(svg).toContain('fill="green"')
    expect(svg).toContain('transform="scale(-1, 1)"')
  })

  it('from /ssr, ignores IconContext', () => {
    const svg = renderToStaticMarkup(
      <IconContext value={{ size: 32 }}>
        <ssr.TapIcon />
      </IconContext>,
    )
    expect(svg).toContain('width="1em"')
  })
})

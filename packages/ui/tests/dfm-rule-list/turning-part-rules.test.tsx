import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { makeRule, serializeRuleSet, type Rule } from '@toolpath/rules'
import { MILLING_RULES, TURNING_RULES } from '@toolpath/dfm'
import { RulesEditor, type RulesEditorTarget } from '../../src'
import { checkTurnedPart, turnedStretches, type DfmCheck, type TurnedStretch } from '@toolpath/dfm'

const TARGETS: ReadonlyArray<RulesEditorTarget> = [
  { key: 'feature', label: 'Features', vocabulary: TURNING_RULES },
]

interface FakeRules {
  rules: readonly Rule[]
  onChange: Mock<(rules: Array<Rule>) => void>
}

const fakeRules = (rules: readonly Rule[]): FakeRules => ({
  rules,
  onChange: vi.fn<(rules: Array<Rule>) => void>(),
})

const grooveRule = (): Rule => makeRule(TURNING_RULES, 'groove', 'grooveWidth', 'mm')

/** A turned part with one OD groove, cut from the +Z end only. */
const stretches: TurnedStretch[] = turnedStretches([
  {
    featureTag: 'G1',
    featureType: 'od_groove',
    approach: 'PlusZ',
    regionIdxs: [4],
    datasheet: { rMin: 8, rMax: 10, facts: { kind: 'OdGroove', width: 1.2, depth: 2 } },
  },
])

const renderList = (
  rules: FakeRules,
  check: DfmCheck | null = null,
  part: { onInspect?: () => void; onHover?: () => void; selected?: string | null } = {},
) =>
  render(
    <RulesEditor
      rules={rules.rules}
      onChange={rules.onChange}
      targets={TARGETS}
      part={{
        check,
        features: check ? stretches : null,
        sheets: check ? {} : null,
        selected: null,
        selectedGroup: null,
        onInspect: vi.fn(),
        onHover: vi.fn(),
        ...part,
      }}
      fileActions
      units="mm"
    />,
  )

describe('RulesEditor with a part, in turning rules', () => {
  it('offers turning subjects to a new rule, and no milling ones', async () => {
    renderList(fakeRules([]))
    fireEvent.click(screen.getByRole('button', { name: 'New rule' }))
    const menu = await screen.findByRole('menu')
    expect(within(menu).getByRole('menuitem', { name: 'Grooves' })).toBeInTheDocument()
    expect(within(menu).queryByRole('menuitem', { name: 'Pockets' })).toBeNull()
  })

  it('makes a new rule in the turning vocabulary', async () => {
    const rules = fakeRules([])
    renderList(rules)
    fireEvent.click(screen.getByRole('button', { name: 'New rule' }))
    const menu = await screen.findByRole('menu')
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Grooves' }))
    expect(rules.onChange).toHaveBeenCalledWith([
      expect.objectContaining({ subject: 'groove', metric: 'present' }),
    ])
  })

  it('writes a rule as its turning sentence', () => {
    renderList(fakeRules([grooveRule()]))
    expect(screen.getByRole('button', { name: 'Features: Grooves' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Measure: groove width' })).toBeInTheDocument()
  })

  it('names a broken stretch by its turned type and the end it is cut from', () => {
    const rule = grooveRule()
    renderList(fakeRules([rule]), checkTurnedPart(stretches, [rule]))
    fireEvent.click(screen.getByRole('button', { name: /1 required feature breaks it/ }))
    const row = screen.getByRole('button', { name: /OD groove/ })
    expect(row).toHaveTextContent('OD groove')
    expect(row).toHaveTextContent('from the +Z end')
    expect(row).toHaveTextContent('1.2 mm')
  })

  describe('with the part’s features opened', () => {
    const open = (part: Parameters<typeof renderList>[2] = {}) => {
      const rule = grooveRule()
      const onInspect = vi.fn()
      const onHover = vi.fn()
      renderList(fakeRules([rule]), checkTurnedPart(stretches, [rule]), {
        onInspect,
        onHover,
        ...part,
      })
      fireEvent.click(screen.getByRole('button', { name: /1 required feature breaks it/ }))
      return { onInspect, onHover, row: screen.getByRole('button', { name: /OD groove/ }) }
    }

    it('inspects a feature when its row is clicked, and marks the one chosen', () => {
      const { onInspect, row } = open()
      expect(row).toHaveAttribute('aria-pressed', 'false')
      fireEvent.click(row)
      expect(onInspect).toHaveBeenCalledOnce()
      const [tag] = onInspect.mock.calls[0] as [string]
      cleanup()
      expect(open({ selected: tag }).row).toHaveAttribute('aria-pressed', 'true')
    })

    it('points at a feature while the pointer is on its row, and lets go after', () => {
      const { onHover, row } = open()
      fireEvent.pointerEnter(row)
      expect(onHover).toHaveBeenLastCalledWith(expect.any(String))
      fireEvent.pointerLeave(row)
      expect(onHover).toHaveBeenLastCalledWith(null)
    })

    it('walks the rules and their features by the arrow keys, from the colour', () => {
      const { onInspect } = open()
      const swatch = screen.getByRole('button', { name: 'Change colour' })
      swatch.focus()
      // Right on an open rule steps into its features, and left comes back to it.
      fireEvent.keyDown(swatch, { key: 'ArrowRight' })
      const row = screen.getByRole('button', { name: /OD groove/ })
      expect(row).toHaveFocus()
      fireEvent.keyDown(row, { key: 'ArrowLeft' })
      expect(swatch).toHaveFocus()
      // Down reaches the feature, which a followed row chooses as it is reached.
      fireEvent.keyDown(swatch, { key: 'ArrowDown' })
      expect(row).toHaveFocus()
      expect(onInspect).toHaveBeenCalledOnce()
    })

    it('opens a rule with Right on its colour, and shuts it with Left', () => {
      const rule = grooveRule()
      renderList(fakeRules([rule]), checkTurnedPart(stretches, [rule]))
      const swatch = screen.getByRole('button', { name: 'Change colour' })
      swatch.focus()
      expect(screen.queryByRole('button', { name: /OD groove/ })).toBeNull()
      fireEvent.keyDown(swatch, { key: 'ArrowRight' })
      expect(screen.getByRole('button', { name: /OD groove/ })).toBeInTheDocument()
      fireEvent.keyDown(swatch, { key: 'ArrowLeft' })
      expect(screen.queryByRole('button', { name: /OD groove/ })).toBeNull()
    })

    it('opens a rule from a click anywhere on its row but its own controls', () => {
      const rule = grooveRule()
      renderList(fakeRules([rule]), checkTurnedPart(stretches, [rule]))
      fireEvent.click(
        screen.getByRole('button', { name: 'Remove rule' }).closest('li')!.firstElementChild!,
      )
      expect(screen.getByRole('button', { name: /OD groove/ })).toBeInTheDocument()
    })
  })

  describe('Export', () => {
    const { createObjectURL, revokeObjectURL } = URL
    beforeEach(() => {
      URL.createObjectURL = vi.fn(() => 'blob:rules')
      URL.revokeObjectURL = vi.fn()
    })
    afterEach(() => {
      URL.createObjectURL = createObjectURL
      URL.revokeObjectURL = revokeObjectURL
      vi.restoreAllMocks()
    })

    it('downloads the rules as dfm-turning-rules.json, saying they are turning rules', async () => {
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
      const rules = fakeRules([grooveRule()])
      renderList(rules)

      fireEvent.click(screen.getByRole('button', { name: /Export/ }))

      expect(click.mock.contexts[0]).toMatchObject({ download: 'dfm-turning-rules.json' })
      const blob = vi.mocked(URL.createObjectURL).mock.calls[0]?.[0] as Blob
      expect(await blob.text()).toBe(
        serializeRuleSet(rules.rules, { process: TURNING_RULES.process }),
      )
    })
  })

  it('refuses a milling rule set on import', async () => {
    const rules = fakeRules([grooveRule()])
    renderList(rules)
    const file = new File(
      [serializeRuleSet([makeRule(MILLING_RULES, 'hole', 'ld', 'mm')], { process: 'milling' })],
      'rules.json',
      {
        type: 'application/json',
      },
    )
    fireEvent.change(screen.getByLabelText('Rule set file'), { target: { files: [file] } })
    expect(await screen.findByRole('status')).toHaveTextContent(
      'This is a milling rule set, and this editor does not take milling rules.',
    )
    expect(rules.onChange).not.toHaveBeenCalled()
  })
})

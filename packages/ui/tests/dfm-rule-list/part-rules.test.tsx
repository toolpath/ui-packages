import { makeRule, serializeRuleSet, type Rule } from '@toolpath/rules'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { RulesEditor, type RulesEditorTarget } from '../../src'
import { MILLING_RULES, PRESENCE_METRIC, QUICK_SUBJECTS, type DfmCheck } from '@toolpath/dfm'

const aRule = (): Rule =>
  makeRule(MILLING_RULES, QUICK_SUBJECTS[0] ?? 'any', PRESENCE_METRIC.key, 'mm')

const TARGETS: ReadonlyArray<RulesEditorTarget> = [
  { key: 'feature', label: 'Features', vocabulary: MILLING_RULES },
]

interface FakeRules {
  rules: readonly Rule[]
  onChange: Mock<(rules: Array<Rule>) => void>
}

const fakeRules = (rules: readonly Rule[]): FakeRules => ({
  rules,
  onChange: vi.fn<(rules: Array<Rule>) => void>(),
})

const NO_PART = {
  check: null,
  features: null,
  sheets: null,
  selected: null,
  selectedGroup: null,
  onInspect: vi.fn(),
  onHover: vi.fn(),
}

const renderList = (rules: FakeRules, actions?: ReactNode) =>
  render(
    <RulesEditor
      rules={rules.rules}
      onChange={rules.onChange}
      targets={TARGETS}
      part={NO_PART}
      fileActions
      actions={actions}
      units="mm"
    />,
  )

const chooseFile = (contents: string): void => {
  const file = new File([contents], 'rules.json', { type: 'application/json' })
  fireEvent.change(screen.getByLabelText('Rule set file'), { target: { files: [file] } })
}

describe('RulesEditor with a part', () => {
  it('shows the rules it is given, and no others', () => {
    renderList(fakeRules([aRule(), aRule()]))
    expect(screen.getAllByRole('button', { name: /^Features:/ })).toHaveLength(2)
  })

  it('shows no rules when given none: it ships no defaults', () => {
    renderList(fakeRules([]))
    expect(screen.queryByRole('button', { name: /^Features:/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'New rule' })).toBeInTheDocument()
  })

  it('refuses a comma in a value, rather than reading 1,000 as 1', () => {
    const rules = fakeRules([
      makeRule(MILLING_RULES, QUICK_SUBJECTS[0] ?? 'any', 'depthBelowTop', 'mm'),
    ])
    renderList(rules)
    const value = screen.getByLabelText('Value')

    fireEvent.change(value, { target: { value: '1,000' } })

    expect(value).toHaveAttribute('aria-invalid', 'true')
    expect(rules.onChange).not.toHaveBeenCalled()
  })
})

describe('RulesEditor with a part: dimming', () => {
  const check = (byRule: DfmCheck['byRule']): DfmCheck => ({
    hitsByTag: new Map(),
    required: new Set(),
    byRule,
    paintedFaces: new Map(),
    paintedWhole: new Map(),
  })
  const rowOf = (index: number) =>
    screen.getAllByRole('button', { name: /^Features:/ })[index]!.closest('li')!

  it('dims the rules nothing breaks, and not one broken only by readings a plan can do without', () => {
    const [broken, others, nothing] = [aRule(), aRule(), aRule()]
    render(
      <RulesEditor
        rules={[broken!, others!, nothing!]}
        onChange={vi.fn()}
        targets={TARGETS}
        part={{
          ...NO_PART,
          check: check([
            { rule: broken!, tags: ['f1'], otherTags: [] },
            { rule: others!, tags: [], otherTags: ['f2'] },
          ]),
        }}
        units="mm"
      />,
    )
    // In the list's order: the broken rules, then the quiet one.
    expect(rowOf(0)).not.toHaveClass('opacity-55')
    expect(rowOf(1)).not.toHaveClass('opacity-55')
    expect(rowOf(2)).toHaveClass('opacity-55')
  })
})

describe('RulesEditor with a part: notes', () => {
  it('has a note on each rule beside its count, saved as it is typed', () => {
    const rule = aRule()
    const onChange = vi.fn()
    render(
      <RulesEditor
        rules={[rule]}
        onChange={onChange}
        targets={TARGETS}
        part={NO_PART}
        notes
        units="mm"
      />,
    )
    expect(screen.getByRole('button', { name: '…' })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Needs the long drill' } })
    expect(onChange).toHaveBeenCalledWith([{ ...rule, note: 'Needs the long drill' }])
  })
})

describe('RulesEditor with a part: footer', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("puts the app's actions in the row with its own, after them", () => {
    renderList(fakeRules([aRule()]), <button type="button">Reset to standard checks</button>)
    const reset = screen.getByRole('button', { name: 'Reset to standard checks' })
    const exportButton = screen.getByRole('button', { name: /Export/ })
    expect(reset.parentElement).toBe(exportButton.parentElement)
    expect(
      exportButton.compareDocumentPosition(reset) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('offers an LLM prompt only when asked for', () => {
    renderList(fakeRules([aRule()]))
    expect(screen.queryByRole('button', { name: /LLM/ })).toBeNull()
  })

  describe('Export', () => {
    // jsdom has neither; each test gets its own, and the originals come back after.
    const { createObjectURL, revokeObjectURL } = URL
    beforeEach(() => {
      URL.createObjectURL = vi.fn(() => 'blob:rules')
      URL.revokeObjectURL = vi.fn()
    })
    afterEach(() => {
      URL.createObjectURL = createObjectURL
      URL.revokeObjectURL = revokeObjectURL
    })

    it('downloads the rules as dfm-rules.json', async () => {
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
      const rules = fakeRules([aRule()])
      renderList(rules)

      fireEvent.click(screen.getByRole('button', { name: /Export/ }))

      expect(click).toHaveBeenCalledOnce()
      expect(click.mock.contexts[0]).toMatchObject({ download: 'dfm-rules.json' })
      const blob = vi.mocked(URL.createObjectURL).mock.calls[0]?.[0] as Blob
      expect(await blob.text()).toBe(serializeRuleSet(rules.rules, { process: 'milling' }))
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:rules')
    })
  })

  describe('Import', () => {
    it('puts the file’s rules in place of the list and says how many', async () => {
      const rules = fakeRules([])
      const imported = [aRule(), aRule()]
      renderList(rules)

      chooseFile(serializeRuleSet(imported))

      await waitFor(() => expect(rules.onChange).toHaveBeenCalledOnce())
      expect(rules.onChange.mock.calls[0]?.[0]).toHaveLength(2)
      expect(screen.getByRole('status')).toHaveTextContent('Imported 2 rules')
    })

    it('says why a file it cannot read was not imported, and keeps the rules', async () => {
      const rules = fakeRules([aRule()])
      renderList(rules)

      chooseFile('not json')

      expect(await screen.findByRole('status')).toHaveTextContent('Could not import')
      expect(rules.onChange).not.toHaveBeenCalled()
    })
    it('says so when the file itself cannot be read, and keeps the rules', async () => {
      const rules = fakeRules([aRule()])
      renderList(rules)
      const file = new File([''], 'rules.json', { type: 'application/json' })
      file.text = () => Promise.reject(new Error('gone'))

      fireEvent.change(screen.getByLabelText('Rule set file'), { target: { files: [file] } })

      expect(await screen.findByRole('status')).toHaveTextContent(
        'Could not import: the file could not be read.',
      )
      expect(rules.onChange).not.toHaveBeenCalled()
    })
  })
})

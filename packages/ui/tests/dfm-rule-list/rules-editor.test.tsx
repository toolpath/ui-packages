import { useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MILLING_RULES, TURNING_RULES } from '@toolpath/dfm'
import {
  OPERATION_RULES,
  TOOL_RULES,
  describeRule,
  ruleWords,
  serializeRuleSet,
  type Rule,
} from '@toolpath/rules'
import { RulesEditor, Swatch, type RulesEditorTarget } from '../../src'

type AppRule = Rule & { enabled: boolean; materialIds: Array<string> }

const TARGETS: ReadonlyArray<RulesEditorTarget> = [
  { key: 'feature', label: 'Features', vocabulary: MILLING_RULES },
]

const EVERY_TARGET: ReadonlyArray<RulesEditorTarget> = [
  ...TARGETS,
  { key: 'tool', label: 'Tools', vocabulary: TOOL_RULES },
  { key: 'operation', label: 'Operations', vocabulary: OPERATION_RULES },
]

const rule: AppRule = {
  id: 'r1',
  target: 'feature',
  subject: 'hole',
  metric: 'ld',
  op: 'gte',
  value: 8,
  color: 'red',
  enabled: false,
  materialIds: ['m1'],
}

const tool: AppRule = {
  id: 't1',
  target: 'tool',
  subject: 'any',
  metric: 'ld',
  op: 'gte',
  value: 6,
  color: 'amber',
  note: 'Needs the extended holder',
  enabled: true,
  materialIds: [],
}

const operation: AppRule = {
  id: 'o1',
  target: 'operation',
  subject: 'roughing',
  metric: 'cutTime',
  op: 'gte',
  value: 1800,
  color: 'yellow',
  enabled: true,
  materialIds: [],
}

const SENTENCE = 'Holes with L/D to top of part ≥ 8'

const renderEditor = (props: {
  disabled?: boolean
  onChange?: (rules: Array<AppRule>) => void
  notes?: boolean | ((rule: AppRule) => string)
}) =>
  render(
    <RulesEditor<AppRule>
      rules={[rule]}
      onChange={props.onChange ?? vi.fn()}
      units="mm"
      targets={TARGETS}
      notes={props.notes ?? true}
      fileActions
      disabled={props.disabled}
    />,
  )

/** The editor over rules it keeps itself, as an app would. */
const Host = ({
  initial,
  targets = TARGETS,
  onChange,
}: {
  initial: Array<AppRule>
  targets?: ReadonlyArray<RulesEditorTarget>
  onChange?: (rules: Array<AppRule>) => void
}) => {
  const [rules, setRules] = useState(initial)
  return (
    <RulesEditor<AppRule>
      rules={rules}
      onChange={(next) => {
        setRules(next)
        onChange?.(next)
      }}
      units="mm"
      targets={targets}
      createRule={(made) => ({ ...made, enabled: true, materialIds: [] })}
      notes
      fileActions
    />
  )
}

/** The file Export saves, read back from the download. */
const exported = async (): Promise<{ process: string; rules: Array<Record<string, unknown>> }> => {
  let saved: Blob | undefined
  vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
    saved = blob as Blob
    return 'blob:rules'
  })
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
  fireEvent.click(screen.getByRole('button', { name: /Export/ }))
  await waitFor(() => expect(saved).toBeDefined())
  return JSON.parse(await saved!.text()) as {
    process: string
    rules: Array<Record<string, unknown>>
  }
}

const chooseFile = (contents: string): void => {
  const file = new File([contents], 'rules.json', { type: 'application/json' })
  fireEvent.change(screen.getByLabelText('Rule set file'), { target: { files: [file] } })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('RulesEditor', () => {
  it('disables every control when disabled, not only the file buttons', () => {
    renderEditor({ disabled: true })
    expect(screen.getByRole('group')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Change colour' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'New rule' })).toBeDisabled()
    expect(screen.getByLabelText('Note')).toBeDisabled()
  })

  it('shows a rule’s palette id as chosen and saves the id picked', () => {
    const onChange = vi.fn()
    renderEditor({ onChange })
    fireEvent.click(screen.getByRole('button', { name: 'Change colour' }))
    expect(screen.getByRole('button', { name: 'Red' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Red' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Orange' }))
    expect(onChange).toHaveBeenCalledWith([{ ...rule, color: 'orange' }])
  })

  it('exports the vocabulary’s process and only each rule’s own fields', async () => {
    renderEditor({})
    const file = await exported()
    expect(file.process).toBe('milling')
    const { enabled: _enabled, materialIds: _materialIds, ...own } = rule
    expect(file.rules).toEqual([{ ...own, color: '#b91c1c' }])
  })
})

describe('RulesEditor new rules', () => {
  it('start on the vocabulary’s fallback measure, where no part is checked', async () => {
    const onChange = vi.fn()
    renderEditor({ onChange })
    fireEvent.click(screen.getByRole('button', { name: 'New rule' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Holes' }))
    expect(onChange).toHaveBeenCalledWith([
      rule,
      expect.objectContaining({ subject: 'hole', metric: MILLING_RULES.fallbackMetric.key }),
    ])
  })
})

describe('RulesEditor export name', () => {
  const savedAs = async (targets: ReadonlyArray<RulesEditorTarget>): Promise<string> => {
    const names: Array<string> = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      names.push(this.download)
    })
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:rules')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    render(<Host initial={[rule]} targets={targets} />)
    fireEvent.click(screen.getByRole('button', { name: /Export/ }))
    await waitFor(() => expect(names).toHaveLength(1))
    return names[0]!
  }

  it('is the vocabulary’s file name where there is one kind of rule', async () => {
    expect(await savedAs([{ ...TARGETS[0]!, vocabulary: TURNING_RULES }])).toBe(
      TURNING_RULES.fileName,
    )
  })

  it('is one file name for several kinds', async () => {
    expect(await savedAs(EVERY_TARGET)).toBe('dfm-rules.json')
  })
})

describe('RulesEditor notes', () => {
  it('shows no note field unless asked', () => {
    renderEditor({ notes: false })
    expect(screen.queryByLabelText('Note')).toBeNull()
  })

  it('shows the rule’s sentence in an empty note, or the app’s own placeholder', () => {
    expect(describeRule(rule, 'mm', MILLING_RULES)).toBe(SENTENCE)
    const { unmount } = renderEditor({ notes: true })
    expect(screen.getByLabelText('Note')).toHaveAttribute('placeholder', SENTENCE)
    expect(screen.getByLabelText('Note')).toHaveValue('')
    unmount()
    renderEditor({ notes: () => 'Say why' })
    expect(screen.getByLabelText('Note')).toHaveAttribute('placeholder', 'Say why')
  })

  it('sets the note as it is typed, and clearing it brings the sentence back', () => {
    const onChange = vi.fn()
    render(<Host initial={[rule]} onChange={onChange} />)
    const field = screen.getByLabelText('Note')
    fireEvent.change(field, { target: { value: 'Needs the long drill' } })
    const typed = onChange.mock.lastCall![0][0] as AppRule
    expect(typed).toEqual({ ...rule, note: 'Needs the long drill' })
    expect(ruleWords(typed, 'mm', MILLING_RULES)).toBe('Needs the long drill')
    expect(field).toHaveValue('Needs the long drill')
    fireEvent.change(field, { target: { value: '' } })
    const cleared = onChange.mock.lastCall![0][0] as AppRule
    expect(ruleWords(cleared, 'mm', MILLING_RULES)).toBe(SENTENCE)
    expect(field).toHaveValue('')
    expect(field).toHaveAttribute('placeholder', SENTENCE)
  })

  it('shows a pencil on the note only on hover and focus, in the kit’s input', () => {
    renderEditor({})
    const field = screen.getByLabelText('Note')
    expect(field).toHaveAttribute('data-input')
    const pencil = field.parentElement!.querySelector('[data-note-pencil]')!
    expect(pencil).toHaveAttribute('aria-hidden', 'true')
    expect(field.parentElement).toHaveClass('group/note')
    expect(pencil).toHaveClass(
      'opacity-0',
      'group-hover/note:opacity-100',
      'group-focus-within/note:opacity-100',
    )
  })
})

describe('RulesEditor files', () => {
  it('exports one file of every kind, each rule with its target and note', async () => {
    render(
      <Host
        initial={[{ ...rule, note: 'Needs the long drill' }, tool, operation]}
        targets={EVERY_TARGET}
      />,
    )
    const file = await exported()
    expect(file.rules).toEqual([
      expect.objectContaining({ id: 'r1', target: 'feature', note: 'Needs the long drill' }),
      expect.objectContaining({ id: 't1', target: 'tool', note: 'Needs the extended holder' }),
      expect.objectContaining({ id: 'o1', target: 'operation' }),
    ])
    expect(file.rules[2]).not.toHaveProperty('note')
  })

  it('imports in place of only the kinds the file holds', async () => {
    const onChange = vi.fn()
    render(<Host initial={[rule, tool, operation]} targets={EVERY_TARGET} onChange={onChange} />)
    const imported: Rule = {
      id: 't2',
      target: 'tool',
      subject: 'drill',
      metric: 'diameter',
      op: 'lte',
      value: 1,
      color: 'orange',
    }
    chooseFile(serializeRuleSet([imported]))
    await waitFor(() => expect(onChange).toHaveBeenCalledOnce())
    const next = onChange.mock.lastCall![0] as Array<AppRule>
    expect(next.map((each) => [each.id, each.target])).toEqual([
      ['r1', 'feature'],
      ['o1', 'operation'],
      ['t2', 'tool'],
    ])
    expect(next[2]).toMatchObject({ ...imported, enabled: true, materialIds: [] })
    expect(screen.getByRole('status')).toHaveTextContent('Imported 1 rule')
  })

  it('reads a one-kind file from before, replacing only that kind', async () => {
    const onChange = vi.fn()
    render(<Host initial={[rule, tool, operation]} targets={EVERY_TARGET} onChange={onChange} />)
    chooseFile(
      JSON.stringify({
        kind: 'toolpath-dfm-rules',
        version: 1,
        units: 'mm',
        rules: [
          { id: 'old', subject: 'pocket', metric: 'ld', op: 'gte', value: 4, color: '#ffd60a' },
        ],
      }),
    )
    await waitFor(() => expect(onChange).toHaveBeenCalledOnce())
    const next = onChange.mock.lastCall![0] as Array<AppRule>
    expect(next.map((each) => [each.id, each.target, each.color])).toEqual([
      ['t1', 'tool', 'amber'],
      ['o1', 'operation', 'yellow'],
      ['old', 'feature', 'yellow'],
    ])
  })
})

describe('Swatch', () => {
  it('paints a palette id in its hex, clickable or not', () => {
    const { container } = render(<Swatch color="amber" />)
    expect((container.firstChild as HTMLElement).style.backgroundColor).toBe('rgb(245, 158, 11)')
  })

  it('is hidden from a screen reader unless it says what it means', () => {
    const { container, rerender } = render(<Swatch color="red" />)
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
    rerender(<Swatch color="red" label="Rules: Too deep" />)
    expect(screen.getByRole('img')).toHaveAccessibleName('Rules: Too deep')
  })
})

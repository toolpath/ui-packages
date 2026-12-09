import {
  useRef,
  useState,
  type FC,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { CaretRightIcon, TrashIcon } from '@phosphor-icons/react'
import type { Rule, RuleColor, RuleVocabulary, Units } from '@toolpath/rules'
import type {
  DfmCheck,
  DfmFeature,
  FeatureSheets,
  FeatureVocabulary,
  RuleResult,
} from '@toolpath/dfm'
import { Button } from '../button'
import { cn } from '../common'
import { FeatureRows } from './feature-rows'
import { NoteField } from './note-field'
import { RuleSentence } from './rule-sentence'
import { FOCUS_RING } from './styles'
import { ColorPicker, Swatch } from './swatch'
import type { Hovered } from './types'

/** The part a rule is checked against, and what is chosen on it: what makes a row count and open. */
export interface RowPart {
  result: RuleResult | null
  /** The check has not come back yet. */
  checking: boolean
  /** The check is in, nothing breaks it and it is not the rule just added: dimmed. */
  quiet: boolean
  open: boolean
  onToggle: () => void
  check: DfmCheck | null
  features: readonly DfmFeature[] | null
  sheets: FeatureSheets | null
  selected: string | null
  selectedGroup: readonly string[] | null
  onInspect: (tag: string, group?: readonly string[]) => void
  onHover: (hovered: Hovered) => void
  vocabulary: FeatureVocabulary
}

interface RowProps {
  rule: Rule
  units: Units
  vocabulary: RuleVocabulary
  palette: readonly RuleColor[]
  onChange: (rule: Rule) => void
  onRemove: () => void
  /** A rule just added: its first word takes focus, ready to change. */
  focusOnMount: boolean
  /** Before the rule's colour. */
  lead?: ReactNode
  /** After the rule's sentence, or under it. */
  details?: ReactNode
  /** Details on the sentence's row, wrapping only when there is no room. */
  detailsInline: boolean
  /** The rule is shown dimmed: turned off. */
  dimmed: boolean
  /** The empty note's placeholder; no note field where left out. */
  notePlaceholder?: string
  disabled: boolean
  /** The part it is checked against; a rule with none has no count and opens to nothing. */
  part?: RowPart
}

/** A rule's own controls, which keep their clicks rather than opening the row. */
const isControl = (target: EventTarget): boolean =>
  target instanceof Element && target.closest('button, select, input, a') !== null

/**
 * One rule: its colour, its sentence, its note, and — where there is a part to
 * check it against — how many features break it, and those features once
 * opened. The editor's row for every kind of rule.
 */
export const RuleRow: FC<RowProps> = ({
  rule,
  units,
  vocabulary,
  palette,
  onChange,
  onRemove,
  focusOnMount,
  lead,
  details,
  detailsInline,
  dimmed,
  notePlaceholder,
  disabled,
  part,
}): ReactElement => {
  const [picking, setPicking] = useState(false)
  const swatchRef = useRef<HTMLButtonElement>(null)
  const count = part?.result?.tags.length ?? 0
  // Readings that break it but are not required: listed under the rule, not counted or shown on the badge.
  const others = part?.result?.otherTags.length ?? 0
  const canOpen = part !== undefined && count + others > 0

  /** On the swatch, the row's stop in the list: right opens the rule, or steps into it; left shuts it. */
  const onRowKey = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (!part) {
      return
    }
    if (event.key === 'ArrowRight' && canOpen) {
      event.preventDefault()
      if (!part.open) {
        part.onToggle()
      } else {
        event.currentTarget.closest('li')?.querySelector<HTMLElement>('[data-feature-row]')?.focus()
      }
    } else if (event.key === 'ArrowLeft' && part.open) {
      event.preventDefault()
      part.onToggle()
    }
  }

  return (
    <li
      className={cn(
        'group/rule',
        dimmed && 'opacity-55',
        // Nothing on the part breaks it: dimmed, until pointed at or worked in.
        part?.quiet && 'opacity-55 transition-opacity focus-within:opacity-100 hover:opacity-100',
      )}
    >
      {/*
        The whole row opens the rule: a click anywhere but on its own controls — the words, the
        colour, the count, remove — toggles its features. Mouse only; the keyboard has the caret
        and the arrow keys.
      */}
      <div
        onClick={(event) => {
          if (part && canOpen && !isControl(event.target)) {
            part.onToggle()
          }
        }}
        className={cn(
          'flex items-start gap-1.5 rounded py-1 pr-1.5 hover:bg-gray-50 dark:hover:bg-zinc-800/60',
          canOpen && 'cursor-pointer',
        )}
      >
        {lead}
        {part ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label={part.open ? 'Hide features' : 'Show features'}
            disabled={!canOpen}
            onClick={part.onToggle}
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded text-gray-400 dark:text-zinc-400',
              canOpen
                ? 'cursor-pointer hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-zinc-700 dark:hover:text-zinc-100'
                : 'invisible',
            )}
          >
            <CaretRightIcon
              weight="bold"
              className={cn('size-4 transition-transform duration-150', part.open && 'rotate-90')}
            />
          </button>
        ) : null}
        <Swatch
          ref={swatchRef}
          color={rule.color}
          label="Change colour"
          onClick={() => setPicking((was) => !was)}
          onKeyDown={onRowKey}
          listItem={part ? 'rules' : undefined}
          className={cn('mt-1.5', dimmed && 'opacity-40')}
        />
        <div
          className={cn(
            'min-w-0 flex-1',
            detailsInline && 'flex flex-wrap items-center gap-x-3 gap-y-1',
          )}
        >
          <RuleSentence
            rule={rule}
            units={units}
            vocabulary={vocabulary}
            onChange={onChange}
            autoFocus={focusOnMount}
          />
          {notePlaceholder !== undefined ? (
            <NoteField
              note={rule.note ?? ''}
              placeholder={notePlaceholder}
              onChange={(note) => onChange({ ...rule, note })}
            />
          ) : null}
          {details}
        </div>
        {/* The count, one size for every rule; remove floats to its left on hover, taking no room of its own. */}
        <div className="relative mt-1 shrink-0">
          <Button
            variant="secondary"
            aria-label="Remove rule"
            disabled={disabled}
            onClick={onRemove}
            className="pointer-events-none absolute top-1/2 right-full mr-1 -translate-y-1/2 opacity-0 transition-opacity group-focus-within/rule:pointer-events-auto group-focus-within/rule:opacity-100 group-hover/rule:pointer-events-auto group-hover/rule:opacity-100"
          >
            <TrashIcon weight="bold" />
          </Button>
          {part ? (
            <CountPill
              count={count}
              others={others}
              checking={part.checking}
              open={part.open}
              canOpen={canOpen}
              onToggle={part.onToggle}
            />
          ) : (
            <span aria-hidden className="block h-5 w-8" />
          )}
        </div>
      </div>
      {picking ? (
        <div className="pb-1 pl-[34px]">
          <ColorPicker
            palette={palette}
            value={rule.color}
            onChange={(color) => {
              onChange({ ...rule, color })
              setPicking(false)
              swatchRef.current?.focus()
            }}
          />
        </div>
      ) : null}
      {part?.open && part.result && part.check && part.features && part.sheets ? (
        <FeatureRows
          rule={rule}
          tags={part.result.tags}
          otherTags={part.result.otherTags}
          check={part.check}
          features={part.features}
          sheets={part.sheets}
          units={units}
          vocabulary={part.vocabulary}
          selected={part.selected}
          selectedGroup={part.selectedGroup}
          onInspect={part.onInspect}
          onHover={part.onHover}
          onBack={() => swatchRef.current?.focus()}
        />
      ) : null}
    </li>
  )
}

interface CountPillProps {
  count: number
  others: number
  checking: boolean
  open: boolean
  canOpen: boolean
  onToggle: () => void
}

/** How many required features break the rule; it opens the rule to them. */
const CountPill: FC<CountPillProps> = ({
  count,
  others,
  checking,
  open,
  canOpen,
  onToggle,
}): ReactElement => (
  <button
    type="button"
    aria-label={checking ? undefined : countLabel(count, others)}
    title={
      others > 0 ? `${count} required · ${others} other ${readings(others)} not counted` : undefined
    }
    aria-expanded={canOpen ? open : undefined}
    disabled={!canOpen}
    onClick={onToggle}
    className={cn(
      'flex h-5 min-w-8 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums',
      canOpen
        ? 'cursor-pointer bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
        : 'text-gray-300 dark:text-zinc-600',
      FOCUS_RING,
    )}
  >
    {checking ? '…' : count}
  </button>
)

const readings = (count: number): string => (count === 1 ? 'reading' : 'readings')

const countLabel = (count: number, others: number): string => {
  const required = `${count} required ${count === 1 ? 'feature breaks' : 'features break'} it`
  return others > 0 ? `${required}, and ${others} other ${readings(others)}` : required
}

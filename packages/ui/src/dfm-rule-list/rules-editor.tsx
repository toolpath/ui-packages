import { useRef, useState, type ReactElement, type ReactNode } from 'react'
import { DownloadSimpleIcon, UploadSimpleIcon } from '@phosphor-icons/react'
import {
  DEFAULT_RULE_COLOR,
  RULE_COLORS,
  describeRule,
  importError,
  importNote,
  makeRule,
  metricInfo,
  parseRuleSetFile,
  serializeRuleSet,
  type Rule,
  type RuleColor,
  type RuleVocabulary,
  type Units,
} from '@toolpath/rules'
import {
  PRESENCE_METRIC,
  ruleListOrder,
  type DfmCheck,
  type DfmFeature,
  type FeatureSheets,
  type FeatureVocabulary,
  type ListedRule,
} from '@toolpath/dfm'
import { Button } from '../button'
import { cn } from '../common'
import { CopyRulePrompt } from './copy-rule-prompt'
import { NewRule } from './new-rule'
import { RuleRow } from './rule-row'
import { listKeys } from './list-keys'
import type { Hovered } from './types'
import { useTimedValue } from './use-timed-value'

/** How long a word of import feedback stays, ms. */
const NOTE_MS = 4000

/** One kind of rule, with what its rules can say. */
export interface RulesEditorTarget {
  key: string
  /** The section's heading where there is more than one kind: "Features". */
  label: string
  vocabulary: RuleVocabulary
  /** The empty row's words: "+ New Rule" where left out. */
  placeholder?: string
}

/**
 * The part feature rules are checked against: each rule then shows how many
 * features break it, opening to those features, and a feature chosen or
 * pointed at there is the app's to show on the part.
 */
export interface RulesEditorPart {
  /** The part checked against the rules; null while the analysis runs. */
  check: DfmCheck | null
  features: readonly DfmFeature[] | null
  sheets: FeatureSheets | null
  /** The feature being inspected, marked in the lists. */
  selected: string | null
  /** The group of holes being inspected, if one is. */
  selectedGroup: readonly string[] | null
  onInspect: (tag: string, group?: readonly string[]) => void
  onHover: (hovered: Hovered) => void
}

/** Whether a vocabulary names features as a part's check does: only those have a part to check. */
const checksParts = (vocabulary: RuleVocabulary): vocabulary is FeatureVocabulary =>
  'featureLabel' in vocabulary

export interface RulesEditorProps<R extends Rule> {
  rules: readonly R[]
  onChange: (rules: R[]) => void
  units: Units
  targets: readonly RulesEditorTarget[]
  /** Which target a rule is: its own `target` where left out. */
  targetOf?: (rule: R) => string
  /** A rule made by the editor, given the app's own fields: the rule as made where left out. */
  createRule?: (rule: Rule, target: string) => R
  /** The colours offered, in rank order: `RULE_COLORS` where left out. */
  palette?: readonly RuleColor[]
  /**
   * A part to check the rules of a feature target against, or null for none:
   * its rules count the features that break them, worst first, and open to
   * them. For vocabularies that name features (`MILLING_RULES`,
   * `TURNING_RULES`); other targets are not checked.
   */
  part?: RulesEditorPart | null
  /**
   * A note on each rule: the shop's own words, said in place of its sentence
   * wherever the rule is named. An empty note shows the rule's sentence as its
   * placeholder, or the app's own where a function gives one.
   */
  notes?: boolean | ((rule: R) => string)
  /** Before a rule's colour. */
  renderLead?: (rule: R, update: (rule: R) => void) => ReactNode
  /** Under a rule's sentence, or after it with `detailsInline`. */
  renderDetails?: (rule: R, update: (rule: R) => void) => ReactNode
  /** Each rule on one row: its details after the sentence, wrapping only when there is no room. */
  detailsInline?: boolean
  /** A rule shown dimmed: one turned off. */
  dimmed?: (rule: R) => boolean
  /** Above the lists: a set's name, a picker of sets. Disabled with the rest. */
  header?: ReactNode
  /** The footer's buttons, after Import and Export where those show. */
  actions?: ReactNode
  /** Import and Export of a rule-set file: one file for every kind of rule shown. */
  fileActions?: boolean
  /** A button copying a prompt that has an LLM write a set. */
  llmPrompt?: boolean
  /** A narrow side panel, or a settings page with room. */
  layout?: 'panel' | 'page'
  disabled?: boolean
}

const keys = listKeys('rules')

/**
 * One rules editor for any app: the CAD viewer's rules panel, quoting's
 * Settings → DFM Flags, or a page of its own. It owns each rule's sentence,
 * colour, note, removal and the file or prompt that carries every kind; the
 * app owns its extra fields through `renderLead` and `renderDetails`.
 */
export const RulesEditor = <R extends Rule>({
  rules,
  onChange,
  units,
  targets,
  targetOf,
  createRule = (rule) => rule as R,
  palette = RULE_COLORS,
  part = null,
  notes = false,
  renderLead,
  renderDetails,
  detailsInline = false,
  dimmed,
  header,
  actions,
  fileActions = false,
  llmPrompt = false,
  layout = 'panel',
  disabled = false,
}: RulesEditorProps<R>): ReactElement => {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set())
  const [added, setAdded] = useState<string | null>(null)
  const [note, setNote] = useTimedValue<string>(NOTE_MS)
  const fileInput = useRef<HTMLInputElement>(null)
  const targetOfRule = (rule: R): string => targetOf?.(rule) ?? rule.target
  const update = (next: R): void =>
    onChange(rules.map((each) => (each.id === next.id ? next : each)))
  const remove = (id: string): void => onChange(rules.filter((each) => each.id !== id))
  const several = targets.length > 1
  const page = layout === 'page'
  const vocabularies = targets.map((each) => each.vocabulary)

  const toggleOpen = (id: string): void =>
    setOpenIds((was) => {
      const next = new Set(was)
      if (!next.delete(id)) {
        next.add(id)
      }
      return next
    })

  const add = (target: RulesEditorTarget, subject: string): void => {
    // Rules checked against a part start as "any size", flagging every feature of the type.
    const metric =
      part && metricInfo(PRESENCE_METRIC.key, target.vocabulary)
        ? PRESENCE_METRIC.key
        : target.vocabulary.fallbackMetric.key
    const made = makeRule(target.vocabulary, subject, metric, units, { color: DEFAULT_RULE_COLOR })
    const rule = createRule(made, target.key)
    onChange([...rules, rule])
    setAdded(rule.id)
  }

  const importFile = async (file: File | undefined): Promise<void> => {
    if (!file) return
    let text: string
    try {
      text = await file.text()
    } catch {
      setNote(importError('the file could not be read.'))
      return
    }
    const read = parseRuleSetFile(text, vocabularies)
    if ('error' in read) {
      setNote(importError(read.error))
      return
    }
    const kept = rules.filter((rule) => !read.byTarget.has(targetOfRule(rule)))
    const added = [...read.byTarget.entries()].flatMap(([target, found]) =>
      found.map((rule) => createRule(rule, target)),
    )
    onChange([...kept, ...added])
    setNote(importNote(read))
  }

  const footer = fileActions ? (
    <div className="flex flex-col gap-2 px-4 pt-2 pb-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" disabled={disabled} onClick={() => fileInput.current?.click()}>
          <span className="flex items-center gap-1.5 [&>svg]:size-3.5">
            <UploadSimpleIcon weight="bold" />
            Import…
          </span>
        </Button>
        <Button
          variant="secondary"
          disabled={disabled}
          onClick={() =>
            download(
              serializeRuleSet(rules, {
                process: vocabularies.find((each) => each.process)?.process,
              }),
              vocabularies.length === 1
                ? (vocabularies[0]?.fileName ?? 'dfm-rules.json')
                : 'dfm-rules.json',
            )
          }
        >
          <span className="flex items-center gap-1.5 [&>svg]:size-3.5">
            <DownloadSimpleIcon weight="bold" />
            Export
          </span>
        </Button>
        {llmPrompt ? <CopyRulePrompt rules={rules} vocabularies={vocabularies} /> : null}
        {actions}
        <input
          ref={fileInput}
          type="file"
          aria-label="Rule set file"
          accept=".json,application/json"
          className="hidden"
          onChange={(event) => {
            void importFile(event.currentTarget.files?.[0])
            event.currentTarget.value = ''
          }}
        />
      </div>
      {note ? (
        <p className="text-xs text-gray-500 dark:text-zinc-400" role="status">
          {note}
        </p>
      ) : null}
    </div>
  ) : actions ? (
    <div className="flex flex-wrap items-center gap-2 px-4 pt-2 pb-3">{actions}</div>
  ) : null

  return (
    // A disabled fieldset disables every control in it: the sentence, colour,
    // note and new rule, and the app's own `renderLead` and `renderDetails`.
    <fieldset
      disabled={disabled}
      onKeyDown={keys}
      className={cn('m-0 flex min-h-0 min-w-0 flex-col border-0 p-0', page ? 'gap-4' : 'gap-2')}
    >
      {header}
      <div className={cn('flex flex-col', page ? 'gap-4' : 'gap-3', !page && 'pr-2 pl-1')}>
        {targets.map((target) => {
          const own = rules.filter((rule) => targetOfRule(rule) === target.key) as Array<R>
          const checked = part !== null && checksParts(target.vocabulary)
          // Rules nothing breaks sink below the rest, dimmed; one just added stays put.
          const listed: Array<ListedRule> = checked
            ? ruleListOrder(own, part.check, added)
            : own.map((rule) => ({ rule, result: null, quiet: false }))
          return (
            <section
              key={target.key}
              aria-label={several ? `${target.label} rules` : undefined}
              className={cn(
                page && several && 'rounded-lg border border-gray-200 p-2 dark:border-zinc-700',
              )}
            >
              {several ? (
                <h3 className="flex items-baseline gap-2 px-2 pt-1 text-xs font-semibold tracking-wide text-gray-500 uppercase dark:text-zinc-400">
                  {target.label}
                  <span className="font-normal tabular-nums">{own.length}</span>
                </h3>
              ) : null}
              <ul className="flex flex-col gap-0.5 pt-1">
                {listed.map(({ rule: listedRule, result, quiet }) => {
                  const rule = listedRule as R
                  return (
                    <RuleRow
                      key={rule.id}
                      rule={rule}
                      units={units}
                      vocabulary={target.vocabulary}
                      palette={palette}
                      onChange={(next) => update(next as R)}
                      onRemove={() => remove(rule.id)}
                      // Where the rules are counted, a rule just made is ready to be worded.
                      focusOnMount={checked && added === rule.id}
                      lead={renderLead?.(rule, update)}
                      details={renderDetails?.(rule, update)}
                      detailsInline={detailsInline}
                      dimmed={dimmed?.(rule) ?? false}
                      notePlaceholder={
                        !notes
                          ? undefined
                          : typeof notes === 'function'
                            ? notes(rule)
                            : describeRule(rule, units, target.vocabulary)
                      }
                      disabled={disabled}
                      part={
                        checked
                          ? {
                              ...part,
                              result,
                              checking: part.check === null,
                              quiet,
                              open: openIds.has(rule.id),
                              onToggle: () => toggleOpen(rule.id),
                              vocabulary: target.vocabulary as FeatureVocabulary,
                            }
                          : undefined
                      }
                    />
                  )
                })}
                <NewRule
                  vocabulary={target.vocabulary}
                  placeholder={target.placeholder}
                  onAdd={(subject) => add(target, subject)}
                />
              </ul>
            </section>
          )
        })}
      </div>
      {footer}
    </fieldset>
  )
}

/** Saves a rule-set file through the browser's download. */
const download = (text: string, fileName: string): void => {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

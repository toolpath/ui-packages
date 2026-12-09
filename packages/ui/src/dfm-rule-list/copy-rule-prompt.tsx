import { useEffect, useState, type FC, type ReactElement } from 'react'
import { CheckIcon, CopyIcon } from '@phosphor-icons/react'
import { Button } from '../button'
import { llmRulePrompt, type Rule, type RuleVocabulary } from '@toolpath/rules'

const SHOWN_MS = 2000

/** Copies a prompt that has an LLM write a rule set this editor reads. */
export const CopyRulePrompt: FC<{
  rules: readonly Rule[]
  vocabularies: readonly RuleVocabulary[]
}> = ({ rules, vocabularies }): ReactElement => {
  const [shown, setShown] = useState<'idle' | 'copied' | 'failed'>('idle')
  useEffect(() => {
    if (shown === 'idle') return
    const timer = setTimeout(() => setShown('idle'), SHOWN_MS)
    return () => clearTimeout(timer)
  }, [shown])
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(llmRulePrompt(vocabularies, rules))
      setShown('copied')
    } catch {
      setShown('failed')
    }
  }
  return (
    <Button variant="secondary" onClick={() => void copy()}>
      <span className="flex items-center gap-1.5 [&>svg]:size-3.5">
        {shown === 'copied' ? <CheckIcon weight="bold" /> : <CopyIcon weight="bold" />}
        {shown === 'copied' ? 'Copied' : shown === 'failed' ? 'Could not copy' : 'Copy LLM prompt'}
      </span>
    </Button>
  )
}

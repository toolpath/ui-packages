import { useId, type ReactElement } from 'react'
import { PencilSimpleIcon } from '@phosphor-icons/react'
import { RULE_NOTE_MAX } from '@toolpath/rules'
import { Input } from '../input'

/**
 * A rule's note: the shop's own words for it, the rule's sentence showing
 * through while it is empty. A pencil shows on hover and focus, so an empty
 * field reads as one to write in rather than as the rule's text.
 */
export const NoteField = ({
  note,
  placeholder,
  onChange,
}: {
  note: string
  placeholder: string
  onChange: (note: string) => void
}): ReactElement => {
  const id = useId()
  return (
    <Input
      id={id}
      name="note"
      aria-label="Note"
      variant="ghost"
      placeholder={placeholder}
      title={note || placeholder}
      value={note}
      maxLength={RULE_NOTE_MAX}
      onValueChange={(value) => onChange(value ?? '')}
      className="group/note max-w-72 min-w-40 flex-1 border border-transparent pl-2 text-gray-700 hover:border-gray-200 dark:text-zinc-200 dark:hover:border-zinc-700"
      suffix={
        <PencilSimpleIcon
          aria-hidden
          data-note-pencil
          weight="bold"
          className="pointer-events-none size-3.5 text-gray-400 opacity-0 transition-opacity group-focus-within/note:opacity-100 group-hover/note:opacity-100 dark:text-zinc-500"
        />
      }
    />
  )
}

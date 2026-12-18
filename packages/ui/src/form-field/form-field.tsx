import type { ReactNode } from 'react'

export interface FormFieldProps {
  /** The control's name, shown above it. */
  label: ReactNode
  /** Help for the field, such as a `HelpPopover`, at the label's end: outside the label, so it does not rename the control. */
  help?: ReactNode
  /** The control. */
  children: ReactNode
}

/**
 * A labelled form control: a `<label>` wrapping its control rather than pointing at it by id, so
 * the two cannot drift apart, and clicking the text focuses the control.
 */
export const FormField = ({ label, help, children }: FormFieldProps) => {
  const field = (
    <label className="block text-sm text-gray dark:text-zinc-300">
      {/* With help beside it, a label long enough to wrap stops short of the help's button. */}
      {help === undefined ? label : <span className="block pr-7">{label}</span>}
      <div className="mt-1">{children}</div>
    </label>
  )
  return help === undefined ? (
    field
  ) : (
    <div className="relative">
      {field}
      <span className="absolute right-0 top-0 flex h-5 items-center">{help}</span>
    </div>
  )
}

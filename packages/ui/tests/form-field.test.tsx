import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FormField, HelpPopover, Input } from '../src'

describe('FormField', () => {
  it('names its control, and a click on the label focuses it', async () => {
    render(
      <FormField label="Machining rate">
        <Input id="rate" name="rate" />
      </FormField>,
    )
    const input = screen.getByRole('textbox', { name: 'Machining rate' })
    await userEvent.click(screen.getByText('Machining rate'))
    expect(input).toHaveFocus()
  })

  it('puts its help beside the label, outside it, so the control keeps its name', async () => {
    render(
      <FormField
        label="Machining rate"
        help={<HelpPopover label="About Machining rate">What an hour costs.</HelpPopover>}
      >
        <Input id="rate" name="rate" />
      </FormField>,
    )
    const input = screen.getByRole('textbox', { name: 'Machining rate' })
    const help = screen.getByRole('button', { name: 'About Machining rate' })
    expect(input.closest('label')).not.toContainElement(help)
    // A press on the help opens it and leaves the control alone.
    await userEvent.click(help)
    expect(await screen.findByRole('dialog', { name: 'About Machining rate' })).toBeInTheDocument()
    expect(input).not.toHaveFocus()
  })
})

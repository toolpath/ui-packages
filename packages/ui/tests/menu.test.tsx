import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button, Menu } from '../src'

// The trigger as the README shows it: a kit Button through `render`.
const openMenu = async (items: React.ReactNode) => {
  render(
    <Menu>
      <Menu.Trigger nativeButton render={<Button>Part actions</Button>} />
      <Menu.Popover>{items}</Menu.Popover>
    </Menu>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Part actions' }))
  await screen.findByRole('menu')
}

describe('Menu.Item', () => {
  it('is named by its children alone when it has nothing else', async () => {
    await openMenu(<Menu.Item>Rename</Menu.Item>)
    const item = screen.getByRole('menuitem', { name: 'Rename' })
    expect(item).toHaveTextContent(/^Rename$/)
    expect(item).not.toHaveAttribute('aria-describedby')
  })

  it('leads with its icon and keeps its label as its name', async () => {
    await openMenu(<Menu.Item icon={<svg data-testid="flag" aria-hidden />}>Flag</Menu.Item>)
    const item = screen.getByRole('menuitem', { name: 'Flag' })
    // First in the item's row, before its words.
    expect(item.firstElementChild?.firstElementChild).toContainElement(screen.getByTestId('flag'))
  })

  it('says its description as a description, not as part of its name', async () => {
    await openMenu(
      <Menu.Item description="Takes its approval back, off the quote">Back to Estimate</Menu.Item>,
    )
    const item = screen.getByRole('menuitem', { name: 'Back to Estimate' })
    expect(item).toHaveAccessibleDescription('Takes its approval back, off the quote')
  })

  it('keeps a disabled item’s reason legible, in a colour of its own, and does not choose it', async () => {
    const onClick = vi.fn()
    await openMenu(
      <Menu.Item disabled description="Approve the estimate first" onClick={onClick}>
        Move to Quote
      </Menu.Item>,
    )
    const item = screen.getByRole('menuitem', { name: 'Move to Quote' })
    expect(item).toHaveAttribute('aria-disabled', 'true')
    expect(item).toHaveAccessibleDescription('Approve the estimate first')
    // The disabled item's own text is near the page's ground; its reason is drawn as an enabled
    // item's description is, so it can still be read.
    expect(item).toHaveClass('text-gray-100')
    expect(screen.getByText('Approve the estimate first')).toHaveClass(
      'text-gray-300',
      'dark:text-zinc-400',
    )
    await userEvent.click(item)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('lets the caller’s own name stand beside a description', async () => {
    await openMenu(
      <Menu.Item aria-label="Delete part" description="Cannot be undone">
        Delete
      </Menu.Item>,
    )
    expect(screen.getByRole('menuitem', { name: 'Delete part' })).toHaveAccessibleDescription(
      'Cannot be undone',
    )
  })
})

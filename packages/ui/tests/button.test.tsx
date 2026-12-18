import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React, { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Button } from '../src/button'

const Harness = () => {
  const [count, setCount] = useState(0)

  return (
    <>
      <button type="button" data-testid="rerender" onClick={() => setCount(count + 1)}>
        rerendered {count} times
      </button>
      <Button variant="danger">Delete</Button>
    </>
  )
}

describe('Button', () => {
  // The suite runs without Vitest globals, so nothing unmounts a render on its own.
  afterEach(cleanup)

  it('keeps its label node mounted across a re-render', () => {
    render(<Harness />)

    const label = screen.getByRole('button', { name: 'Delete' }).firstElementChild
    fireEvent.click(screen.getByTestId('rerender'))

    // A remounted label detaches the node the pointer is pressing, so the browser
    // never synthesizes the click on it.
    expect(screen.getByRole('button', { name: 'Delete' }).firstElementChild).toBe(label)
    expect(label).toBeInTheDocument()
  })

  it('keeps its label node mounted while its own props change', () => {
    const { rerender } = render(<Button variant="danger">Delete</Button>)

    const label = screen.getByRole('button', { name: 'Delete' }).firstElementChild
    rerender(
      <Button variant="danger" size="lg">
        Delete
      </Button>,
    )

    const relabelled = screen.getByRole('button', { name: 'Delete' }).firstElementChild
    expect(relabelled).toBe(label)
    expect(relabelled).toHaveClass('px-4', 'py-2', 'text-base')
  })

  it('swaps in the loading indicator without replacing the label node', () => {
    const { rerender } = render(<Button>Delete</Button>)

    const label = screen.getByRole('button', { name: 'Delete' }).firstElementChild
    rerender(<Button isLoading>Delete</Button>)

    expect(screen.getByRole('button', { name: 'Loading...' }).firstElementChild).toBe(label)
    expect(label).not.toHaveTextContent('Delete')
  })
})

describe('Button with a disabledReason', () => {
  afterEach(cleanup)

  const reason = 'Nothing to apply'
  // The tooltip, as opposed to the hidden description that carries the same words.
  const tip = () => screen.queryByText(reason, { selector: '[data-side]' })

  it('stays focusable and enabled to the browser, says it is unavailable and why', async () => {
    const onClick = vi.fn()
    render(
      <Button variant="primary" disabledReason={reason} onClick={onClick}>
        Apply
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Apply' })
    expect(button).not.toBeDisabled()
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAccessibleDescription(reason)
    await userEvent.tab()
    expect(button).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    await userEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('is drawn as the kit draws a disabled button of its variant', () => {
    render(
      <>
        <Button variant="primary" disabled>
          Off
        </Button>
        <Button variant="primary" disabledReason={reason}>
          Explained
        </Button>
      </>,
    )
    const off = screen.getByRole('button', { name: 'Off' })
    const explained = screen.getByRole('button', { name: 'Explained' })
    expect(explained.className).toBe(off.className)
    expect(explained.firstElementChild!.className).toBe(off.firstElementChild!.className)
  })

  it('shows its reason on keyboard focus and hides it on blur', async () => {
    render(<Button disabledReason={reason}>Apply</Button>)
    await userEvent.tab()
    await waitFor(() => expect(tip()).toBeInTheDocument())
    await userEvent.tab()
    await waitFor(() => expect(tip()).toBeNull())
  })

  it('hides its reason on Escape, keeping focus', async () => {
    render(<Button disabledReason={reason}>Apply</Button>)
    await userEvent.tab()
    await waitFor(() => expect(tip()).toBeInTheDocument())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(tip()).toBeNull())
    expect(screen.getByRole('button', { name: 'Apply' })).toHaveFocus()
  })

  it('shows its reason on hover', async () => {
    render(<Button disabledReason={reason}>Apply</Button>)
    const button = screen.getByRole('button', { name: 'Apply' })
    await userEvent.hover(button)
    await waitFor(() => expect(tip()).toBeInTheDocument())
    await userEvent.unhover(button)
    await waitFor(() => expect(tip()).toBeNull())
  })

  it('shows its reason on a tap, until a press elsewhere', async () => {
    render(
      <>
        <Button disabledReason={reason}>Apply</Button>
        <p>Elsewhere</p>
      </>,
    )
    const user = userEvent.setup()
    await user.pointer({ keys: '[TouchA]', target: screen.getByRole('button', { name: 'Apply' }) })
    await waitFor(() => expect(tip()).toBeInTheDocument())
    await user.pointer({ keys: '[TouchA]', target: screen.getByText('Elsewhere') })
    await waitFor(() => expect(tip()).toBeNull())
  })

  it('closes a tapped reason after a few seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      render(<Button disabledReason={reason}>Apply</Button>)
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      await user.pointer({
        keys: '[TouchA]',
        target: screen.getByRole('button', { name: 'Apply' }),
      })
      await waitFor(() => expect(tip()).toBeInTheDocument())
      await act(async () => {
        await vi.advanceTimersByTimeAsync(4_000)
      })
      await waitFor(() => expect(tip()).toBeNull())
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps a reason opened from the keyboard after an earlier tap', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      render(
        <>
          <Button disabledReason={reason}>Apply</Button>
          <p>Elsewhere</p>
        </>,
      )
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
      const button = screen.getByRole('button', { name: 'Apply' })
      await user.pointer({ keys: '[TouchA]', target: button })
      await user.pointer({ keys: '[TouchA]', target: screen.getByText('Elsewhere') })
      await waitFor(() => expect(tip()).toBeNull())
      button.focus()
      await user.keyboard('{Enter}')
      await waitFor(() => expect(tip()).toBeInTheDocument())
      await act(async () => {
        await vi.advanceTimersByTimeAsync(4_000)
      })
      expect(tip()).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('does not submit its form', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <input aria-label="Name" />
        <Button type="submit" disabledReason={reason}>
          Save
        </Button>
      </form>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Name' }), 'x{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('keeps its node, and the focus on it, as its reason comes and goes', async () => {
    const onClick = vi.fn()
    const { rerender } = render(<Button onClick={onClick}>Apply</Button>)
    const button = screen.getByRole('button', { name: 'Apply' })
    button.focus()
    rerender(
      <Button onClick={onClick} disabledReason={reason}>
        Apply
      </Button>,
    )
    expect(screen.getByRole('button', { name: 'Apply' })).toBe(button)
    expect(button).toHaveFocus()
    rerender(<Button onClick={onClick}>Apply</Button>)
    expect(screen.getByRole('button', { name: 'Apply' })).toBe(button)
    expect(button).toHaveFocus()
    expect(button).not.toHaveAttribute('aria-disabled')
    await userEvent.click(button)
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('keeps the caller’s own description beside its reason', () => {
    render(
      <>
        <p id="last-error">The last apply failed.</p>
        <Button disabledReason={reason} aria-describedby="last-error">
          Apply
        </Button>
      </>,
    )
    expect(screen.getByRole('button', { name: 'Apply' })).toHaveAccessibleDescription(
      `The last apply failed. ${reason}`,
    )
  })
})

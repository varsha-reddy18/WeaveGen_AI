import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import Button from '../components/common/Button'
import ConfirmDialog from '../components/common/ConfirmDialog'
import { ToastProvider, useToast } from '../components/common/Toast'
import EmptyState from '../components/common/EmptyState'
import TextilePattern from '../components/common/TextilePattern'

const wrap = ui => render(<MemoryRouter>{ui}</MemoryRouter>)

describe('Button', () => {
  it('calls onClick', async () => {
    const fn = vi.fn(); wrap(<Button onClick={fn}>Save</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(fn).toHaveBeenCalledOnce()
  })
  it('renders a link when `to` is given', () => {
    wrap(<Button to="/signup">Go</Button>)
    expect(screen.getByRole('link', { name: 'Go' })).toHaveAttribute('href', '/signup')
  })
  it('is disabled and busy while loading', () => {
    wrap(<Button loading>Wait</Button>)
    expect(screen.getByRole('button')).toBeDisabled()
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true')
  })
})

describe('ConfirmDialog', () => {
  it('confirms and cancels', async () => {
    const ok = vi.fn(), no = vi.fn()
    wrap(<ConfirmDialog open title="Delete design?" message="This cannot be undone." confirmLabel="Delete" danger onConfirm={ok} onCancel={no} />)
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(ok).toHaveBeenCalledOnce(); expect(no).toHaveBeenCalledOnce()
  })
  it('closes on Escape and renders nothing when closed', async () => {
    const no = vi.fn()
    const { rerender } = wrap(<ConfirmDialog open title="t" message="m" onConfirm={() => {}} onCancel={no} />)
    await userEvent.keyboard('{Escape}')
    expect(no).toHaveBeenCalled()
    rerender(<MemoryRouter><ConfirmDialog open={false} title="t" message="m" /></MemoryRouter>)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('Toast', () => {
  function Demo() { const t = useToast(); return <button onClick={() => t.error('Upload failed')}>go</button> }
  it('shows an error toast as an alert', async () => {
    render(<ToastProvider><Demo /></ToastProvider>)
    await userEvent.click(screen.getByText('go'))
    expect(screen.getByRole('alert')).toHaveTextContent('Upload failed')
  })
})

describe('EmptyState and TextilePattern', () => {
  it('shows title, text and action', () => {
    render(<EmptyState title="No designs yet" text="Generate your first design." action={<a href="/generate">Generate</a>} />)
    expect(screen.getByText('No designs yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Generate' })).toBeInTheDocument()
  })
  it('renders every motif type without crashing', () => {
    for (const type of ['butta', 'diamond', 'paisley', 'geometric', 'temple']) {
      const { container, unmount } = render(<TextilePattern type={type} label={type} />)
      expect(container.querySelector('pattern')).not.toBeNull(); unmount()
    }
  })
})

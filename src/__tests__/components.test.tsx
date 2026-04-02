/**
 * @jest-environment jsdom
 * 
 * React Component Testing Example
 * Demonstrates testing with Testing Library
 */

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'

// Simple test component
const TestButton = ({ 
  onClick, 
  children,
  disabled = false 
}: { 
  onClick?: () => void
  children: React.ReactNode
  disabled?: boolean
}) => (
  <button 
    onClick={onClick} 
    disabled={disabled}
  >
    {children}
  </button>
)

describe('TestButton Component', () => {
  it('should render button with text', () => {
    render(<TestButton>Click Me</TestButton>)

    const button = screen.getByRole('button', { name: /click me/i })
    expect(button).toBeInTheDocument()
  })

  it('should handle click events', async () => {
    const handleClick = jest.fn()
    const user = userEvent.setup()

    render(<TestButton onClick={handleClick}>Click Me</TestButton>)

    const button = screen.getByRole('button', { name: /click me/i })
    await user.click(button)

    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('should be disabled when disabled prop is true', () => {
    render(<TestButton disabled>Click Me</TestButton>)

    const button = screen.getByRole('button', { name: /click me/i })
    expect(button).toBeDisabled()
  })

  it('should not call onClick when disabled', async () => {
    const handleClick = jest.fn()
    const user = userEvent.setup()

    render(
      <TestButton onClick={handleClick} disabled>
        Click Me
      </TestButton>
    )

    const button = screen.getByRole('button', { name: /click me/i })
    await user.click(button)

    expect(handleClick).not.toHaveBeenCalled()
  })
})

// Test a simple form input
const TestInput = ({
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: string
}) => (
  <input
    type={type}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    aria-label="test-input"
  />
)

describe('TestInput Component', () => {
  it('should render input with value', () => {
    render(<TestInput value="test value" onChange={() => {}} />)

    const input = screen.getByRole('textbox')
    expect(input).toBeInTheDocument()
    expect(input).toHaveValue('test value')
  })

  it('should render placeholder text', () => {
    render(
      <TestInput value="" onChange={() => {}} placeholder="Enter text" />
    )

    const input = screen.getByPlaceholderText('Enter text')
    expect(input).toBeInTheDocument()
  })

  it('should handle input changes', async () => {
    const handleChange = jest.fn()
    const user = userEvent.setup()

    render(<TestInput value="" onChange={handleChange} />)

    const input = screen.getByRole('textbox')
    await user.type(input, 'hello')

    expect(handleChange).toHaveBeenCalledTimes(5) // Once per character
  })
})

// Test a simple card component
const TestCard = ({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) => (
  <div role="article" className="card">
    <h2>{title}</h2>
    <div>{children}</div>
  </div>
)

describe('TestCard Component', () => {
  it('should render card with title', () => {
    render(<TestCard title="Test Card">Card content</TestCard>)

    expect(screen.getByRole('article')).toBeInTheDocument()
    expect(screen.getByText('Test Card')).toBeInTheDocument()
  })

  it('should render children', () => {
    render(
      <TestCard title="Test Card">
        <p>Child content</p>
      </TestCard>
    )

    expect(screen.getByText('Child content')).toBeInTheDocument()
  })
})

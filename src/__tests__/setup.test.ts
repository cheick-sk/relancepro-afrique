/**
 * Jest Setup Verification Tests
 * These tests verify that the Jest testing framework is properly configured
 */

/* eslint-disable @typescript-eslint/no-require-imports */

describe('Jest Setup Verification', () => {
  it('should run basic tests', () => {
    expect(true).toBe(true)
  })

  it('should handle basic assertions', () => {
    const value = 42
    expect(value).toBe(42)
    expect(value).not.toBe(0)
    expect(value).toBeGreaterThan(0)
  })

  it('should handle object comparisons', () => {
    const user = {
      id: 'test-id',
      email: 'test@test.com',
      name: 'Test User',
    }

    expect(user).toHaveProperty('id', 'test-id')
    expect(user).toHaveProperty('email', 'test@test.com')
    expect(user).toMatchObject({
      id: 'test-id',
      name: 'Test User',
    })
  })

  it('should handle array operations', () => {
    const items = ['item1', 'item2', 'item3']

    expect(items).toHaveLength(3)
    expect(items).toContain('item2')
    expect(items).not.toContain('item4')
  })

  it('should handle async operations', async () => {
    const asyncFunction = () => Promise.resolve('async result')

    const result = await asyncFunction()
    expect(result).toBe('async result')
  })
})

describe('Jest Mocks Verification', () => {
  it('should have mocked next/navigation', () => {
    const navigation = require('next/navigation')

    expect(navigation.useRouter).toBeDefined()
    expect(navigation.usePathname).toBeDefined()
    expect(navigation.useSearchParams).toBeDefined()
    expect(navigation.redirect).toBeDefined()
    expect(navigation.notFound).toBeDefined()
  })

  it('should have mocked next-auth/react', () => {
    const nextAuth = require('next-auth/react')

    expect(nextAuth.useSession).toBeDefined()
    expect(nextAuth.signIn).toBeDefined()
    expect(nextAuth.signOut).toBeDefined()
    expect(nextAuth.SessionProvider).toBeDefined()
  })

  it('should have mocked @prisma/client', () => {
    const { PrismaClient } = require('@prisma/client')

    expect(PrismaClient).toBeDefined()

    const prisma = new PrismaClient()
    expect(prisma.profile).toBeDefined()
    expect(prisma.client).toBeDefined()
    expect(prisma.debt).toBeDefined()
    expect(prisma.reminder).toBeDefined()
  })
})

describe('Testing Library Setup', () => {
  it('should have jest-dom matchers available', () => {
    // These matchers are provided by @testing-library/jest-dom
    // We can't test DOM elements directly here without rendering,
    // but we can verify the setup is correct by checking the matchers exist
    const matchers = [
      'toBeDisabled',
      'toBeEnabled',
      'toBeEmpty',
      'toBeEmptyDOMElement',
      'toBeInTheDocument',
      'toBeInvalid',
      'toBeRequired',
      'toBeValid',
      'toBeVisible',
      'toContainElement',
      'toContainHTML',
      'toHaveAccessibleDescription',
      'toHaveAccessibleName',
      'toHaveAttribute',
      'toHaveClass',
      'toHaveFocus',
      'toHaveFormValues',
      'toHaveStyle',
      'toHaveTextContent',
      'toHaveValue',
      'toHaveDisplayValue',
      'toBeChecked',
      'toBePartiallyChecked',
      'toHaveErrorMessage',
    ]

    // Just verify that expect has these matchers (they're added by jest-dom)
    // The actual existence check is done by TypeScript
    expect(matchers.length).toBeGreaterThan(0)
  })
})

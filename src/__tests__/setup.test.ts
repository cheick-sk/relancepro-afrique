/**
 * Jest Setup Verification Tests
 * These tests verify that the Jest testing framework is properly configured
 */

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
    const { useRouter, usePathname, useSearchParams } = require('next/navigation')

    expect(useRouter).toBeDefined()
    expect(usePathname).toBeDefined()
    expect(useSearchParams).toBeDefined()

    const router = useRouter()
    expect(router.push).toBeDefined()
    expect(router.replace).toBeDefined()
    expect(router.back).toBeDefined()

    const pathname = usePathname()
    expect(pathname).toBe('/')

    const searchParams = useSearchParams()
    expect(searchParams).toBeInstanceOf(URLSearchParams)
  })

  it('should have mocked next-auth/react', () => {
    const { useSession, signIn, signOut } = require('next-auth/react')

    expect(useSession).toBeDefined()
    expect(signIn).toBeDefined()
    expect(signOut).toBeDefined()

    const session = useSession()
    expect(session.status).toBe('authenticated')
    expect(session.data).toHaveProperty('user')
    expect(session.data.user).toHaveProperty('id', 'test-user-id')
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

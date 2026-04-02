/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Test Utilities for RelancePro Africa
 * 
 * This file provides helper functions and utilities for writing tests
 * with Jest and Testing Library.
 */

import { render, RenderOptions } from '@testing-library/react'
import React, { ReactElement } from 'react'
import { useSession } from 'next-auth/react'
import { PrismaClient } from '@prisma/client'

// Mock modules
jest.mock('next-auth/react')

// =====================================================
// Custom Render with Providers
// =====================================================

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  // Add any provider props here
  session?: {
    user?: {
      id?: string
      email?: string
      name?: string
    }
    status?: 'authenticated' | 'loading' | 'unauthenticated'
  }
}

/**
 * Custom render function that wraps components with necessary providers
 * Use this instead of @testing-library/react's render directly
 */
export function renderWithProviders(
  ui: ReactElement,
  options: CustomRenderOptions = {}
) {
  const { session, ...renderOptions } = options

  // Mock session if provided
  if (session) {
    (useSession as jest.Mock).mockReturnValue({
      data: session.user ? { user: session.user } : null,
      status: session.status || (session.user ? 'authenticated' : 'unauthenticated'),
      update: jest.fn(),
    })
  }

  return render(ui, renderOptions)
}

// =====================================================
// Prisma Mock Helpers
// =====================================================

// Singleton Prisma mock instance
let prismaMock: PrismaClient | null = null

/**
 * Get the mocked Prisma client instance
 */
export function getMockPrisma(): PrismaClient {
  if (!prismaMock) {
    prismaMock = new PrismaClient()
  }
  return prismaMock
}

/**
 * Create a mock for a Prisma model operation
 */
export function mockPrismaOperation(
  model: keyof PrismaClient,
  operation: string,
  result: unknown
) {
  const prisma = getMockPrisma()
  const mock = (prisma[model] as Record<string, jest.Mock>)[operation]
  mock.mockResolvedValue(result)
  return mock
}

/**
 * Reset all Prisma mocks
 */
export function resetPrismaMocks() {
  const prisma = getMockPrisma()
  Object.keys(prisma).forEach((key) => {
    const model = prisma[key as keyof PrismaClient]
    if (typeof model === 'object' && model !== null) {
      Object.keys(model).forEach((operation) => {
        const op = (model as Record<string, unknown>)[operation]
        if (typeof op === 'function' && 'mockClear' in op) {
          (op as jest.Mock).mockClear()
        }
      })
    }
  })
}

// =====================================================
// Mock Data Factories
// =====================================================

/**
 * Create a mock user/profile object
 */
export function createMockUser(overrides = {}) {
  return {
    id: 'test-user-id',
    email: 'test@test.com',
    name: 'Test User',
    companyName: 'Test Company',
    role: 'user',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

/**
 * Create a mock client object
 */
export function createMockClient(overrides = {}) {
  return {
    id: 'test-client-id',
    profileId: 'test-user-id',
    name: 'Test Client',
    email: 'client@test.com',
    phone: '+1234567890',
    company: 'Client Company',
    status: 'active',
    riskScore: 50,
    riskLevel: 'medium',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

/**
 * Create a mock debt object
 */
export function createMockDebt(overrides = {}) {
  return {
    id: 'test-debt-id',
    clientId: 'test-client-id',
    profileId: 'test-user-id',
    reference: 'INV-001',
    description: 'Test debt',
    amount: 1000,
    currency: 'GNF',
    status: 'pending',
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    paidAmount: 0,
    reminderCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

/**
 * Create a mock reminder object
 */
export function createMockReminder(overrides = {}) {
  return {
    id: 'test-reminder-id',
    debtId: 'test-debt-id',
    clientId: 'test-client-id',
    profileId: 'test-user-id',
    type: 'email',
    subject: 'Payment Reminder',
    message: 'Please pay your debt',
    status: 'pending',
    createdAt: new Date(),
    ...overrides,
  }
}

/**
 * Create a mock team object
 */
export function createMockTeam(overrides = {}) {
  return {
    id: 'test-team-id',
    name: 'Test Team',
    ownerId: 'test-user-id',
    subscriptionPlan: 'starter',
    maxMembers: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

// =====================================================
// Wait For Utilities
// =====================================================

/**
 * Wait for a condition to be true
 * Useful for async operations in tests
 */
export function waitForCondition(
  condition: () => boolean,
  timeout = 5000,
  interval = 50
): Promise<void> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now()
    
    const check = () => {
      if (condition()) {
        resolve()
      } else if (Date.now() - startTime > timeout) {
        reject(new Error('Condition not met within timeout'))
      } else {
        setTimeout(check, interval)
      }
    }
    
    check()
  })
}

// =====================================================
// Re-export Testing Library
// =====================================================

export * from '@testing-library/react'
export { default as userEvent } from '@testing-library/user-event'

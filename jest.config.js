/* eslint-disable @typescript-eslint/no-require-imports */
const nextJest = require('next/jest')

const createJestConfig = nextJest({
  dir: './',
})

const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^next-auth$': '<rootDir>/src/__mocks__/next-auth.ts',
    '^next-auth/react$': '<rootDir>/src/__mocks__/next-auth.ts',
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/index.ts',
    '!src/app/**', // Exclude Next.js app router files by default
    '!src/lib/db.ts', // Exclude Prisma client
    '!src/__mocks__/**', // Exclude mocks
  ],
  testMatch: [
    '<rootDir>/src/**/__tests__/**/*.{ts,tsx}',
    '<rootDir>/src/**/*.{spec,test}.{ts,tsx}',
  ],
  testPathIgnorePatterns: [
    '/node_modules/',
    '/.next/',
    '/e2e/',
  ],
  transformIgnorePatterns: [
    'node_modules/(?!(next-auth|@auth|jose|openid-client|@panva|@node-oidc-provider)/)',
  ],
}

module.exports = createJestConfig(customJestConfig)

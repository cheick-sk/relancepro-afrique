// =====================================================
// Mock for next-auth
// =====================================================

import { jest } from '@jest/globals';

// Mock getServerSession
export const getServerSession = jest.fn().mockResolvedValue({
  user: {
    id: 'test-user-id',
    email: 'test@test.com',
    name: 'Test User',
    role: 'user',
  },
  expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
});

// Mock auth options
export const authOptions = {
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [],
  callbacks: {
    jwt: jest.fn(),
    session: jest.fn(),
  },
  secret: 'test-secret',
};

// Mock NextAuth
const NextAuth = jest.fn().mockReturnValue({
  handlers: {
    GET: jest.fn(),
    POST: jest.fn(),
  },
  auth: jest.fn(),
  signIn: jest.fn(),
  signOut: jest.fn(),
});

export default NextAuth;

// React hooks
export const useSession = jest.fn(() => ({
  data: {
    user: {
      id: 'test-user-id',
      email: 'test@test.com',
      name: 'Test User',
    },
  },
  status: 'authenticated',
  update: jest.fn(),
}));

export const signIn = jest.fn();
export const signOut = jest.fn();
export const SessionProvider = ({ children }: { children: React.ReactNode }) => children;

// Default export
export default {
  getServerSession,
  authOptions,
  useSession,
  signIn,
  signOut,
  SessionProvider,
};

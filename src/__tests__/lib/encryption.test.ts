/**
 * Tests for encryption utilities
 */
import {
  encrypt,
  decrypt,
  encryptForStorage,
  decryptFromStorage,
  hashPassword,
} from '@/lib/encryption';

describe('Encryption', () => {
  describe('encrypt and decrypt', () => {
    it('should encrypt a string', () => {
      const text = 'sensitive data';
      const encrypted = encrypt(text);

      expect(encrypted).toBeDefined();
      expect(encrypted).not.toBe(text);
      expect(typeof encrypted).toBe('string');
    });

    it('should produce different ciphertext for same input (due to random IV)', () => {
      const text = 'same text';
      const encrypted1 = encrypt(text);
      const encrypted2 = encrypt(text);

      expect(encrypted1).not.toBe(encrypted2);
    });

    it('should decrypt to original text', () => {
      const originalText = 'my secret password';
      const encrypted = encrypt(originalText);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(originalText);
    });

    it('should handle empty string', () => {
      const originalText = '';
      const encrypted = encrypt(originalText);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(originalText);
    });

    it('should handle special characters', () => {
      const originalText = '!@#$%^&*()_+-=[]{}|;:",.<>?/~`';
      const encrypted = encrypt(originalText);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(originalText);
    });

    it('should handle unicode characters', () => {
      const originalText = 'Héllo Wörld 你好 мир';
      const encrypted = encrypt(originalText);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(originalText);
    });

    it('should handle long strings', () => {
      const originalText = 'a'.repeat(10000);
      const encrypted = encrypt(originalText);
      const decrypted = decrypt(encrypted);

      expect(decrypted).toBe(originalText);
    });

    it('should produce ciphertext in correct format (iv:authTag:encrypted)', () => {
      const encrypted = encrypt('test');
      const parts = encrypted.split(':');

      expect(parts).toHaveLength(3);
      // Each part should be valid hex
      expect(parts[0]).toMatch(/^[0-9a-f]+$/);
      expect(parts[1]).toMatch(/^[0-9a-f]+$/);
      expect(parts[2]).toMatch(/^[0-9a-f]+$/);
    });
  });

  describe('encryptForStorage and decryptFromStorage', () => {
    it('should encrypt and decrypt JSON objects', () => {
      const data = {
        apiKey: 'test-key-123',
        secret: 'my-secret',
        timestamp: Date.now(),
      };

      const encrypted = encryptForStorage(data);
      const decrypted = decryptFromStorage<typeof data>(encrypted);

      expect(decrypted).toEqual(data);
    });

    it('should handle nested objects', () => {
      const data = {
        user: {
          id: 1,
          name: 'Test User',
          settings: {
            theme: 'dark',
            notifications: true,
          },
        },
      };

      const encrypted = encryptForStorage(data);
      const decrypted = decryptFromStorage<typeof data>(encrypted);

      expect(decrypted).toEqual(data);
    });

    it('should handle arrays', () => {
      const data = {
        items: [1, 2, 3, 'four', { five: 5 }],
      };

      const encrypted = encryptForStorage(data);
      const decrypted = decryptFromStorage<typeof data>(encrypted);

      expect(decrypted).toEqual(data);
    });

    it('should handle null values', () => {
      const data = {
        value: null,
        anotherValue: 'not null',
      };

      const encrypted = encryptForStorage(data);
      const decrypted = decryptFromStorage<typeof data>(encrypted);

      expect(decrypted).toEqual(data);
    });
  });

  describe('hashPassword', () => {
    it('should produce a SHA-256 hash', () => {
      const password = 'myPassword123';
      const hash = hashPassword(password);

      // SHA-256 produces 64 character hex string
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]+$/);
    });

    it('should produce same hash for same password', () => {
      const password = 'samePassword';
      const hash1 = hashPassword(password);
      const hash2 = hashPassword(password);

      expect(hash1).toBe(hash2);
    });

    it('should produce different hashes for different passwords', () => {
      const hash1 = hashPassword('password1');
      const hash2 = hashPassword('password2');

      expect(hash1).not.toBe(hash2);
    });

    it('should handle empty string', () => {
      const hash = hashPassword('');
      expect(hash).toHaveLength(64);
    });

    it('should handle special characters', () => {
      const hash = hashPassword('!@#$%^&*()');
      expect(hash).toHaveLength(64);
    });
  });
});

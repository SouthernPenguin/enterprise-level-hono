import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcryptjs';

import { signToken, verifyToken, decodeToken } from '../lib/jwt.js';

describe('JWT Utils', () => {
  const testPayload = { userId: 'test-user-id', email: 'test@example.com' };

  describe('signToken', () => {
    it('should generate a valid JWT token', () => {
      const token = signToken(testPayload);
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });
  });

  describe('verifyToken', () => {
    it('should verify and decode a valid token', () => {
      const token = signToken(testPayload);
      const decoded = verifyToken(token);

      expect(decoded.userId).toBe(testPayload.userId);
      expect(decoded.email).toBe(testPayload.email);
    });

    it('should throw error for invalid token', () => {
      expect(() => verifyToken('invalid-token')).toThrow();
    });
  });

  describe('decodeToken', () => {
    it('should decode token without verification', () => {
      const token = signToken(testPayload);
      const decoded = decodeToken(token);

      expect(decoded?.userId).toBe(testPayload.userId);
      expect(decoded?.email).toBe(testPayload.email);
    });

    it('should return null for invalid token', () => {
      const decoded = decodeToken('invalid');
      expect(decoded).toBeNull();
    });
  });
});

describe('Password Hashing', () => {
  it('should hash password correctly', async () => {
    const password = 'test-password-123';
    const hash = await bcrypt.hash(password, 10);

    expect(hash).toBeDefined();
    expect(hash).not.toBe(password);
  });

  it('should verify password correctly', async () => {
    const password = 'test-password-123';
    const hash = await bcrypt.hash(password, 10);

    const isValid = await bcrypt.compare(password, hash);
    expect(isValid).toBe(true);
  });

  it('should reject wrong password', async () => {
    const password = 'test-password-123';
    const hash = await bcrypt.hash(password, 10);

    const isValid = await bcrypt.compare('wrong-password', hash);
    expect(isValid).toBe(false);
  });
});

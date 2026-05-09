import { expect } from 'chai';
import { validateSignup, validateSignin } from '../src/utils/authHelpers.js';

describe('Auth Helpers', () => {
  describe('validateSignup', () => {
    it('should pass valid signup data', () => {
      const result = validateSignup('test@example.com', 'Password123!', 'Test User');
      expect(result.valid).to.be.true;
      expect(result.errors).to.have.lengthOf(0);
    });

    it('should reject invalid email', () => {
      const result = validateSignup('invalid-email', 'Password123!', 'Test User');
      expect(result.valid).to.be.false;
      expect(result.errors).to.be.an('array').with.length.greaterThan(0);
    });

    it('should reject weak password', () => {
      const result = validateSignup('test@example.com', 'weak', 'Test User');
      expect(result.valid).to.be.false;
      expect(result.errors).to.be.an('array').with.length.greaterThan(0);
    });

    it('should reject empty name', () => {
      const result = validateSignup('test@example.com', 'Password123!', '');
      expect(result.valid).to.be.false;
      expect(result.errors).to.be.an('array').with.length.greaterThan(0);
    });
  });

  describe('validateSignin', () => {
    it('should pass valid signin data', () => {
      const result = validateSignin('test@example.com', 'Password123!');
      expect(result.valid).to.be.true;
      expect(result.errors).to.have.lengthOf(0);
    });

    it('should reject invalid email', () => {
      const result = validateSignin('invalid-email', 'Password123!');
      expect(result.valid).to.be.false;
    });

    it('should reject empty password', () => {
      const result = validateSignin('test@example.com', '');
      expect(result.valid).to.be.false;
    });
  });
});

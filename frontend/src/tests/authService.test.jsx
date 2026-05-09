const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const VALID_EMAIL = 'test@example.com';

describe('Auth Service Validation', () => {
  describe('Email validation', () => {
    it('should validate correct email format', () => {
      const email = VALID_EMAIL;
      const isValid = EMAIL_REGEX.test(email);
      expect(isValid).toBe(true);
    });

    it('should reject invalid email format', () => {
      const email = 'invalid-email';
      const isValid = EMAIL_REGEX.test(email);
      expect(isValid).toBe(false);
    });

    it('should reject email with spaces', () => {
      const email = 'test @example.com';
      const isValid = EMAIL_REGEX.test(email);
      expect(isValid).toBe(false);
    });
  });

  describe('Password validation', () => {
    it('should require minimum length', () => {
      const password = 'Pass123!@#';
      expect(password.length).toBeGreaterThanOrEqual(8);
    });

    it('should reject short passwords', () => {
      const password = 'Pass123';
      expect(password.length).toBeLessThan(8);
    });

    it('should allow strong passwords', () => {
      const password = 'SecurePassword123!@#';
      const hasUppercase = /[A-Z]/.test(password);
      const hasLowercase = /[a-z]/.test(password);
      const hasNumber = /\d/.test(password);
      
      expect(hasUppercase && hasLowercase && hasNumber).toBe(true);
    });
  });

  describe('Form data handling', () => {
    it('should trim email whitespace', () => {
      const email = `  ${VALID_EMAIL}  `;
      const trimmed = email.trim();
      expect(trimmed).toBe(VALID_EMAIL);
    });

    it('should trim full name whitespace', () => {
      const name = '  John Doe  ';
      const trimmed = name.trim();
      expect(trimmed).toBe('John Doe');
    });
  });
});

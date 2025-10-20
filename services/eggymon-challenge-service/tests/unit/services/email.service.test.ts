/**
 * Unit Tests for Email Service
 * 
 * Tests email notification system including:
 * - Email templates (approval, rejection, payment, reminders)
 * - Template variable substitution
 * - Graceful failure handling
 * - SMTP error handling
 */

import { EmailService } from '../../../src/services/email.service';

// Mock nodemailer
const mockSendMail = jest.fn();
jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => ({
    sendMail: mockSendMail
  }))
}));

describe('EmailService', () => {
  let emailService: EmailService;

  beforeEach(() => {
    emailService = new EmailService();
    mockSendMail.mockClear();
  });

  describe('sendEmail', () => {
    it('should send email successfully', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'test-message-id' });

      const result = await emailService.sendEmail({
        to: 'test@example.com',
        subject: 'Test Email',
        html: '<p>Test content</p>'
      });

      expect(result).toBe(true);
      expect(mockSendMail).toHaveBeenCalledWith({
        from: expect.any(String),
        to: 'test@example.com',
        subject: 'Test Email',
        html: '<p>Test content</p>',
        text: undefined
      });
    });

    it('should return false on SMTP failure (graceful degradation)', async () => {
      mockSendMail.mockRejectedValue(new Error('SMTP connection failed'));

      const result = await emailService.sendEmail({
        to: 'test@example.com',
        subject: 'Test Email',
        html: '<p>Test</p>'
      });

      expect(result).toBe(false);
      // Should not throw error - graceful failure
    });

    it('should log error but not throw on failure', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      mockSendMail.mockRejectedValue(new Error('Network error'));

      const result = await emailService.sendEmail({
        to: 'test@example.com',
        subject: 'Test',
        html: 'Test'
      });

      expect(result).toBe(false);
      expect(consoleErrorSpy).toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
    });
  });

  describe('sendRegistrationApprovalEmail', () => {
    it('should send approval email with correct template', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'approval-email-id' });

      const result = await emailService.sendRegistrationApprovalEmail({
        to: 'participant@example.com',
        participantName: 'John Doe',
        challengeTitle: 'Amazing Challenge',
        challengeId: 'challenge-123'
      });

      expect(result).toBe(true);
      expect(mockSendMail).toHaveBeenCalled();
      
      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.to).toBe('participant@example.com');
      expect(callArgs.subject).toContain('Approved');
      expect(callArgs.subject).toContain('Amazing Challenge');
      expect(callArgs.html).toContain('John Doe');
      expect(callArgs.html).toContain('Amazing Challenge');
    });

    it('should include admin notes in email when provided', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'test-id' });

      await emailService.sendRegistrationApprovalEmail({
        to: 'test@example.com',
        participantName: 'Test User',
        challengeTitle: 'Test Challenge',
        challengeId: 'test-id',
        adminNotes: 'Impressed by your portfolio'
      });

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.html).toContain('Admin Notes:');
      expect(callArgs.html).toContain('Impressed by your portfolio');
    });

    it('should not include admin notes section when not provided', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'test-id' });

      await emailService.sendRegistrationApprovalEmail({
        to: 'test@example.com',
        participantName: 'Test User',
        challengeTitle: 'Test Challenge',
        challengeId: 'test-id'
      });

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.html).not.toContain('Admin Notes:');
    });

    it('should return false on failure without throwing', async () => {
      mockSendMail.mockRejectedValue(new Error('SMTP error'));

      const result = await emailService.sendRegistrationApprovalEmail({
        to: 'test@example.com',
        participantName: 'Test',
        challengeTitle: 'Test',
        challengeId: 'test'
      });

      expect(result).toBe(false);
    });
  });

  describe('sendRegistrationRejectionEmail', () => {
    it('should send rejection email with correct template', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'rejection-email-id' });

      const result = await emailService.sendRegistrationRejectionEmail({
        to: 'participant@example.com',
        participantName: 'Jane Doe',
        challengeTitle: 'Cool Challenge',
        challengeId: 'challenge-456'
      });

      expect(result).toBe(true);
      expect(mockSendMail).toHaveBeenCalled();
      
      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.to).toBe('participant@example.com');
      expect(callArgs.subject).toContain('Cool Challenge');
      expect(callArgs.html).toContain('Jane Doe');
    });

    it('should include admin notes explaining rejection reason', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'test-id' });

      await emailService.sendRegistrationRejectionEmail({
        to: 'test@example.com',
        participantName: 'Test User',
        challengeTitle: 'Test Challenge',
        challengeId: 'test-id',
        adminNotes: 'Does not meet experience requirements'
      });

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.html).toContain('Admin Notes:');
      expect(callArgs.html).toContain('Does not meet experience requirements');
    });
  });

  describe('sendPaymentRequestEmail', () => {
    it('should send payment request email with payment instructions', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'payment-email-id' });

      const result = await emailService.sendPaymentRequestEmail({
        to: 'participant@example.com',
        participantName: 'Test User',
        challengeTitle: 'Premium Challenge',
        challengeId: 'challenge-789',
        entryFee: 50.00,
        paymentInstructions: 'Send USDC to address 0x123...'
      });

      expect(result).toBe(true);
      expect(mockSendMail).toHaveBeenCalled();
      
      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.to).toBe('participant@example.com');
      expect(callArgs.subject).toContain('Payment');
      expect(callArgs.html).toContain('$50');
      expect(callArgs.html).toContain('Send USDC to address 0x123...');
    });

    it('should format entry fee correctly in email', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'test-id' });

      await emailService.sendPaymentRequestEmail({
        to: 'test@example.com',
        participantName: 'Test',
        challengeTitle: 'Test',
        challengeId: 'test',
        entryFee: 99.99,
        paymentInstructions: 'Instructions'
      });

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.html).toContain('99.99');
    });
  });

  describe('Template Variable Substitution', () => {
    it('should replace all template variables correctly', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'test-id' });

      await emailService.sendRegistrationApprovalEmail({
        to: 'user@example.com',
        participantName: 'Alice',
        challengeTitle: 'Design Contest',
        challengeId: 'design-123',
        adminNotes: 'Excellent portfolio'
      });

      const callArgs = mockSendMail.mock.calls[0][0];
      
      // Verify all variables replaced
      expect(callArgs.html).toContain('Alice');
      expect(callArgs.html).toContain('Design Contest');
      expect(callArgs.html).toContain('Excellent portfolio');
      
      // Should not contain template placeholders
      expect(callArgs.html).not.toContain('${');
      expect(callArgs.html).not.toContain('}');
    });

    it('should handle special characters in variables', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'test-id' });

      await emailService.sendRegistrationApprovalEmail({
        to: 'test@example.com',
        participantName: "John O'Brien",
        challengeTitle: 'Contest & Challenge "2025"',
        challengeId: 'test',
        adminNotes: 'Great work! <3'
      });

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.html).toContain("John O'Brien");
      expect(callArgs.html).toContain('Contest & Challenge "2025"');
    });
  });

  describe('Error Handling', () => {
    it('should not throw on network errors', async () => {
      mockSendMail.mockRejectedValue(new Error('Network unreachable'));

      await expect(
        emailService.sendEmail({
          to: 'test@example.com',
          subject: 'Test',
          html: 'Test'
        })
      ).resolves.toBe(false);
    });

    it('should not throw on authentication errors', async () => {
      mockSendMail.mockRejectedValue(new Error('Invalid credentials'));

      await expect(
        emailService.sendRegistrationApprovalEmail({
          to: 'test@example.com',
          participantName: 'Test',
          challengeTitle: 'Test',
          challengeId: 'test'
        })
      ).resolves.toBe(false);
    });

    it('should not throw on timeout errors', async () => {
      mockSendMail.mockRejectedValue(new Error('Connection timeout'));

      await expect(
        emailService.sendPaymentRequestEmail({
          to: 'test@example.com',
          participantName: 'Test',
          challengeTitle: 'Test',
          challengeId: 'test',
          entryFee: 50,
          paymentInstructions: 'Test'
        })
      ).resolves.toBe(false);
    });
  });

  describe('Email Content Validation', () => {
    it('should include required sections in approval email', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'test-id' });

      await emailService.sendRegistrationApprovalEmail({
        to: 'test@example.com',
        participantName: 'Test User',
        challengeTitle: 'Test Challenge',
        challengeId: 'test-id'
      });

      const callArgs = mockSendMail.mock.calls[0][0];
      
      // Required sections
      expect(callArgs.html).toContain('Congratulations');
      expect(callArgs.html).toContain('approved');
      expect(callArgs.html).toContain('Next Steps');
      expect(callArgs.html).toContain('NEXTVISIONS.AI');
    });

    it('should include required sections in rejection email', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'test-id' });

      await emailService.sendRegistrationRejectionEmail({
        to: 'test@example.com',
        participantName: 'Test User',
        challengeTitle: 'Test Challenge',
        challengeId: 'test-id'
      });

      const callArgs = mockSendMail.mock.calls[0][0];
      
      // Should be professional and helpful
      expect(callArgs.html).toContain('Test User');
      expect(callArgs.html).toContain('Test Challenge');
    });

    it('should include payment instructions in payment email', async () => {
      mockSendMail.mockResolvedValue({ messageId: 'test-id' });

      const paymentInstructions = `
        Payment Method: USDC on Polygon
        Address: 0xABC123...
        Reference: Challenge-123
      `;

      await emailService.sendPaymentRequestEmail({
        to: 'test@example.com',
        participantName: 'Test User',
        challengeTitle: 'Premium Challenge',
        challengeId: 'challenge-id',
        entryFee: 100.00,
        paymentInstructions
      });

      const callArgs = mockSendMail.mock.calls[0][0];
      expect(callArgs.html).toContain('Payment Method: USDC on Polygon');
      expect(callArgs.html).toContain('0xABC123...');
    });
  });
});


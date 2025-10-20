/**
 * Email Service
 * Handles sending email notifications for challenge registration
 */

import nodemailer from 'nodemailer';

export interface EmailData {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface RegistrationApprovalEmail {
  to: string;
  participantName: string;
  challengeTitle: string;
  challengeId: string;
  adminNotes?: string;
}

export interface RegistrationRejectionEmail {
  to: string;
  participantName: string;
  challengeTitle: string;
  challengeId: string;
  adminNotes?: string;
}

export interface PaymentRequestEmail {
  to: string;
  participantName: string;
  challengeTitle: string;
  challengeId: string;
  entryFee: number;
  paymentInstructions: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  /**
   * Send email
   */
  async sendEmail(emailData: EmailData): Promise<boolean> {
    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM || 'noreply@nextvisions.ai',
        to: emailData.to,
        subject: emailData.subject,
        html: emailData.html,
        text: emailData.text,
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('Email sent successfully:', result.messageId);
      return true;
    } catch (error) {
      console.error('Failed to send email:', error);
      return false;
    }
  }

  /**
   * Send registration approval email
   */
  async sendRegistrationApprovalEmail(data: RegistrationApprovalEmail): Promise<boolean> {
    const subject = `🎉 Registration Approved - ${data.challengeTitle}`;
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Registration Approved</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: white; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; background: #28a745; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Congratulations!</h1>
            <p>Your registration has been approved</p>
          </div>
          <div class="content">
            <h2>Hello ${data.participantName},</h2>
            <p>Great news! Your registration request for <strong>${data.challengeTitle}</strong> has been approved by our administrators.</p>

            <p>You are now officially registered for the challenge and can start preparing your submission when the submission period opens.</p>

            ${data.adminNotes ? `<div style="background: #f8f9fa; padding: 15px; border-left: 4px solid #28a745; margin: 20px 0;">
              <strong>Admin Notes:</strong><br>
              ${data.adminNotes}
            </div>` : ''}

            <p><strong>Next Steps:</strong></p>
            <ul>
              <li>Monitor the challenge page for submission deadlines</li>
              <li>Prepare your creative work according to the challenge guidelines</li>
              <li>Submit your entry when the submission period opens</li>
            </ul>

            <p>If you have any questions, feel free to contact our support team.</p>

            <p>Best regards,<br>The NEXTVISIONS.AI Team</p>
          </div>
          <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
            <p>© 2025 NEXTVISIONS.AI. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({
      to: data.to,
      subject,
      html,
    });
  }

  /**
   * Send registration rejection email
   */
  async sendRegistrationRejectionEmail(data: RegistrationRejectionEmail): Promise<boolean> {
    const subject = `Registration Update - ${data.challengeTitle}`;
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Registration Update</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: white; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 10px 10px; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Registration Update</h1>
          </div>
          <div class="content">
            <h2>Hello ${data.participantName},</h2>
            <p>We regret to inform you that your registration request for <strong>${data.challengeTitle}</strong> could not be approved at this time.</p>

            ${data.adminNotes ? `<div style="background: #f8f9fa; padding: 15px; border-left: 4px solid #dc3545; margin: 20px 0;">
              <strong>Admin Notes:</strong><br>
              ${data.adminNotes}
            </div>` : ''}

            <p><strong>What you can do:</strong></p>
            <ul>
              <li>Check other challenges that might be a better fit for your skills</li>
              <li>Improve your registration information for future applications</li>
              <li>Contact our support team if you have questions about the decision</li>
            </ul>

            <p>We appreciate your interest in our platform and hope to see you in future challenges.</p>

            <p>Best regards,<br>The NEXTVISIONS.AI Team</p>
          </div>
          <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
            <p>© 2025 NEXTVISIONS.AI. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({
      to: data.to,
      subject,
      html,
    });
  }

  /**
   * Send payment request email (when registration is approved)
   */
  async sendPaymentRequestEmail(data: PaymentRequestEmail): Promise<boolean> {
    const subject = `💳 Payment Required - ${data.challengeTitle}`;
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Payment Required</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #ffc107 0%, #fd7e14 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: white; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 10px 10px; }
          .payment-box { background: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 5px; margin: 20px 0; }
          .button { display: inline-block; background: #007bff; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 10px 0; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>💳 Payment Required</h1>
            <p>Complete your registration</p>
          </div>
          <div class="content">
            <h2>Hello ${data.participantName},</h2>
            <p>Congratulations! Your registration for <strong>${data.challengeTitle}</strong> has been approved.</p>

            <div class="payment-box">
              <h3>Payment Details</h3>
              <p><strong>Entry Fee:</strong> $${data.entryFee.toFixed(2)} USD</p>
              <p><strong>Challenge:</strong> ${data.challengeTitle}</p>
            </div>

            <p><strong>Payment Instructions:</strong></p>
            <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0;">
              ${data.paymentInstructions.replace(/\n/g, '<br>')}
            </div>

            <p><strong>Important:</strong></p>
            <ul>
              <li>Payment must be completed within 7 days to secure your spot</li>
              <li>Keep your payment receipt for your records</li>
              <li>Contact support if you encounter any payment issues</li>
            </ul>

            <p>Once payment is confirmed, you'll receive a confirmation email and be able to submit your challenge entry.</p>

            <p>Best regards,<br>The NEXTVISIONS.AI Team</p>
          </div>
          <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
            <p>© 2025 NEXTVISIONS.AI. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return this.sendEmail({
      to: data.to,
      subject,
      html,
    });
  }
}

export const emailService = new EmailService();

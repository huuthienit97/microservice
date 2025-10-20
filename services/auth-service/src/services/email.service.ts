// ============================================================================
// EMAIL SERVICE - Using Mailgun SMTP
// ============================================================================

import nodemailer from 'nodemailer';
import { emailConfig } from '../config';

export interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: emailConfig.smtp.host,
      port: emailConfig.smtp.port,
      secure: emailConfig.smtp.secure,
      auth: {
        user: emailConfig.smtp.auth.user,
        pass: emailConfig.smtp.auth.pass
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    // Verify connection
    this.verifyConnection();
  }

  private async verifyConnection(): Promise<void> {
    try {
      await this.transporter.verify();
      console.log('✅ Email service connected successfully (Mailgun SMTP)');
    } catch (error) {
      console.error('❌ Email service connection failed:', error);
    }
  }

  // ============================================================================
  // CORE EMAIL SENDING
  // ============================================================================

  async sendEmail(options: SendEmailOptions): Promise<boolean> {
    try {
      const mailOptions = {
        from: `${emailConfig.from.name} <${emailConfig.from.email}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || this.stripHtml(options.html)
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('✅ Email sent successfully:', result.messageId);
      return true;
    } catch (error) {
      console.error('❌ Failed to send email:', error);
      return false;
    }
  }

  // ============================================================================
  // EMAIL VERIFICATION
  // ============================================================================

  async sendEmailVerification(email: string, firstName: string, verificationToken: string): Promise<boolean> {
    const verificationUrl = `${process.env.CLIENT_URL || 'http://localhost:3001'}/auth/verify-email?token=${verificationToken}`;
    
    const template = this.getEmailVerificationTemplate(firstName, verificationUrl);
    
    return this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  async sendEmailVerificationSuccess(email: string, firstName: string): Promise<boolean> {
    const template = this.getEmailVerificationSuccessTemplate(firstName);
    
    return this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  // ============================================================================
  // PASSWORD RESET
  // ============================================================================

  async sendPasswordReset(email: string, firstName: string, resetToken: string): Promise<boolean> {
    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:3001'}/auth/reset-password?token=${resetToken}`;
    
    const template = this.getPasswordResetTemplate(firstName, resetUrl);
    
    return this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  async sendPasswordResetSuccess(email: string, firstName: string): Promise<boolean> {
    const template = this.getPasswordResetSuccessTemplate(firstName);
    
    return this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text
    });
  }

  // ============================================================================
  // EMAIL TEMPLATES
  // ============================================================================

  private getEmailVerificationTemplate(firstName: string, verificationUrl: string): EmailTemplate {
    const subject = '🔒 Xác thực địa chỉ email của bạn';
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Verification</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 40px; border-radius: 0 0 10px 10px; }
          .button { background: #007bff; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; margin: 20px 0; font-weight: bold; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
          .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔒 Xác thực Email</h1>
            <p>Chào mừng bạn đến với Cobic!</p>
          </div>
          <div class="content">
            <h2>Xin chào ${firstName}!</h2>
            <p>Cảm ơn bạn đã đăng ký tài khoản với chúng tôi. Để hoàn tất quá trình đăng ký, vui lòng xác thực địa chỉ email của bạn bằng cách nhấp vào nút bên dưới:</p>
            
            <div style="text-align: center;">
              <a href="${verificationUrl}" class="button">✅ Xác Thực Email</a>
            </div>
            
            <div class="warning">
              <strong>⚠️ Lưu ý:</strong>
              <ul>
                <li>Link xác thực có hiệu lực trong vòng 24 giờ</li>
                <li>Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email</li>
                <li>Không chia sẻ link này với bất kỳ ai</li>
              </ul>
            </div>
            
            <p>Nếu nút không hoạt động, bạn có thể copy và paste link sau vào trình duyệt:</p>
            <p style="word-break: break-all; background: #e9ecef; padding: 10px; border-radius: 5px;">
              ${verificationUrl}
            </p>
            
            <p>Trân trọng,<br><strong>Đội ngũ Cobic</strong></p>
          </div>
          <div class="footer">
            <p>Email này được gửi tự động, vui lòng không reply.</p>
            <p>&copy; 2024 Cobic. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      Xác thực Email - Cobic
      
      Xin chào ${firstName}!
      
      Cảm ơn bạn đã đăng ký tài khoản với chúng tôi. Để hoàn tất quá trình đăng ký, vui lòng xác thực địa chỉ email của bạn bằng cách truy cập link sau:
      
      ${verificationUrl}
      
      Link xác thực có hiệu lực trong vòng 24 giờ.
      
      Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.
      
      Trân trọng,
      Đội ngũ Cobic
    `;

    return { subject, html, text };
  }

  private getEmailVerificationSuccessTemplate(firstName: string): EmailTemplate {
    const subject = '✅ Email đã được xác thực thành công';
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Email Verified Successfully</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 40px; border-radius: 0 0 10px 10px; }
          .success { background: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 5px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>✅ Xác Thực Thành Công!</h1>
            <p>Email của bạn đã được xác thực</p>
          </div>
          <div class="content">
            <h2>Xin chào ${firstName}!</h2>
            <div class="success">
              <strong>🎉 Chúc mừng!</strong> Email của bạn đã được xác thực thành công.
            </div>
            <p>Bây giờ bạn có thể:</p>
            <ul>
              <li>✅ Đăng nhập vào tài khoản</li>
              <li>✅ Sử dụng đầy đủ các tính năng</li>
              <li>✅ Nhận thông báo quan trọng</li>
            </ul>
            <p>Cảm ơn bạn đã tham gia cộng đồng Cobic!</p>
            <p>Trân trọng,<br><strong>Đội ngũ Cobic</strong></p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      Email Đã Được Xác Thực - Cobic
      
      Xin chào ${firstName}!
      
      Chúc mừng! Email của bạn đã được xác thực thành công.
      
      Bây giờ bạn có thể đăng nhập và sử dụng đầy đủ các tính năng.
      
      Cảm ơn bạn đã tham gia cộng đồng Cobic!
      
      Trân trọng,
      Đội ngũ Cobic
    `;

    return { subject, html, text };
  }

  private getPasswordResetTemplate(firstName: string, resetUrl: string): EmailTemplate {
    const subject = '🔐 Đặt lại mật khẩu của bạn';
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Password Reset</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #dc3545 0%, #fd7e14 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 40px; border-radius: 0 0 10px 10px; }
          .button { background: #dc3545; color: white; padding: 15px 30px; text-decoration: none; border-radius: 25px; display: inline-block; margin: 20px 0; font-weight: bold; }
          .warning { background: #f8d7da; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔐 Đặt Lại Mật Khẩu</h1>
            <p>Yêu cầu khôi phục mật khẩu</p>
          </div>
          <div class="content">
            <h2>Xin chào ${firstName}!</h2>
            <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Nếu đây là yêu cầu của bạn, vui lòng nhấp vào nút bên dưới:</p>
            
            <div style="text-align: center;">
              <a href="${resetUrl}" class="button">🔐 Đặt Lại Mật Khẩu</a>
            </div>
            
            <div class="warning">
              <strong>⚠️ Quan trọng:</strong>
              <ul>
                <li>Link đặt lại mật khẩu có hiệu lực trong vòng 1 giờ</li>
                <li>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này</li>
                <li>Không chia sẻ link này với bất kỳ ai</li>
                <li>Liên hệ với chúng tôi ngay nếu bạn nghi ngờ tài khoản bị xâm nhập</li>
              </ul>
            </div>
            
            <p>Nếu nút không hoạt động, bạn có thể copy và paste link sau vào trình duyệt:</p>
            <p style="word-break: break-all; background: #e9ecef; padding: 10px; border-radius: 5px;">
              ${resetUrl}
            </p>
            
            <p>Trân trọng,<br><strong>Đội ngũ Cobic</strong></p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      Đặt Lại Mật Khẩu - Cobic
      
      Xin chào ${firstName}!
      
      Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Nếu đây là yêu cầu của bạn, vui lòng truy cập link sau:
      
      ${resetUrl}
      
      Link đặt lại mật khẩu có hiệu lực trong vòng 1 giờ.
      
      Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.
      
      Trân trọng,
      Đội ngũ Cobic
    `;

    return { subject, html, text };
  }

  private getPasswordResetSuccessTemplate(firstName: string): EmailTemplate {
    const subject = '✅ Mật khẩu đã được cập nhật thành công';
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Password Reset Success</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #28a745 0%, #20c997 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 40px; border-radius: 0 0 10px 10px; }
          .success { background: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 5px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>✅ Mật Khẩu Đã Cập Nhật!</h1>
            <p>Tài khoản của bạn đã được bảo mật</p>
          </div>
          <div class="content">
            <h2>Xin chào ${firstName}!</h2>
            <div class="success">
              <strong>🎉 Thành công!</strong> Mật khẩu của bạn đã được cập nhật thành công.
            </div>
            <p><strong>Thông tin bảo mật:</strong></p>
            <ul>
              <li>✅ Mật khẩu mới đã được áp dụng</li>
              <li>✅ Tất cả phiên đăng nhập cũ đã được đăng xuất</li>
              <li>✅ Tài khoản của bạn đã được bảo mật</li>
            </ul>
            <p>Nếu bạn không thực hiện thay đổi này, vui lòng liên hệ với chúng tôi ngay lập tức.</p>
            <p>Trân trọng,<br><strong>Đội ngũ Cobic</strong></p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
      Mật Khẩu Đã Cập Nhật - Cobic
      
      Xin chào ${firstName}!
      
      Mật khẩu của bạn đã được cập nhật thành công.
      
      Thông tin bảo mật:
      - Mật khẩu mới đã được áp dụng
      - Tất cả phiên đăng nhập cũ đã được đăng xuất
      - Tài khoản của bạn đã được bảo mật
      
      Nếu bạn không thực hiện thay đổi này, vui lòng liên hệ với chúng tôi ngay lập tức.
      
      Trân trọng,
      Đội ngũ Cobic
    `;

    return { subject, html, text };
  }

  // ============================================================================
  // UTILITIES
  // ============================================================================

  private stripHtml(html: string): string {
    return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }
}

// Export singleton
export const emailService = new EmailService(); 
import nodemailer from 'nodemailer';
import { EmailConfig } from '@shared/schema';

interface EmailParams {
  to: string;
  subject: string;
  html: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private emailConfig: EmailConfig | null = null;

  constructor() {
    // Auto-initialize with environment variables if available
    this.initializeFromEnvironment();
  }

  private initializeFromEnvironment() {
    const gmailEmail = process.env.Email;
    const gmailAppPassword = process.env.App_Password;

    if (gmailEmail && gmailAppPassword) {
      console.log('Initializing Gmail service with environment credentials...');
      const envConfig: EmailConfig = {
        id: 'env-config',
        senderEmail: gmailEmail,
        appPassword: gmailAppPassword,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.setConfig(envConfig);
      console.log(`Gmail service configured with email: ${gmailEmail}`);
    } else {
      console.log('Gmail environment variables not found. Email service will need manual configuration.');
    }
  }

  setConfig(config: EmailConfig) {
    this.emailConfig = config;
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: config.senderEmail,
        pass: config.appPassword, // Gmail app password
      },
    });
  }

  isConfigured(): boolean {
    return this.transporter !== null && this.emailConfig !== null;
  }

  async sendEmail({ to, subject, html }: EmailParams): Promise<boolean> {
    if (!this.transporter || !this.emailConfig) {
      throw new Error('Email service not configured. Please ensure Gmail credentials are set in environment variables or configure via admin panel.');
    }

    try {
      const info = await this.transporter.sendMail({
        from: `"Apex Career Academy" <${this.emailConfig.senderEmail}>`,
        to,
        subject,
        html,
      });

      console.log('Email sent successfully:', info.messageId);
      return true;
    } catch (error) {
      console.error('Failed to send email:', error);
      return false;
    }
  }

  generateOTP(): string {
    // Generate a 6-digit OTP
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  generateOTPEmailHTML(otp: string, userEmail: string): string {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Verification - Apex Career Academy</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { text-align: center; background: linear-gradient(135deg, #8B5CF6, #3B82F6); color: white; padding: 30px; border-radius: 8px 8px 0 0; }
          .content { background: #f8f9fa; padding: 40px; border-radius: 0 0 8px 8px; }
          .otp-box { background: white; border: 2px solid #8B5CF6; border-radius: 8px; padding: 20px; text-align: center; margin: 30px 0; }
          .otp-code { font-size: 36px; font-weight: bold; color: #8B5CF6; letter-spacing: 8px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; font-size: 14px; color: #666; }
          .warning { background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 4px; padding: 15px; margin: 20px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎓 Apex Career Academy</h1>
            <p>Email Verification Required</p>
          </div>
          <div class="content">
            <h2>Hello there!</h2>
            <p>We received a request to verify your email address <strong>${userEmail}</strong> for your Apex Career Academy account.</p>
            
            <div class="otp-box">
              <h3>Your Verification Code</h3>
              <div class="otp-code">${otp}</div>
              <p><strong>This code will expire in 10 minutes</strong></p>
            </div>
            
            <p>Please enter this code in the verification form to complete your account registration.</p>
            
            <div class="warning">
              <strong>⚠️ Security Notice:</strong> If you didn't request this verification, please ignore this email. Never share this code with anyone.
            </div>
            
            <p>Having trouble? Contact our support team for assistance.</p>
          </div>
          <div class="footer">
            <p>© 2024 Apex Career Academy Sohaya | Educational Excellence for Madhya Pradesh</p>
            <p>This email was sent to verify your account. Please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

export const emailService = new EmailService();
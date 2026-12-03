import { logger } from "@/app/common/utils/logger.js";
import {
  APP_NAME,
  SMTP_FROM,
  SMTP_HOST,
  SMTP_PASS,
  SMTP_PORT,
  SMTP_USER,
} from "@/config/env.config.js";
import nodemailer from "nodemailer";

interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

const isSmtpConfigured = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS);

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    })
  : null;

export const sendEmail = async (options: SendEmailOptions): Promise<void> => {
  if (!transporter) {
    logger.info(
      { to: options.to, subject: options.subject },
      "SMTP is not configured; email delivery skipped in current environment",
    );
    return;
  }

  await transporter.sendMail({
    from: SMTP_FROM ?? `"${APP_NAME}" <${SMTP_USER}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });
};

export const sendVerificationEmail = async (
  to: string,
  otp: string,
  firstName: string,
): Promise<void> => {
  const subject = `${APP_NAME} - Verify your email`;
  const text = `Hi ${firstName},\n\nYour email verification code is: ${otp}\nThis code will expire in 15 minutes.\n`;
  const html = `
    <p>Hi ${firstName},</p>
    <p>Your email verification code is: <strong>${otp}</strong></p>
    <p>This code will expire in 15 minutes.</p>
  `;

  await sendEmail({ to, subject, text, html });
};

export const sendPasswordResetEmail = async (
  to: string,
  otp: string,
  firstName: string,
): Promise<void> => {
  const subject = `${APP_NAME} - Password Reset Code`;
  const text = `Hi ${firstName},\n\nYour password reset code is: ${otp}\nThis code will expire in 10 minutes. If you did not request this, please ignore this email.\n`;
  const html = `
    <p>Hi ${firstName},</p>
    <p>Your password reset code is: <strong>${otp}</strong></p>
    <p>This code will expire in 10 minutes. If you did not request this, please ignore this email.</p>
  `;

  await sendEmail({ to, subject, text, html });
};

import nodemailer from 'nodemailer';
import { config } from '../config.js';

let transport = null;
if (config.smtp.host) {
  transport = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: config.smtp.user ? { user: config.smtp.user, pass: config.smtp.pass } : undefined,
  });
}

export const mailConfigured = Boolean(transport);

export async function sendVerificationEmail(user, link) {
  const subject = 'Confirm your MoveOut account';
  const text = `Hi ${user.name},\n\nConfirm your @illinois.edu address to start posting and messaging on MoveOut:\n${link}\n\nThis link expires in ${config.verifyTtlHours} hours. If you didn't sign up, you can ignore this email.`;
  if (!transport) {
    console.log(`\n[mail] No SMTP server configured. Verification link for ${user.email}:\n${link}\n`);
    return;
  }
  await transport.sendMail({ from: config.smtp.from, to: user.email, subject, text });
}

// Sends inquiry notifications through Gmail (same setup as Nexus Reforged).
// Needs GMAIL_USER + GMAIL_APP_PASSWORD. Without them, inquiries are still
// saved and shown in /admin; only the email is skipped.
import nodemailer from 'nodemailer';

let transporter;
function getTransporter() {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return null;
  transporter ||= nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
  });
  return transporter;
}

export async function sendInquiryEmail(q) {
  const t = getTransporter();
  if (!t) return false;
  const where = q.region === 'ph' ? 'Philippines' : 'International';
  const lines = [
    `Name: ${q.name}`,
    `Email: ${q.email}`,
    `Region: ${where}`,
    q.project_type && `Project type: ${q.project_type}`,
    q.budget && `Budget: ${q.budget}`,
    q.timeline && `Timeline: ${q.timeline}`,
    q.facebook && `Facebook / Messenger: ${q.facebook}`,
    '',
    q.message,
    '',
    '— Sent from the "Start a freelance project" form on your portfolio. Reply to this email to answer the client.',
  ].filter((l) => l !== null && l !== undefined && l !== false);

  await t.sendMail({
    from: `"Portfolio inquiries" <${process.env.GMAIL_USER}>`,
    to: process.env.INQUIRY_TO || process.env.GMAIL_USER,
    replyTo: { name: q.name, address: q.email },
    subject: `New project inquiry (${where}): ${q.project_type || 'General'} from ${q.name}`,
    text: lines.join('\n'),
  });
  return true;
}

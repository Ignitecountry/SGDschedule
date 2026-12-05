// lib/email.js
import { db } from "../db.js";

async function sendEmail(to, subject, html) {
  const user = await db
    .prepare("SELECT email_notifications FROM users WHERE email=?")
    .get(to);
  if (user && !user.email_notifications) return;

  if (!process.env.RESEND_API_KEY) {
    console.log(`[email] → ${to}: ${subject}`);
    return;
  }
  const { Resend } = await import("resend");
  const resend = new Resend(process.env.RESEND_API_KEY);
  await resend.emails.send({
    from: "Scheduler <noreply@yourdomain.com>",
    to, subject, html,
  });
}

export async function emailStaff(subject, body, excludeId = -1) {
  const staff = await db
    .prepare("SELECT email FROM users WHERE role != 'manager' AND id != ?")
    .all(excludeId);
  await Promise.all(staff.map((s) => sendEmail(s.email, subject, body)));
}

export async function emailManagers(subject, body) {
  const mgrs = await db.prepare("SELECT email FROM users WHERE role = 'manager'").all();
  await Promise.all(mgrs.map((m) => sendEmail(m.email, subject, body)));
}
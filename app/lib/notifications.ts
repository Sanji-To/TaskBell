import { db } from "./db";
import { userNotificationSettings, user } from "@/src/db/schema";
import { eq } from "drizzle-orm";
import nodemailer from "nodemailer";

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    console.warn("[EMAIL] SMTP not configured, email sending disabled");
    return null;
  }

  transporter = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
  return transporter;
}

export async function notifyTaskAssigned(
  taskTitle: string,
  taskId: string,
  assigneeId: string,
  assignerName: string,
) {
  // Get assignee info
  const assignee = await db
    .select({ name: user.name, email: user.email })
    .from(user)
    .where(eq(user.id, assigneeId))
    .limit(1);

  if (!assignee[0]) return;

  // Get notification settings
  const settings = await db
    .select()
    .from(userNotificationSettings)
    .where(eq(userNotificationSettings.userId, assigneeId))
    .limit(1);

  const channel = settings[0]?.channel || "email";
  const baseUrl = process.env.BETTER_AUTH_URL || "http://localhost:3000";
  const taskUrl = `${baseUrl}/tasks/${taskId}`;
  const message = `${assignerName} からタスク「${taskTitle}」が割り当てられました。\n${taskUrl}`;

  // Email notification
  if (channel === "email" || channel === "both") {
    await sendEmail(assignee[0].email, `[TaskBell] 新しいタスク: ${taskTitle}`, message);
  }

  // Google Chat notification
  if (channel === "chat" || channel === "both") {
    const webhookUrl = settings[0]?.chatWebhookUrl;
    if (webhookUrl) {
      await sendGoogleChat(webhookUrl, message);
    }
  }
}

export async function notifyCommentAdded(
  taskTitle: string,
  taskId: string,
  targetUserId: string,
  commenterName: string,
  commentContent: string,
) {
  const target = await db
    .select({ email: user.email })
    .from(user)
    .where(eq(user.id, targetUserId))
    .limit(1);

  if (!target[0]) return;

  const settings = await db
    .select()
    .from(userNotificationSettings)
    .where(eq(userNotificationSettings.userId, targetUserId))
    .limit(1);

  const channel = settings[0]?.channel || "email";
  const baseUrl = process.env.BETTER_AUTH_URL || "http://localhost:3000";
  const taskUrl = `${baseUrl}/tasks/${taskId}`;
  const message = `${commenterName} がタスク「${taskTitle}」にコメントしました: "${commentContent.slice(0, 100)}"\n${taskUrl}`;

  if (channel === "email" || channel === "both") {
    await sendEmail(target[0].email, `[TaskBell] 新しいコメント: ${taskTitle}`, message);
  }

  if (channel === "chat" || channel === "both") {
    const webhookUrl = settings[0]?.chatWebhookUrl;
    if (webhookUrl) {
      await sendGoogleChat(webhookUrl, message);
    }
  }
}

async function sendEmail(to: string, subject: string, body: string) {
  const transport = getTransporter();
  if (!transport) {
    console.log(`[EMAIL] SMTP未設定 - To: ${to} | Subject: ${subject}`);
    return;
  }

  try {
    await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER!,
      to,
      subject,
      text: body,
    });
  } catch (e) {
    console.error("[EMAIL] 送信失敗:", e);
  }
}

async function sendGoogleChat(webhookUrl: string, message: string) {
  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: message }),
    });
  } catch (e) {
    console.error("Failed to send Google Chat notification:", e);
  }
}

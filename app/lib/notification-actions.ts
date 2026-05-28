"use server";

import { auth } from "./auth";
import { db } from "./db";
import { userNotificationSettings } from "@/src/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

export async function saveNotificationSettings(formData: FormData) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) throw new Error("Unauthorized");

  const channel = (formData.get("channel") as string) || "email";
  const chatWebhookUrl = (formData.get("chatWebhookUrl") as string) || null;

  const existing = await db
    .select()
    .from(userNotificationSettings)
    .where(eq(userNotificationSettings.userId, session.user.id))
    .limit(1);

  if (existing[0]) {
    await db
      .update(userNotificationSettings)
      .set({ channel: channel as "email" | "chat" | "both" | "none", chatWebhookUrl })
      .where(eq(userNotificationSettings.userId, session.user.id));
  } else {
    await db.insert(userNotificationSettings).values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      channel: channel as "email" | "chat" | "both" | "none",
      chatWebhookUrl,
    });
  }

  revalidatePath("/settings");
}

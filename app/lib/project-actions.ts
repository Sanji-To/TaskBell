"use server";

import { auth } from "./auth";
import { db } from "./db";
import { projects, projectMembers, user } from "@/src/db/schema";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { eq, and } from "drizzle-orm";

export async function createProject(formData: FormData) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) throw new Error("Unauthorized");

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const memberIds = (formData.getAll("memberIds") as string[]).filter(Boolean);

  if (!name || !name.trim()) throw new Error("プロジェクト名は必須です");

  const projectId = crypto.randomUUID();

  await db.insert(projects).values({
    id: projectId,
    name: name.trim(),
    description: description?.trim() || null,
    createdBy: session.user.id,
  });

  // Collect unique member IDs (including creator)
  const members = new Set([session.user.id, ...memberIds]);

  for (const userId of members) {
    await db.insert(projectMembers).values({
      id: crypto.randomUUID(),
      projectId,
      userId,
    });
  }

  revalidatePath("/projects");
  redirect(`/projects/${projectId}`);
}

export async function addProjectMember(projectId: string, userEmail: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) throw new Error("Unauthorized");

  // Find user by email
  const target = await db
    .select()
    .from(user)
    .where(eq(user.email, userEmail))
    .limit(1);

  if (!target[0]) throw new Error("ユーザーが見つかりません");

  // Check if already a member
  const existing = await db
    .select()
    .from(projectMembers)
    .where(
      and(
        eq(projectMembers.projectId, projectId),
        eq(projectMembers.userId, target[0].id),
      ),
    )
    .limit(1);

  if (existing[0]) throw new Error("すでにメンバーです");

  await db.insert(projectMembers).values({
    id: crypto.randomUUID(),
    projectId,
    userId: target[0].id,
  });

  revalidatePath(`/projects/${projectId}`);
}

export async function removeProjectMember(projectId: string, userId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) throw new Error("Unauthorized");

  await db
    .delete(projectMembers)
    .where(
      and(
        eq(projectMembers.projectId, projectId),
        eq(projectMembers.userId, userId),
      ),
    );

  revalidatePath(`/projects/${projectId}`);
}

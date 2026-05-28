"use server";

import { auth } from "./auth";
import { db } from "./db";
import { tasks, comments, userPermissions, user } from "@/src/db/schema";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { notifyTaskAssigned } from "./notifications";

async function getSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) throw new Error("Unauthorized");
  return session;
}

export async function createTask(formData: FormData) {
  const session = await getSession();

  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const priority = (formData.get("priority") as string) || "medium";
  const dueDate = formData.get("dueDate") as string;
  const taskType = (formData.get("taskType") as string) || "personal";
  const projectId = formData.get("projectId") as string;
  const assigneeId = formData.get("assigneeId") as string;

  if (!title || !title.trim()) {
    throw new Error("タイトルは必須です");
  }

  // Get the next displayId for this project (or global if no project)
  const maxResult = await db
    .select({ maxId: sql<number>`COALESCE(MAX(${tasks.displayId}), 0)` })
    .from(tasks)
    .where(
      projectId
        ? eq(tasks.projectId, projectId)
        : sql`${tasks.projectId} IS NULL`,
    );

  const nextDisplayId = (maxResult[0]?.maxId ?? 0) + 1;

  const taskId = crypto.randomUUID();

  await db.insert(tasks).values({
    id: taskId,
    displayId: nextDisplayId,
    title: title.trim(),
    description: description?.trim() || null,
    priority: priority as "low" | "medium" | "high",
    dueDate: dueDate ? new Date(dueDate) : null,
    taskType: taskType as "personal" | "assigned",
    projectId: projectId || null,
    creatorId: session.user.id,
    assigneeId: assigneeId || session.user.id,
  });

  // If assignee is different from creator, send notification
  const actualAssigneeId = assigneeId || session.user.id;
  if (actualAssigneeId !== session.user.id) {
    await notifyTaskAssigned(
      title.trim(),
      taskId,
      actualAssigneeId,
      session.user.name,
    );
  }

  // Log activity
  await db.insert(comments).values({
    id: crypto.randomUUID(),
    taskId,
    userId: session.user.id,
    content: `${session.user.name} がタスクを作成しました`,
    commentType: "system",
  });

  revalidatePath("/");
  revalidatePath("/tasks");
  redirect(`/tasks/${taskId}`);
}

export async function updateTaskStatus(taskId: string, status: "pending" | "in_progress" | "done") {
  const session = await getSession();

  const task = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task[0]) throw new Error("タスクが見つかりません");

  const oldStatus = task[0].status;
  await db
    .update(tasks)
    .set({ status, updatedAt: new Date() })
    .where(eq(tasks.id, taskId));

  const statusLabel = (s: string) => {
    switch (s) {
      case "pending": return "未対応";
      case "in_progress": return "対応中";
      case "done": return "完了";
      default: return s;
    }
  };

  await db.insert(comments).values({
    id: crypto.randomUUID(),
    taskId,
    userId: session.user.id,
    content: `${session.user.name} がステータスを「${statusLabel(oldStatus)}」から「${statusLabel(status)}」に変更しました`,
    commentType: "system",
  });

  revalidatePath(`/tasks/${taskId}`);
}

export async function deleteTask(taskId: string) {
  const session = await getSession();

  // Check delete permission
  const permissions = await db
    .select()
    .from(userPermissions)
    .where(eq(userPermissions.userId, session.user.id));

  const canDelete = permissions.some(
    (p) => p.permission === "admin" || p.permission === "task:delete",
  );

  if (!canDelete) throw new Error("削除権限がありません");

  await db.delete(tasks).where(eq(tasks.id, taskId));

  revalidatePath("/");
  revalidatePath("/tasks");
  redirect("/tasks");
}

export async function updateTask(taskId: string, formData: FormData) {
  const session = await getSession();

  const task = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task[0]) throw new Error("タスクが見つかりません");

  const t = task[0];


  const title = formData.get("title") as string;
  const description = formData.get("description") as string;
  const priority = (formData.get("priority") as string) || "medium";
  const dueDate = formData.get("dueDate") as string;
  const taskType = (formData.get("taskType") as string) || "personal";
  const projectId = (formData.get("projectId") as string) || null;
  const assigneeId = (formData.get("assigneeId") as string) || null;

  if (!title || !title.trim()) {
    throw new Error("タイトルは必須です");
  }

  const changes: string[] = [];

  if (title.trim() !== t.title) {
    changes.push(`タイトルを「${t.title}」から「${title.trim()}」に変更`);
  }
  if ((description?.trim() || null) !== (t.description || null)) {
    changes.push("説明を更新");
  }
  if (priority !== t.priority) {
    changes.push(`優先度を「${t.priority}」から「${priority}」に変更`);
  }
  if (taskType !== t.taskType) {
    changes.push(`種別を「${t.taskType}」から「${taskType}」に変更`);
  }
  const newProjectId = projectId || null;
  if (newProjectId !== (t.projectId || null)) {
    changes.push("プロジェクトを変更");
  }
  const newAssigneeId = assigneeId || null;
  if (newAssigneeId !== (t.assigneeId || null)) {
    changes.push("担当者を変更");
  }
  const newDueDate = dueDate ? new Date(dueDate) : null;
  const oldDueStr = t.dueDate ? new Date(t.dueDate).toISOString().slice(0, 10) : null;
  const newDueStr = newDueDate ? newDueDate.toISOString().slice(0, 10) : null;
  if (oldDueStr !== newDueStr) {
    changes.push("期限日を変更");
  }

  await db
    .update(tasks)
    .set({
      title: title.trim(),
      description: description?.trim() || null,
      priority: priority as "low" | "medium" | "high",
      dueDate: newDueDate,
      taskType: taskType as "personal" | "assigned",
      projectId: newProjectId,
      assigneeId: newAssigneeId,
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, taskId));

  // Notify if assignee changed to a different user
  if (newAssigneeId && newAssigneeId !== (t.assigneeId || null) && newAssigneeId !== session.user.id) {
    await notifyTaskAssigned(
      title.trim(),
      taskId,
      newAssigneeId,
      session.user.name,
    );
  }

  // Log changes
  if (changes.length > 0) {
    await db.insert(comments).values({
      id: crypto.randomUUID(),
      taskId,
      userId: session.user.id,
      content: `${session.user.name} がタスクを更新: ${changes.join("、")}`,
      commentType: "system",
    });
  }

  revalidatePath(`/tasks/${taskId}`);
}

export async function addComment(taskId: string, content: string) {
  const session = await getSession();

  if (!content || !content.trim()) {
    throw new Error("コメントを入力してください");
  }

  await db.insert(comments).values({
    id: crypto.randomUUID(),
    taskId,
    userId: session.user.id,
    content: content.trim(),
    commentType: "user",
  });

  revalidatePath(`/tasks/${taskId}`);
}

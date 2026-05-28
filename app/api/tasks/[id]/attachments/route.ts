import { auth } from "@/app/lib/auth";
import { db } from "@/app/lib/db";
import { taskAttachments, tasks, comments } from "@/src/db/schema";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { writeFile } from "node:fs/promises";
import path from "node:path";

const UPLOAD_DIR = "/taskbell/uploads";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: taskId } = await params;

  // Verify task exists
  const task = await db.select().from(tasks).where(eq(tasks.id, taskId)).limit(1);
  if (!task[0]) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  const formData = await request.formData();
  const file = formData.get("file") as File;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const attachmentId = crypto.randomUUID();
  const ext = path.extname(file.name) || "";
  const filename = `${attachmentId}${ext}`;
  const filepath = path.join(UPLOAD_DIR, filename);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filepath, buffer);

  await db.insert(taskAttachments).values({
    id: attachmentId,
    taskId,
    filename,
    originalName: file.name,
    mimeType: file.type || "application/octet-stream",
    size: buffer.length,
    uploadedBy: session.user.id,
  });

  // Log attachment addition
  await db.insert(comments).values({
    id: crypto.randomUUID(),
    taskId,
    userId: session.user.id,
    content: `${session.user.name} がファイル「${file.name}」を添付しました`,
    commentType: "system",
  });

  return NextResponse.json({ id: attachmentId });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: taskId } = await params;

  const attachments = await db
    .select()
    .from(taskAttachments)
    .where(eq(taskAttachments.taskId, taskId));

  return NextResponse.json(attachments);
}

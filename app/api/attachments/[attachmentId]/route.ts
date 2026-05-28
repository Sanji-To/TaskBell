import { auth } from "@/app/lib/auth";
import { db } from "@/app/lib/db";
import { taskAttachments } from "@/src/db/schema";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { readFile } from "node:fs/promises";
import path from "node:path";

const UPLOAD_DIR = "/taskbell/uploads";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ attachmentId: string }> },
) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { attachmentId } = await params;

  const attachment = await db
    .select()
    .from(taskAttachments)
    .where(eq(taskAttachments.id, attachmentId))
    .limit(1);

  if (!attachment[0]) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const filepath = path.join(UPLOAD_DIR, attachment[0].filename);

  try {
    const buffer = await readFile(filepath);
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": attachment[0].mimeType,
        "Content-Disposition": `attachment; filename="${encodeURIComponent(attachment[0].originalName)}"`,
        "Content-Length": String(attachment[0].size),
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found on disk" }, { status: 404 });
  }
}

import { auth } from "@/app/lib/auth";
import { db } from "@/app/lib/db";
import { tasks, projects, user, comments, taskAttachments } from "@/src/db/schema";
import { eq, asc } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { TaskActions } from "./task-actions";
import { EditTaskForm } from "./edit-task-form";
import { CommentForm } from "./comment-form";
import { FileUpload } from "@/app/ui/file-upload";

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) return null;

  const { id } = await params;

  const result = await db
    .select({
      id: tasks.id,
      displayId: tasks.displayId,
      title: tasks.title,
      description: tasks.description,
      status: tasks.status,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      taskType: tasks.taskType,
      projectId: tasks.projectId,
      projectName: projects.name,
      creatorId: tasks.creatorId,
      assigneeId: tasks.assigneeId,
      createdAt: tasks.createdAt,
      updatedAt: tasks.updatedAt,
      creatorName: user.name,
      creatorEmail: user.email,
    })
    .from(tasks)
    .leftJoin(projects, eq(tasks.projectId, projects.id))
    .leftJoin(user, eq(tasks.creatorId, user.id))
    .where(eq(tasks.id, id))
    .limit(1);

  if (!result[0]) notFound();

  const task = result[0];

  // Get assignee info separately
  let assigneeName = "未割り当て";
  if (task.assigneeId) {
    const assignee = await db
      .select({ name: user.name })
      .from(user)
      .where(eq(user.id, task.assigneeId))
      .limit(1);
    if (assignee[0]) assigneeName = assignee[0].name;
  }

  const taskComments = await db
    .select({
      id: comments.id,
      content: comments.content,
      commentType: comments.commentType,
      createdAt: comments.createdAt,
      userName: user.name,
    })
    .from(comments)
    .leftJoin(user, eq(comments.userId, user.id))
    .where(eq(comments.taskId, id))
    .orderBy(asc(comments.createdAt));

  const attachments = await db
    .select()
    .from(taskAttachments)
    .where(eq(taskAttachments.taskId, id))
    .orderBy(taskAttachments.createdAt);

  const allProjects = await db.select().from(projects);
  const allUsers = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user);

  const statusLabel = (s: string) => {
    switch (s) {
      case "pending": return "未対応";
      case "in_progress": return "対応中";
      case "done": return "完了";
      default: return s;
    }
  };

  const priorityLabel = (p: string) => {
    switch (p) {
      case "high": return "高";
      case "medium": return "中";
      case "low": return "低";
      default: return p;
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex flex-col items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono text-zinc-400 dark:text-zinc-500">
              {task.projectName ? `${task.projectName}-` : ""}#{task.displayId}
            </span>
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
              task.status === "done" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
              task.status === "in_progress" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
              "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
            }`}>{statusLabel(task.status)}</span>
            <span className={`text-xs font-medium ${
              task.priority === "high" ? "text-red-600" : task.priority === "medium" ? "text-amber-600" : "text-zinc-500"
            }`}>{priorityLabel(task.priority)}</span>
          </div>
          <h1 className="mt-2 text-xl font-bold whitespace-pre-wrap text-zinc-900 dark:text-white">
            {task.title}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <EditTaskForm
            task={{
              id: task.id,
              title: task.title,
              description: task.description,
              priority: task.priority,
              dueDate: task.dueDate ? new Date(task.dueDate).toISOString() : null,
              taskType: task.taskType,
              projectId: task.projectId,
              assigneeId: task.assigneeId,
            }}
            projects={allProjects}
            users={allUsers}
          />
          <TaskActions
            taskId={task.id}
            currentStatus={task.status}
            canDelete={true}
          />
        </div>
      </div>

      {/* Meta */}
      <div className="grid grid-cols-2 gap-4 rounded-xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <span className="text-zinc-500 dark:text-zinc-400">担当者</span>
          <p className="font-medium text-zinc-900 dark:text-white">{assigneeName}</p>
        </div>
        <div>
          <span className="text-zinc-500 dark:text-zinc-400">作成者</span>
          <p className="font-medium text-zinc-900 dark:text-white">{task.creatorName}</p>
        </div>
        <div>
          <span className="text-zinc-500 dark:text-zinc-400">期限</span>
          <p className="font-medium text-zinc-900 dark:text-white">
            {task.dueDate ? new Date(task.dueDate).toLocaleDateString("ja-JP") : "なし"}
          </p>
        </div>
        <div>
          <span className="text-zinc-500 dark:text-zinc-400">種別</span>
          <p className="font-medium text-zinc-900 dark:text-white">
            {task.taskType === "personal" ? "個人ToDo" : "依頼タスク"}
          </p>
        </div>
      </div>

      {/* Description */}
      {task.description && (
        <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="mb-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">説明</h3>
          <p className="text-sm whitespace-pre-wrap text-zinc-700 dark:text-zinc-300">
            {task.description}
          </p>
        </div>
      )}

      {/* Attachments */}
      <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <h3 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            添付ファイル
          </h3>
          <FileUpload taskId={task.id} />
        </div>
        {attachments.length === 0 ? (
          <p className="p-4 text-sm text-zinc-400">添付ファイルはありません。</p>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {attachments.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between px-4 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <svg className="h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                  </svg>
                  <span className="text-sm text-zinc-700 dark:text-zinc-300">
                    {a.originalName}
                  </span>
                  <span className="text-xs text-zinc-400">
                    ({(a.size / 1024).toFixed(1)} KB)
                  </span>
                </div>
                <a
                  href={`/api/attachments/${a.id}`}
                  className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  ダウンロード
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Comments / Activity log */}
      <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="border-b border-zinc-200 px-4 py-3 text-sm font-medium text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
          コメント
        </h3>
        <div className="divide-y divide-zinc-100 p-4 dark:divide-zinc-800">
          {taskComments.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-400">コメントはまだありません。</p>
          ) : (
            taskComments.map((c) => (
              <div
                key={c.id}
                className={`py-3 ${
                  c.commentType === "system"
                    ? "text-xs text-zinc-400 italic dark:text-zinc-500"
                    : "text-sm text-zinc-700 dark:text-zinc-300"
                }`}
              >
                {c.commentType === "user" && c.userName && (
                  <span className="mr-2 text-xs font-medium text-zinc-900 dark:text-white">
                    {c.userName}
                  </span>
                )}
                <span>{c.content}</span>
                <span className="ml-2 text-xs text-zinc-400">
                  {new Date(c.createdAt).toLocaleString("ja-JP")}
                </span>
              </div>
            ))
          )}
        </div>
        <div className="border-t border-zinc-200 p-4 dark:border-zinc-800">
          <CommentForm taskId={task.id} />
        </div>
      </div>
    </div>
  );
}

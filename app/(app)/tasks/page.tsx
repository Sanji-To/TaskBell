import { auth } from "@/app/lib/auth";
import { db } from "@/app/lib/db";
import { tasks, projects, user } from "@/src/db/schema";
import { eq, desc, and, gte, lte, or, ilike } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";

const PAGE_SIZE = 50;

export default async function TaskListPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    dueFrom?: string;
    dueTo?: string;
    assigneeId?: string;
    q?: string;
    projectName?: string;
    taskId?: string;
  }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) return null;

  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page || "1"));
  const offset = (page - 1) * PAGE_SIZE;

  const conditions = [];
  if (params.dueFrom) conditions.push(gte(tasks.dueDate, new Date(params.dueFrom)));
  if (params.dueTo) conditions.push(lte(tasks.dueDate, new Date(params.dueTo)));
  if (params.assigneeId) conditions.push(eq(tasks.assigneeId, params.assigneeId));

  // Keyword search: title or description
  if (params.q) {
    const keyword = `%${params.q}%`;
    conditions.push(
      or(ilike(tasks.title, keyword), ilike(tasks.description, keyword)),
    );
  }

  // Project name search
  if (params.projectName) {
    const projectQuery = `%${params.projectName}%`;
    const matchingProjects = await db
      .select({ id: projects.id })
      .from(projects)
      .where(ilike(projects.name, projectQuery));

    if (matchingProjects.length > 0) {
      conditions.push(
        or(
          ...matchingProjects.map((p) => eq(tasks.projectId, p.id)),
        ),
      );
    } else {
      conditions.push(eq(tasks.projectId, "__no_match__"));
    }
  }

  // Search by display ID (task number)
  if (params.taskId) {
    const idNum = parseInt(params.taskId);
    if (!isNaN(idNum)) {
      conditions.push(eq(tasks.displayId, idNum));
    }
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const allTasks = await db
    .select({
      id: tasks.id,
      displayId: tasks.displayId,
      title: tasks.title,
      status: tasks.status,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      taskType: tasks.taskType,
      projectId: tasks.projectId,
      projectName: projects.name,
      assigneeName: user.name,
    })
    .from(tasks)
    .leftJoin(projects, eq(tasks.projectId, projects.id))
    .leftJoin(user, eq(tasks.assigneeId, user.id))
    .where(where)
    .orderBy(desc(tasks.createdAt))
    .limit(PAGE_SIZE)
    .offset(offset);

  const allUsers = await db
    .select({ id: user.id, name: user.name })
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
          タスク一覧
        </h1>
        <Link
          href="/tasks/new"
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          タスク作成
        </Link>
      </div>

      {/* Search */}
      <form className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            キーワード検索
          </label>
          <input
            type="text"
            name="q"
            defaultValue={params.q || ""}
            placeholder="タイトル・説明を検索..."
            className="w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder:text-zinc-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            プロジェクト名
          </label>
          <input
            type="text"
            name="projectName"
            defaultValue={params.projectName || ""}
            placeholder="プロジェクト名..."
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder:text-zinc-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            タスク番号
          </label>
          <input
            type="text"
            name="taskId"
            defaultValue={params.taskId || ""}
            placeholder="#123"
            className="w-20 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder:text-zinc-500"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
        >
          検索
        </button>
        <a
          href="/tasks"
          className="text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
        >
          クリア
        </a>
      </form>

      {/* Filters */}
      <form className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="q" value={params.q || ""} />
        <input type="hidden" name="projectName" value={params.projectName || ""} />
        <input type="hidden" name="taskId" value={params.taskId || ""} />
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            期限 From
          </label>
          <input
            type="date"
            name="dueFrom"
            defaultValue={params.dueFrom || ""}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            期限 To
          </label>
          <input
            type="date"
            name="dueTo"
            defaultValue={params.dueTo || ""}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
            担当者
          </label>
          <select
            name="assigneeId"
            defaultValue={params.assigneeId || ""}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          >
            <option value="">全員</option>
            {allUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-zinc-100 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
        >
          絞り込み
        </button>
        <a
          href="/tasks"
          className="text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400"
        >
          クリア
        </a>
      </form>

      {/* Table */}
      {allTasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            該当するタスクはありません。
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800">
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400">ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400">タイトル</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400">ステータス</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400">優先度</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400">期限</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400">担当者</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 dark:text-zinc-400">種別</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {allTasks.map((task) => (
                  <tr key={task.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <td className="px-4 py-3">
                      <span className="text-xs font-mono text-zinc-400 dark:text-zinc-500">
                        {task.projectName ? `${task.projectName}-` : ""}#{task.displayId}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/tasks/${task.id}`}
                        className="text-sm font-medium text-zinc-900 hover:text-zinc-600 dark:text-white dark:hover:text-zinc-300"
                      >
                        {task.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        task.status === "done" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                        task.status === "in_progress" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
                        "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                      }`}>{statusLabel(task.status)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${
                        task.priority === "high" ? "text-red-600 dark:text-red-400" :
                        task.priority === "medium" ? "text-amber-600 dark:text-amber-400" :
                        "text-zinc-500 dark:text-zinc-400"
                      }`}>{priorityLabel(task.priority)}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500 dark:text-zinc-400">
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString("ja-JP") : "-"}
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{task.assigneeName || "-"}</td>
                    <td className="px-4 py-3 text-xs text-zinc-500 dark:text-zinc-400">
                      {task.taskType === "personal" ? "個人ToDo" : "依頼"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-zinc-500 dark:text-zinc-400">
          {allTasks.length === PAGE_SIZE ? `${(page - 1) * PAGE_SIZE + 1} - ${page * PAGE_SIZE}` : "最終ページ"}
        </span>
        <div className="flex gap-2">
          {page > 1 && (
            <a
              href={`/tasks?page=${page - 1}`}
              className="rounded-lg border px-3 py-1.5 text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              前へ
            </a>
          )}
          {allTasks.length === PAGE_SIZE && (
            <a
              href={`/tasks?page=${page + 1}`}
              className="rounded-lg border px-3 py-1.5 text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              次へ
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

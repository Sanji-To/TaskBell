import { auth } from "@/app/lib/auth";
import { db } from "@/app/lib/db";
import { projects, user } from "@/src/db/schema";
import { isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { createTask } from "@/app/lib/actions";

export default async function NewTaskPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) return null;

  const allProjects = await db.select().from(projects);
  const allUsers = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .where(isNull(user.deletedAt));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
        タスク作成
      </h1>

      <form
        action={createTask}
        className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900"
      >
        {/* Title */}
        <div>
          <label
            htmlFor="title"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            タイトル <span className="text-red-500">*</span>
          </label>
          <textarea
            id="title"
            name="title"
            required
            rows={2}
            className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-zinc-400"
            placeholder="タスクのタイトルを入力"
          />
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            説明
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-zinc-400"
            placeholder="タスクの詳細を入力（任意）"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Priority */}
          <div>
            <label
              htmlFor="priority"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              優先度
            </label>
            <select
              id="priority"
              name="priority"
              defaultValue="medium"
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            >
              <option value="low">低</option>
              <option value="medium">中</option>
              <option value="high">高</option>
            </select>
          </div>

          {/* Due Date */}
          <div>
            <label
              htmlFor="dueDate"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              期限日
            </label>
            <input
              type="date"
              id="dueDate"
              name="dueDate"
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Task Type */}
          <div>
            <label
              htmlFor="taskType"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              種別
            </label>
            <select
              id="taskType"
              name="taskType"
              defaultValue="personal"
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            >
              <option value="personal">個人ToDo</option>
              <option value="assigned">依頼タスク</option>
            </select>
          </div>

          {/* Project */}
          <div>
            <label
              htmlFor="projectId"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              プロジェクト
            </label>
            <select
              id="projectId"
              name="projectId"
              defaultValue=""
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            >
              <option value="">なし</option>
              {allProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Assignee */}
        <div>
          <label
            htmlFor="assigneeId"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            担当者
          </label>
          <select
            id="assigneeId"
            name="assigneeId"
            defaultValue={session.user.id}
            className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          >
            {allUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
          >
            作成する
          </button>
          <a
            href="/"
            className="text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            キャンセル
          </a>
        </div>
      </form>
    </div>
  );
}

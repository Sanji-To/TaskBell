"use client";

import { updateTask } from "@/app/lib/actions";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Project = { id: string; name: string };
type User = { id: string; name: string; email: string };
type Task = {
  id: string;
  title: string;
  description: string | null;
  priority: string;
  dueDate: string | null;
  taskType: string;
  projectId: string | null;
  assigneeId: string | null;
};

type Props = {
  task: Task;
  projects: Project[];
  users: User[];
};

export function EditTaskForm({ task, projects, users }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const dueDateStr = task.dueDate
    ? new Date(task.dueDate).toISOString().slice(0, 10)
    : "";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    try {
      await updateTask(task.id, formData);
      setOpen(false);
      router.refresh();
    } catch (err: any) {
      setError(err.message || "更新に失敗しました");
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-zinc-300 px-2 py-1.5 text-xs hover:bg-zinc-50 dark:border-zinc-700 dark:text-white dark:hover:bg-zinc-800"
      >
        編集
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
        タスク編集
      </h2>

      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="edit-title"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            タイトル <span className="text-red-500">*</span>
          </label>
          <textarea
            id="edit-title"
            name="title"
            required
            rows={2}
            defaultValue={task.title}
            className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-zinc-400"
          />
        </div>

        <div>
          <label
            htmlFor="edit-description"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            説明
          </label>
          <textarea
            id="edit-description"
            name="description"
            rows={3}
            defaultValue={task.description || ""}
            className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-zinc-400"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="edit-priority"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              優先度
            </label>
            <select
              id="edit-priority"
              name="priority"
              defaultValue={task.priority}
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            >
              <option value="low">低</option>
              <option value="medium">中</option>
              <option value="high">高</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="edit-dueDate"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              期限日
            </label>
            <input
              type="date"
              id="edit-dueDate"
              name="dueDate"
              defaultValue={dueDateStr}
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="edit-taskType"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              種別
            </label>
            <select
              id="edit-taskType"
              name="taskType"
              defaultValue={task.taskType}
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            >
              <option value="personal">個人ToDo</option>
              <option value="assigned">依頼タスク</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="edit-projectId"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              プロジェクト
            </label>
            <select
              id="edit-projectId"
              name="projectId"
              defaultValue={task.projectId || ""}
              className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            >
              <option value="">なし</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="edit-assigneeId"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            担当者
          </label>
          <select
            id="edit-assigneeId"
            name="assigneeId"
            defaultValue={task.assigneeId || ""}
            className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          >
            <option value="">未割り当て</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
          >
            {saving ? "保存中..." : "保存する"}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            キャンセル
          </button>
        </div>
      </form>
    </div>
  );
}

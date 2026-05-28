import { auth } from "@/app/lib/auth";
import { db } from "@/app/lib/db";
import { user } from "@/src/db/schema";
import { isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { createProject } from "@/app/lib/project-actions";

export default async function NewProjectPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) return null;

  const allUsers = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .where(isNull(user.deletedAt));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
        プロジェクト作成
      </h1>

      <form
        action={createProject}
        className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div>
          <label
            htmlFor="name"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            プロジェクト名 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:focus:border-zinc-400"
            placeholder="プロジェクト名を入力"
          />
        </div>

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
            placeholder="プロジェクトの説明（任意）"
          />
        </div>

        <div>
          <label
            htmlFor="memberIds"
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
          >
            メンバー
          </label>
          <select
            id="memberIds"
            name="memberIds"
            defaultValue=""
            className="mt-1.5 block w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          >
            <option value="">選択してください</option>
            {allUsers
              .filter((u) => u.id !== session.user.id)
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
          </select>
          <p className="mt-1 text-xs text-zinc-400">
            作成者は自動的にメンバーに追加されます
          </p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
          >
            作成する
          </button>
          <a
            href="/projects"
            className="text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            キャンセル
          </a>
        </div>
      </form>
    </div>
  );
}

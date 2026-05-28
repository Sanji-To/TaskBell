import { auth } from "@/app/lib/auth";
import { db } from "@/app/lib/db";
import { projects, tasks, projectMembers, user } from "@/src/db/schema";
import { eq, asc } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Link from "next/link";
import { AddMemberForm, RemoveMemberButton } from "@/app/ui/member-manage";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) return null;

  const { id } = await params;

  const project = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!project[0]) notFound();

  const p = project[0];

  const projectTasks = await db
    .select({
      id: tasks.id,
      displayId: tasks.displayId,
      title: tasks.title,
      status: tasks.status,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      assigneeName: user.name,
    })
    .from(tasks)
    .leftJoin(user, eq(tasks.assigneeId, user.id))
    .where(eq(tasks.projectId, id))
    .orderBy(tasks.displayId);

  const members = await db
    .select({
      userId: user.id,
      name: user.name,
      deletedAt: user.deletedAt,
    })
    .from(projectMembers)
    .innerJoin(user, eq(projectMembers.userId, user.id))
    .where(eq(projectMembers.projectId, id));

  const statusLabel = (s: string) => {
    switch (s) {
      case "pending": return "未対応";
      case "in_progress": return "対応中";
      case "done": return "完了";
      default: return s;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/projects" className="text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400">
            ← プロジェクト一覧
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
            {p.name}
          </h1>
          {p.description && (
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{p.description}</p>
          )}
        </div>
        <Link
          href={`/tasks/new?projectId=${p.id}`}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          タスク作成
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Tasks */}
        <div className="lg:col-span-2 rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="border-b border-zinc-200 px-4 py-3 text-sm font-medium text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
            タスク一覧
          </h2>
          {projectTasks.length === 0 ? (
            <p className="p-4 text-sm text-zinc-400">タスクはまだありません。</p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {projectTasks.map((t) => (
                <Link
                  key={t.id}
                  href={`/tasks/${t.id}`}
                  className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-zinc-400">#{t.displayId}</span>
                    <span className="text-sm font-medium text-zinc-900 dark:text-white">{t.title}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                      t.status === "done" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                      t.status === "in_progress" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
                      "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                    }`}>{statusLabel(t.status)}</span>
                    {t.assigneeName && (
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">{t.assigneeName}</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Members */}
        <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="border-b border-zinc-200 px-4 py-3 text-sm font-medium text-zinc-700 dark:border-zinc-800 dark:text-zinc-300">
            メンバー
          </h2>
          {members.length === 0 ? (
            <p className="p-4 text-sm text-zinc-400">メンバーがいません。</p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {members.map((m) => (
                <div key={m.userId} className="px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-200 text-xs font-medium text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300">
                      {m.name.charAt(0)}
                    </span>
                    <div>
                      <span className="text-sm font-medium text-zinc-900 dark:text-white">
                        {m.name}
                      </span>
                      {m.deletedAt && (
                        <span className="ml-2 text-xs text-red-500">削除済み</span>
                      )}
                    </div>
                  </div>
                  {!m.deletedAt && (
                    <RemoveMemberButton
                      projectId={p.id}
                      userId={m.userId}
                      userName={m.name}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-zinc-200 px-4 py-3 dark:border-zinc-800">
            <AddMemberForm projectId={p.id} />
          </div>
        </div>
      </div>
    </div>
  );
}

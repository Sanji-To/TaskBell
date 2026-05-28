import { auth } from "@/app/lib/auth";
import { db } from "@/app/lib/db";
import { projects, user } from "@/src/db/schema";
import { eq, count } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";

const PAGE_SIZE = 50;

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) return null;

  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page || "1"));
  const offset = (page - 1) * PAGE_SIZE;

  const allProjects = await db
    .select({
      id: projects.id,
      name: projects.name,
      description: projects.description,
      createdBy: projects.createdBy,
      createdAt: projects.createdAt,
      creatorName: user.name,
    })
    .from(projects)
    .leftJoin(user, eq(projects.createdBy, user.id))
    .orderBy(projects.name)
    .limit(PAGE_SIZE)
    .offset(offset);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
          プロジェクト
        </h1>
        <Link
          href="/projects/new"
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          プロジェクト作成
        </Link>
      </div>

      {allProjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            プロジェクトはまだありません。
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {allProjects.map((p) => (
            <Link
              key={p.id}
              href={`/projects/${p.id}`}
              className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-zinc-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
            >
              <h3 className="font-semibold text-zinc-900 dark:text-white">{p.name}</h3>
              {p.description && (
                <p className="mt-1 line-clamp-2 text-sm text-zinc-500 dark:text-zinc-400">
                  {p.description}
                </p>
              )}
              <p className="mt-3 text-xs text-zinc-400 dark:text-zinc-500">
                作成者: {p.creatorName}
              </p>
            </Link>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="text-zinc-500 dark:text-zinc-400">
          {allProjects.length === PAGE_SIZE ? `${offset + 1} - ${offset + PAGE_SIZE}` : "最終ページ"}
        </span>
        <div className="flex gap-2">
          {page > 1 && (
            <a href={`/projects?page=${page - 1}`} className="rounded-lg border px-3 py-1.5 text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800">
              前へ
            </a>
          )}
          {allProjects.length === PAGE_SIZE && (
            <a href={`/projects?page=${page + 1}`} className="rounded-lg border px-3 py-1.5 text-zinc-600 hover:bg-zinc-50 dark:text-zinc-400 dark:hover:bg-zinc-800">
              次へ
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
